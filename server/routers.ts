import { z } from "zod";
import crypto from "crypto";
import { COOKIE_NAME } from "@shared/const";
import { buildInventoryLooks, InventoryGarment } from "@shared/threadsense-refinement";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import {
  getUserWardrobe,
  getWardrobeItem,
  addWardrobeItem,
  updateWardrobeItem,
  deleteWardrobeItem,
} from "./db";
import { storagePut } from "./storage";
import { recognizeClothingImage } from "./clothingRecognition";

const manualOverridesSchema = z.object({
  name: z.string().optional(),
  category: z.string().optional(),
  clothingType: z.string().optional(),
  primaryColor: z.string().optional(),
  secondaryColors: z.array(z.string()).optional(),
  hexColor: z.string().optional(),
  pattern: z.string().optional(),
  fabric: z.string().optional(),
  fit: z.string().optional(),
  sleeve: z.string().optional(),
  neckType: z.string().optional(),
  occasion: z.string().optional(),
  tone: z.string().optional(),
  confidence: z.number().optional(),
  notes: z.string().optional(),
});

export const wardrobeRouter = router({
  list: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getUserWardrobe(uid);
    }),

  get: publicProcedure
    .input(z.object({ id: z.string(), userId: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const item = await getWardrobeItem(input.id, uid);
      return item ?? null;
    }),

  uploadAndRecognize: publicProcedure
    .input(
      z.object({
        filename: z.string(),
        base64Data: z.string(),
        contentType: z.string().optional(),
        userId: z.string().optional(),
        manualOverrides: manualOverridesSchema.optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      let base64Clean = input.base64Data;
      if (base64Clean.includes(";base64,")) {
        base64Clean = base64Clean.split(";base64,")[1];
      }

      const buffer = Buffer.from(base64Clean, "base64");
      if (buffer.length > 10 * 1024 * 1024) {
        throw new Error("Image file exceeds the 10MB size limit");
      }

      const contentType = input.contentType || "image/jpeg";
      const { url } = await storagePut(
        `wardrobe/${input.filename}`,
        buffer,
        contentType
      );

      // Perform genuine image recognition
      const recognized = await recognizeClothingImage(buffer, url, input.filename);
      const overrides = input.manualOverrides ?? {};

      const stamp = Date.now();
      const id = `item-${stamp}-${crypto.randomBytes(3).toString("hex")}`;

      const newItem = await addWardrobeItem({
        id,
        userId: uid,
        name: overrides.name ?? recognized.name,
        category: overrides.category ?? recognized.category,
        clothingType: overrides.clothingType ?? recognized.clothingType,
        primaryColor: overrides.primaryColor ?? recognized.primaryColor,
        secondaryColors: overrides.secondaryColors
          ? JSON.stringify(overrides.secondaryColors)
          : JSON.stringify(recognized.secondaryColors),
        hexColor: overrides.hexColor ?? recognized.hexColor,
        pattern: overrides.pattern ?? recognized.pattern,
        fabric: overrides.fabric ?? recognized.fabric,
        fit: overrides.fit ?? recognized.fit,
        sleeve: overrides.sleeve ?? recognized.sleeve,
        neckType: overrides.neckType ?? recognized.neckType,
        occasion: overrides.occasion ?? recognized.occasion,
        tone: overrides.tone ?? recognized.tone,
        confidence: overrides.confidence ?? recognized.confidence,
        imageUrl: url,
        referenceImage: url,
        notes: overrides.notes ?? null,
      });

      return newItem;
    }),

  update: publicProcedure
    .input(
      z.object({
        id: z.string(),
        userId: z.string().optional(),
        patch: z.object({
          name: z.string().optional(),
          category: z.string().optional(),
          clothingType: z.string().optional(),
          primaryColor: z.string().optional(),
          secondaryColors: z.string().optional(),
          hexColor: z.string().optional(),
          pattern: z.string().optional(),
          fabric: z.string().optional(),
          fit: z.string().optional(),
          sleeve: z.string().optional(),
          neckType: z.string().optional(),
          occasion: z.string().optional(),
          tone: z.string().optional(),
          confidence: z.number().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const updated = await updateWardrobeItem(input.id, uid, input.patch);
      if (!updated) {
        throw new Error("Wardrobe item not found or unauthorized");
      }
      return updated;
    }),

  delete: publicProcedure
    .input(z.object({ id: z.string(), userId: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const success = await deleteWardrobeItem(input.id, uid);
      return { success };
    }),

  recommendations: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        occasion: z.string().default("Casual"),
        weather: z.string().default("Cloudy"),
        temperature: z.number().default(24),
        fit: z.string().default("Regular"),
        styles: z.array(z.string()).default(["Minimal"]),
        gender: z.enum(["Male", "Female", "Other / Prefer not to say"]).default("Male"),
      })
    )
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const items = await getUserWardrobe(uid);

      const garments: InventoryGarment[] = items.map(item => ({
        id: item.id,
        name: item.name,
        category: item.category,
        color: item.primaryColor,
        fit: item.fit ?? "Regular",
        style: item.occasion ?? "Minimal",
        tone: item.tone ?? "navy",
        confidence: item.confidence ?? 90,
        imageUrl: item.imageUrl,
        referenceImage: item.referenceImage ?? item.imageUrl,
      }));

      const looks = buildInventoryLooks(
        garments,
        input.occasion,
        input.weather,
        input.temperature,
        input.fit,
        input.styles,
        input.gender
      );

      const tops = items.filter(i =>
        ["shirt", "t-shirt", "tee", "top", "jacket", "outerwear", "hoodie", "overshirt"].includes(
          i.category.toLowerCase()
        )
      ).length;
      const bottoms = items.filter(i =>
        ["trousers", "jeans", "shorts", "pants", "pant", "skirt"].includes(i.category.toLowerCase())
      ).length;
      const shoes = items.filter(i => i.category.toLowerCase() === "shoes").length;
      const onePiece = items.filter(i =>
        ["dress", "kurta", "saree", "jumpsuit"].includes(i.category.toLowerCase())
      ).length;

      let advice = "";
      if (items.length === 0) {
        advice = "Your wardrobe is currently empty. Upload your clothing items to generate personalized recommendations.";
      } else if (!looks.length) {
        advice = "Upload complementary items (tops, bottoms, or footwear) to unlock full multi-piece outfit combinations.";
      } else {
        advice = `Generated ${looks.length} authentic looks using your ${items.length} wardrobe items.`;
      }

      return {
        looks,
        totalGarments: items.length,
        breakdown: { tops, bottoms, shoes, onePiece },
        advice,
      };
    }),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),
  wardrobe: wardrobeRouter,
});

export type AppRouter = typeof appRouter;

