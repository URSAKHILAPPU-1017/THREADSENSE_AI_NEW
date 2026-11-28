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
  getWardrobeStats,
  searchAndFilterWardrobe,
  archiveWardrobeItem,
  restoreWardrobeItem,
  logWearItem,
  getUserColourProfile,
  upsertUserColourProfile,
  deleteUserColourProfile,
  deleteFaceImage,
} from "./db";
import { storagePut } from "./storage";
import { recognizeClothingImage } from "./clothingRecognition";
import { findPotentialDuplicates } from "@shared/threadsense-refinement";

const manualOverridesSchema = z.object({
  name: z.string().optional(),
  category: z.string().optional(),
  subcategory: z.string().optional(),
  clothingType: z.string().optional(),
  primaryColor: z.string().optional(),
  secondaryColors: z.array(z.string()).optional(),
  hexColor: z.string().optional(),
  pattern: z.string().optional(),
  fabric: z.string().optional(),
  fabricComposition: z.string().optional(),
  brand: z.string().optional(),
  purchasePrice: z.number().optional(),
  fit: z.string().optional(),
  sleeve: z.string().optional(),
  neckType: z.string().optional(),
  occasion: z.string().optional(),
  tone: z.string().optional(),
  season: z.string().optional(),
  formality: z.string().optional(),
  condition: z.string().optional(),
  confidence: z.number().optional(),
  notes: z.string().optional(),
});

export const wardrobeRouter = router({
  list: publicProcedure
    .input(z.object({ userId: z.string().optional(), includeArchived: z.boolean().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getUserWardrobe(uid, input?.includeArchived ?? false);
    }),

  stats: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getWardrobeStats(uid);
    }),

  searchAndFilter: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        query: z.string().optional(),
        categories: z.array(z.string()).optional(),
        subcategories: z.array(z.string()).optional(),
        colors: z.array(z.string()).optional(),
        fabrics: z.array(z.string()).optional(),
        occasions: z.array(z.string()).optional(),
        conditions: z.array(z.string()).optional(),
        sortBy: z.enum(["recent", "name", "wearCount", "color"]).optional(),
        sortOrder: z.enum(["asc", "desc"]).optional(),
        includeArchived: z.boolean().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      return await searchAndFilterWardrobe(uid, input);
    }),

  checkDuplicates: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        category: z.string(),
        primaryColor: z.string(),
        pattern: z.string().optional(),
        fabric: z.string().optional(),
        threshold: z.number().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const existing = await getUserWardrobe(uid, false);
      const duplicates = findPotentialDuplicates(input, existing, input.threshold ?? 60);
      return { duplicates, count: duplicates.length };
    }),

  archive: publicProcedure
    .input(z.object({ id: z.string(), userId: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const updated = await archiveWardrobeItem(input.id, uid);
      if (!updated) throw new Error("Item not found or unauthorized");
      return updated;
    }),

  restore: publicProcedure
    .input(z.object({ id: z.string(), userId: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const updated = await restoreWardrobeItem(input.id, uid);
      if (!updated) throw new Error("Item not found or unauthorized");
      return updated;
    }),

  logWear: publicProcedure
    .input(z.object({ id: z.string(), userId: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const updated = await logWearItem(input.id, uid);
      if (!updated) throw new Error("Item not found or unauthorized");
      return updated;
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
        subcategory: overrides.subcategory ?? recognized.subcategory ?? null,
        clothingType: overrides.clothingType ?? recognized.clothingType,
        primaryColor: overrides.primaryColor ?? recognized.primaryColor,
        secondaryColors: overrides.secondaryColors
          ? JSON.stringify(overrides.secondaryColors)
          : JSON.stringify(recognized.secondaryColors),
        hexColor: overrides.hexColor ?? recognized.hexColor,
        pattern: overrides.pattern ?? recognized.pattern,
        fabric: overrides.fabric ?? recognized.fabric,
        fabricComposition: overrides.fabricComposition ?? recognized.fabricComposition ?? null,
        brand: overrides.brand ?? null,
        purchasePrice: overrides.purchasePrice ? String(overrides.purchasePrice) : null,
        fit: overrides.fit ?? recognized.fit,
        sleeve: overrides.sleeve ?? recognized.sleeve,
        neckType: overrides.neckType ?? recognized.neckType,
        occasion: overrides.occasion ?? recognized.occasion,
        tone: overrides.tone ?? recognized.tone,
        season: overrides.season ?? recognized.season ?? "All Season",
        formality: overrides.formality ?? recognized.formality ?? "Casual",
        condition: overrides.condition ?? recognized.condition ?? "Good",
        confidence: overrides.confidence ?? recognized.confidence,
        imageUrl: url,
        referenceImage: url,
        notes: overrides.notes ?? null,
        isArchived: 0,
        wearCount: 0,
        aiDetected: 1,
        userVerified: overrides.name ? 1 : 0,
      });

      // Also compute duplicate check against existing items
      const existing = await getUserWardrobe(uid, false);
      const duplicates = findPotentialDuplicates(
        {
          name: newItem.name,
          category: newItem.category,
          subcategory: newItem.subcategory ?? undefined,
          primaryColor: newItem.primaryColor,
          pattern: newItem.pattern ?? undefined,
          fabric: newItem.fabric ?? undefined,
        },
        existing.filter(i => i.id !== newItem.id),
        65
      );

      return {
        ...newItem,
        duplicates,
      };
    }),

  update: publicProcedure
    .input(
      z.object({
        id: z.string(),
        userId: z.string().optional(),
        patch: z.object({
          name: z.string().optional(),
          category: z.string().optional(),
          subcategory: z.string().optional(),
          clothingType: z.string().optional(),
          primaryColor: z.string().optional(),
          secondaryColors: z.string().optional(),
          hexColor: z.string().optional(),
          pattern: z.string().optional(),
          fabric: z.string().optional(),
          fabricComposition: z.string().optional(),
          brand: z.string().optional(),
          purchasePrice: z.number().optional(),
          fit: z.string().optional(),
          sleeve: z.string().optional(),
          neckType: z.string().optional(),
          occasion: z.string().optional(),
          tone: z.string().optional(),
          season: z.string().optional(),
          formality: z.string().optional(),
          condition: z.string().optional(),
          isArchived: z.number().optional(),
          wearCount: z.number().optional(),
          confidence: z.number().optional(),
          notes: z.string().optional(),
        }),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const patchData: any = { ...input.patch };
      if (input.patch.purchasePrice !== undefined) {
        patchData.purchasePrice = String(input.patch.purchasePrice);
      }
      const updated = await updateWardrobeItem(input.id, uid, patchData);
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

import {
  validateFaceImageBuffer,
  analyzeFaceWithMultimodalAI,
  createManualColourProfile,
  createWardrobeInferredProfile,
  calculateWardrobeColourCompatibility,
  SEASONAL_PALETTES,
} from "./appearanceAnalysis";

export const colourProfileRouter = router({
  getProfile: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const profile = await getUserColourProfile(uid);
      if (!profile) return null;
      let parsedPalette = null;
      try {
        if (profile.paletteData) parsedPalette = JSON.parse(profile.paletteData);
      } catch {}
      return {
        ...profile,
        paletteData: parsedPalette || (profile.season ? (SEASONAL_PALETTES as any)[profile.season] : null),
      };
    }),

  setManualProfile: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        undertone: z.enum(["warm", "cool", "neutral", "uncertain"]),
        contrastLevel: z.enum(["low", "medium", "high"]),
        skinTone: z.string().optional(),
        hairColour: z.string().optional(),
        eyeColour: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const result = createManualColourProfile(input);
      const stamp = Date.now();
      const saved = await upsertUserColourProfile({
        id: `cp-${stamp}-${crypto.randomBytes(3).toString("hex")}`,
        userId: uid,
        mode: "manual",
        skinTone: result.skinTone,
        undertone: result.undertone,
        contrastLevel: result.contrastLevel,
        hairColour: result.hairColour ?? null,
        eyeColour: result.eyeColour ?? null,
        season: result.season,
        faceImageUrl: null,
        paletteData: JSON.stringify(result.paletteData),
        confidence: result.confidence,
        source: "manual",
      });
      return { ...saved, paletteData: result.paletteData };
    }),

  setWardrobeOnlyProfile: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const items = await getUserWardrobe(uid, false);
      const result = createWardrobeInferredProfile(items);
      const stamp = Date.now();
      const saved = await upsertUserColourProfile({
        id: `cp-${stamp}-${crypto.randomBytes(3).toString("hex")}`,
        userId: uid,
        mode: "wardrobe-only",
        skinTone: result.skinTone,
        undertone: result.undertone,
        contrastLevel: result.contrastLevel,
        season: result.season,
        faceImageUrl: null,
        paletteData: JSON.stringify(result.paletteData),
        confidence: result.confidence,
        source: "wardrobe-inferred",
      });
      return { ...saved, paletteData: result.paletteData };
    }),

  analyzeFacePhoto: publicProcedure
    .input(
      z.object({
        filename: z.string(),
        base64Data: z.string(),
        userId: z.string().optional(),
        consentGiven: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!input.consentGiven) {
        throw new Error("User consent is required for face photo appearance analysis.");
      }
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      let base64Clean = input.base64Data;
      if (base64Clean.includes(";base64,")) {
        base64Clean = base64Clean.split(";base64,")[1];
      }
      const buffer = Buffer.from(base64Clean, "base64");
      const validation = validateFaceImageBuffer(buffer);
      if (!validation.isValid) {
        throw new Error(validation.notes.join("; ") || "Invalid image buffer");
      }

      const { url } = await storagePut(`faces/${input.filename}`, buffer, "image/jpeg");
      const result = await analyzeFaceWithMultimodalAI(buffer, url);
      const stamp = Date.now();
      const saved = await upsertUserColourProfile({
        id: `cp-${stamp}-${crypto.randomBytes(3).toString("hex")}`,
        userId: uid,
        mode: "face-photo",
        skinTone: result.skinTone,
        undertone: result.undertone,
        contrastLevel: result.contrastLevel,
        hairColour: result.hairColour ?? null,
        eyeColour: result.eyeColour ?? null,
        season: result.season,
        faceImageUrl: url,
        paletteData: JSON.stringify(result.paletteData),
        confidence: result.confidence,
        source: result.source,
      });

      return {
        ...saved,
        paletteData: result.paletteData,
        validationNotes: validation.notes,
      };
    }),

  deleteFacePhoto: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const success = await deleteFaceImage(uid);
      return { success };
    }),

  deleteProfile: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const success = await deleteUserColourProfile(uid);
      return { success };
    }),

  getCompatibility: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const profile = await getUserColourProfile(uid);
      const items = await getUserWardrobe(uid, false);
      const seasonKey: any = profile?.season || "Universal";
      const palette = (SEASONAL_PALETTES as any)[seasonKey] || SEASONAL_PALETTES.Universal;
      return calculateWardrobeColourCompatibility(palette, items);
    }),
});

import {
  getUserBodyProfile,
  upsertUserBodyProfile,
  deleteUserBodyProfile,
} from "./db";
import {
  normalizeMeasurementsToCm,
  formatMeasurementsForDisplay,
  calculateProportionGuidance,
  estimateSizeAssistance,
  DEFAULT_CATEGORY_FITS,
  MeasurementUnit,
} from "./bodyFitIntelligence";

export const bodyProfileRouter = router({
  getProfile: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const profile = await getUserBodyProfile(uid);
      if (!profile) return null;

      let parsedMeasurements = {};
      let parsedCategoryFits = DEFAULT_CATEGORY_FITS;
      let parsedSizes = {};
      try {
        if (profile.measurements) parsedMeasurements = JSON.parse(profile.measurements);
        if (profile.categoryFitPreferences) parsedCategoryFits = JSON.parse(profile.categoryFitPreferences);
        if (profile.sizePreferences) parsedSizes = JSON.parse(profile.sizePreferences);
      } catch {}

      const unit = (profile.preferredUnit as MeasurementUnit) || "metric";
      const displayMeasurements = formatMeasurementsForDisplay(parsedMeasurements, unit);
      const heightVal = profile.heightCm ? Number(profile.heightCm) : undefined;
      const proportionGuidance = calculateProportionGuidance(parsedMeasurements, heightVal);
      const sizeAssistance = estimateSizeAssistance(parsedMeasurements, heightVal);

      return {
        ...profile,
        measurements: parsedMeasurements,
        displayMeasurements,
        categoryFitPreferences: parsedCategoryFits,
        sizePreferences: parsedSizes,
        proportionGuidance,
        sizeAssistance,
      };
    }),

  saveProfile: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        height: z.number().optional(), // In user's preferred unit
        weight: z.number().optional(), // In user's preferred unit
        preferredUnit: z.enum(["metric", "imperial"]).default("metric"),
        defaultFitPreference: z.string().default("Regular"),
        categoryFitPreferences: z.record(z.string(), z.string()).optional(),
        measurements: z.object({
          shoulder: z.number().optional(),
          chest: z.number().optional(),
          waist: z.number().optional(),
          hip: z.number().optional(),
          inseam: z.number().optional(),
          sleeve: z.number().optional(),
        }).optional(),
        sizePreferences: z.record(z.string(), z.string()).optional(),
        isEnabledForRecommendations: z.number().default(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const unit = input.preferredUnit;

      // Convert height and weight to internal cm and kg
      let heightCm = input.height;
      if (unit === "imperial" && input.height) {
        heightCm = Math.round(input.height * 2.54 * 10) / 10;
      }
      let weightKg = input.weight;
      if (unit === "imperial" && input.weight) {
        weightKg = Math.round(input.weight * 0.45359237 * 10) / 10;
      }

      const normalizedMeasurements = normalizeMeasurementsToCm(input.measurements ?? {}, unit);
      const proportionGuidance = calculateProportionGuidance(normalizedMeasurements, heightCm);

      const stamp = Date.now();
      const saved = await upsertUserBodyProfile({
        id: `bp-${stamp}-${crypto.randomBytes(3).toString("hex")}`,
        userId: uid,
        heightCm: heightCm ? String(heightCm) : null,
        weightKg: weightKg ? String(weightKg) : null,
        preferredUnit: unit,
        defaultFitPreference: input.defaultFitPreference,
        categoryFitPreferences: JSON.stringify(input.categoryFitPreferences || DEFAULT_CATEGORY_FITS),
        measurements: JSON.stringify(normalizedMeasurements),
        proportionNotes: JSON.stringify(proportionGuidance),
        sizePreferences: JSON.stringify(input.sizePreferences || {}),
        isEnabledForRecommendations: input.isEnabledForRecommendations,
      });

      return {
        ...saved,
        measurements: normalizedMeasurements,
        proportionGuidance,
      };
    }),

  toggleRecommendationEffect: publicProcedure
    .input(z.object({ userId: z.string().optional(), isEnabled: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const existing = await getUserBodyProfile(uid);
      if (!existing) throw new Error("No body profile found");
      return await upsertUserBodyProfile({
        ...existing,
        isEnabledForRecommendations: input.isEnabled ? 1 : 0,
      });
    }),

  deleteProfile: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const success = await deleteUserBodyProfile(uid);
      return { success };
    }),
});

import {
  saveOutfitRecommendation,
  getUserRecommendations,
  updateRecommendationFeedback,
  deleteSavedRecommendation,
} from "./db";
import {
  generateCentralRecommendations,
  evaluateColorHarmony,
} from "./recommendationEngine";

export const recommendationRouter = router({
  generate: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        occasion: z.string().default("Casual"),
        weather: z.object({
          temperature: z.number().default(24),
          condition: z.string().default("Sunny"),
          humidity: z.number().optional(),
          rainProbability: z.number().optional(),
          isAvailable: z.boolean().default(true),
        }).optional(),
        selectedStyles: z.array(z.string()).default(["Minimal", "Casual"]),
        gender: z.string().optional(),
        colorHarmonyApproach: z.string().optional(),
        enableBodyProfileFit: z.boolean().default(true),
      })
    )
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const wardrobe = await getUserWardrobe(uid, false);
      const colourProfile = await getUserColourProfile(uid);
      const bodyProfile = await getUserBodyProfile(uid);
      const history = await getUserRecommendations(uid);
      const prefs = await getUserPreferences(uid);

      let effectiveStyles = input.selectedStyles;
      let effectiveAvoidedColors: string[] = [];
      let effectivePreferredColors: string[] = [];

      if (prefs && prefs.personalizationEnabled === 1) {
        try {
          if (prefs.fashionStyles) {
            const savedStyles = JSON.parse(prefs.fashionStyles);
            if (Array.isArray(savedStyles) && savedStyles.length > 0) {
              effectiveStyles = Array.from(new Set([...effectiveStyles, ...savedStyles]));
            }
          }
          if (prefs.avoidedColors) {
            const avoided = JSON.parse(prefs.avoidedColors);
            if (Array.isArray(avoided)) effectiveAvoidedColors = avoided;
          }
          if (prefs.preferredColors) {
            const preferred = JSON.parse(prefs.preferredColors);
            if (Array.isArray(preferred)) effectivePreferredColors = preferred;
          }
        } catch {
          // ignore parsing error
        }
      }

      return await generateCentralRecommendations(
        wardrobe,
        {
          occasion: input.occasion,
          weather: input.weather,
          selectedStyles: effectiveStyles,
          gender: input.gender,
          colorHarmonyApproach: input.colorHarmonyApproach,
          enableBodyProfileFit: input.enableBodyProfileFit,
          avoidedColors: effectiveAvoidedColors,
          preferredColors: effectivePreferredColors,
        },
        colourProfile,
        bodyProfile,
        history
      );
    }),

  save: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        title: z.string(),
        occasion: z.string(),
        weatherSummary: z.string().optional(),
        topGarmentId: z.string().optional(),
        bottomGarmentId: z.string().optional(),
        shoesGarmentId: z.string().optional(),
        onePieceGarmentId: z.string().optional(),
        accessoryGarmentIds: z.array(z.string()).optional(),
        score: z.number().default(85),
        reason: z.string(),
        colorHarmonyNote: z.string().optional(),
        fitGuidanceNote: z.string().optional(),
        stylingApproach: z.string().default("Best Match"),
        status: z.string().default("saved"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const stamp = Date.now();
      return await saveOutfitRecommendation({
        id: `rec-${stamp}-${crypto.randomBytes(3).toString("hex")}`,
        userId: uid,
        title: input.title,
        occasion: input.occasion,
        weatherSummary: input.weatherSummary ?? null,
        topGarmentId: input.topGarmentId ?? null,
        bottomGarmentId: input.bottomGarmentId ?? null,
        shoesGarmentId: input.shoesGarmentId ?? null,
        onePieceGarmentId: input.onePieceGarmentId ?? null,
        accessoryGarmentIds: input.accessoryGarmentIds ? JSON.stringify(input.accessoryGarmentIds) : null,
        score: input.score,
        reason: input.reason,
        colorHarmonyNote: input.colorHarmonyNote ?? null,
        fitGuidanceNote: input.fitGuidanceNote ?? null,
        stylingApproach: input.stylingApproach,
        status: input.status,
      });
    }),

  getSaved: publicProcedure
    .input(z.object({ userId: z.string().optional(), status: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getUserRecommendations(uid, input?.status);
    }),

  submitFeedback: publicProcedure
    .input(
      z.object({
        id: z.string(),
        userId: z.string().optional(),
        feedback: z.string(), // 'like', 'dislike', 'favourite', 'not_my_style'
        feedbackNote: z.string().optional(),
        status: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const updated = await updateRecommendationFeedback(
        input.id,
        uid,
        input.feedback,
        input.feedbackNote,
        input.status
      );
      return updated ?? null;
    }),

  deleteSaved: publicProcedure
    .input(z.object({ id: z.string(), userId: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const success = await deleteSavedRecommendation(input.id, uid);
      return { success };
    }),

  evaluateCustomPairing: publicProcedure
    .input(
      z.object({
        topId: z.string().optional(),
        bottomId: z.string().optional(),
        userId: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const items = await getUserWardrobe(uid, false);
      const top = items.find(i => i.id === input.topId);
      const bottom = items.find(i => i.id === input.bottomId);

      if (!top || !bottom) {
        return { score: 75, harmonyNote: "Pairing requires both top and bottom selection" };
      }

      const harmony = evaluateColorHarmony(top.primaryColor, bottom.primaryColor);
      return {
        score: harmony.score,
        harmonyNote: harmony.note,
        approach: harmony.approach,
      };
    }),
});

import {
  saveStylistConversation,
  getUserStylistConversations,
  saveOutfitPlan,
  getUserOutfitPlans,
  deleteOutfitPlan,
  getUserAvatarProfile,
  upsertUserAvatarProfile,
  saveVirtualTryOnSession,
  getUserTryOnSessions,
  deleteVirtualTryOnSession,
  getGarmentCareProfile,
  upsertGarmentCareProfile,
  getUserCareProfiles,
  saveGarmentCareLabel,
  getGarmentCareLabels,
  logGarmentMaintenance,
  getGarmentMaintenanceLogs,
  recordStainTreatment,
  getStainTreatmentRecords,
  getClothingCareDashboardOverview,
  createLaundryLoad,
  getUserLaundryLoads,
  getLaundryLoad,
  updateLaundryLoadStatus,
  deleteLaundryLoad,
  updateGarmentLaundryStatus,
  bulkUpdateGarmentLaundryStatus,
  getUserLaundryReminders,
  createLaundryReminder,
  dismissLaundryReminder,
  getUserLaundryPreferences,
  upsertUserLaundryPreferences,
  getSmartLaundryDashboardOverview,
  logGarmentUsage,
  getGarmentUsageLogs,
  addClothingExpense,
  getUserClothingExpenses,
  deleteClothingExpense,
  recordGarmentDisposal,
  getUserGarmentDisposals,
  getUserSustainabilityGoals,
  upsertUserSustainabilityGoals,
  updateGarmentLifecycleStatus,
  updateGarmentPurchasePrice,
  getUserPreferences,
  upsertUserPreferences,
  resetUserPreferences,
  getUserPrivacySettings,
  upsertUserPrivacySettings,
  getUserOnboarding,
  upsertUserOnboarding,
  getUserNotifications,
  createUserNotification,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  dismissNotification,
  recordRecommendationFeedback,
  getUserRecommendationFeedbacks,
  exportAllUserData,
  deleteOptionalUserData,
} from "./db";
import {
  getPersonalizedDashboardSummary,
  searchGlobalAcrossApp,
  syncUserScheduledNotifications,
  computeUserStyleAffinities,
  ONBOARDING_STEPS,
  STANDARD_FASHION_STYLES,
  STANDARD_FIT_PREFERENCES,
  STANDARD_OCCASIONS,
} from "./personalizationEngine";
import {
  computeWardrobeUtilization,
  calculateCostPerWear,
  computeFinancialOverview,
  evaluateWardrobeGaps,
  generateSustainableOutfits,
  estimateEnvironmentalImpact,
  consultAiSustainabilityAssistant,
} from "./sustainabilityEngine";
import {
  generateSmartLaundryPlan,
  validateManualLoadSelection,
  evaluateLoadOptimization,
  consultAiLaundryAssistant,
  isGarmentInLaundry,
} from "./laundryPlannerEngine";
import {
  generateGarmentCarePlan,
  scanCareLabelWithVision,
  getStainRemovalGuide,
} from "./clothingCareEngine";
import {
  consultAiStylist,
  analyzeWardrobeGaps,
  interpretFashionPrompt,
} from "./advancedStylist";
import {
  executeVirtualTryOn,
  DEFAULT_AVATAR_CUSTOMIZATION,
} from "./virtualTryOn";

export const stylistRouter = router({
  consult: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        prompt: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const wardrobe = await getUserWardrobe(uid, false);
      const colourProfile = await getUserColourProfile(uid);
      const bodyProfile = await getUserBodyProfile(uid);
      const history = await getUserRecommendations(uid);

      const result = await consultAiStylist(
        input.prompt,
        wardrobe,
        colourProfile,
        bodyProfile,
        history
      );

      // Persist conversation
      const stamp = Date.now();
      await saveStylistConversation({
        id: `conv-${stamp}-${crypto.randomBytes(3).toString("hex")}`,
        userId: uid,
        prompt: input.prompt,
        response: result.replyMessage,
        interpretedIntent: JSON.stringify(result.interpretedIntent),
        recommendedOutfitIds: JSON.stringify(result.recommendations.map(r => r.id)),
      });

      return result;
    }),

  getConversationHistory: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getUserStylistConversations(uid);
    }),

  getWardrobeGaps: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const wardrobe = await getUserWardrobe(uid, false);
      return analyzeWardrobeGaps(wardrobe);
    }),

  savePlan: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        plannedDate: z.string(),
        occasion: z.string(),
        title: z.string(),
        outfitId: z.string().optional(),
        topGarmentId: z.string().optional(),
        bottomGarmentId: z.string().optional(),
        shoesGarmentId: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const stamp = Date.now();
      return await saveOutfitPlan({
        id: `plan-${stamp}-${crypto.randomBytes(3).toString("hex")}`,
        userId: uid,
        plannedDate: input.plannedDate,
        occasion: input.occasion,
        title: input.title,
        outfitId: input.outfitId ?? null,
        topGarmentId: input.topGarmentId ?? null,
        bottomGarmentId: input.bottomGarmentId ?? null,
        shoesGarmentId: input.shoesGarmentId ?? null,
        notes: input.notes ?? null,
      });
    }),

  getPlans: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getUserOutfitPlans(uid);
    }),

  deletePlan: publicProcedure
    .input(z.object({ id: z.string(), userId: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const success = await deleteOutfitPlan(input.id, uid);
      return { success };
    }),
});

export const virtualStylingRouter = router({
  getAvatarProfile: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const profile = await getUserAvatarProfile(uid);
      return profile || {
        ...DEFAULT_AVATAR_CUSTOMIZATION,
        userId: uid,
        id: "default",
      };
    }),

  saveAvatarProfile: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        avatarGender: z.enum(["Male", "Female", "Other / Prefer not to say"]).default("Female"),
        skinToneIndex: z.number().default(1),
        hairStyle: z.string().default("Classic"),
        hairColorHex: z.string().default("#2e1810"),
        bodyScale: z.number().default(1.0),
        selectedTopId: z.string().optional(),
        selectedBottomId: z.string().optional(),
        selectedShoesId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const stamp = Date.now();
      return await upsertUserAvatarProfile({
        id: `avatar-${stamp}-${crypto.randomBytes(3).toString("hex")}`,
        userId: uid,
        avatarGender: input.avatarGender,
        skinToneIndex: input.skinToneIndex,
        hairStyle: input.hairStyle,
        hairColorHex: input.hairColorHex,
        bodyScale: String(input.bodyScale),
        selectedTopId: input.selectedTopId ?? null,
        selectedBottomId: input.selectedBottomId ?? null,
        selectedShoesId: input.selectedShoesId ?? null,
      });
    }),

  requestVirtualTryOn: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        garmentId: z.string(),
        personBase64: z.string(),
        personFilename: z.string().default("portrait.jpg"),
        consentGiven: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const wardrobe = await getUserWardrobe(uid, false);
      const garment = wardrobe.find(w => w.id === input.garmentId);
      if (!garment) throw new Error("Garment not found in your wardrobe");

      let cleanBase64 = input.personBase64;
      if (cleanBase64.includes(";base64,")) {
        cleanBase64 = cleanBase64.split(";base64,")[1];
      }
      const buffer = Buffer.from(cleanBase64, "base64");

      // Upload person portrait securely
      const { url: personUrl } = await storagePut(
        `tryon/${input.personFilename}`,
        buffer,
        "image/jpeg"
      );

      const execution = await executeVirtualTryOn(
        input.personBase64,
        buffer,
        garment,
        input.consentGiven
      );

      // Save try-on session
      const stamp = Date.now();
      const session = await saveVirtualTryOnSession({
        id: `tryon-${stamp}-${crypto.randomBytes(3).toString("hex")}`,
        userId: uid,
        personImageUrl: personUrl,
        garmentId: garment.id,
        garmentImageUrl: garment.imageUrl || garment.referenceImage || "",
        garmentCategory: garment.category,
        resultImageUrl: execution.resultImageUrl ?? null,
        status: execution.status,
        providerUsed: execution.providerUsed,
        statusMessage: execution.statusMessage,
      });

      return {
        ...session,
        execution,
      };
    }),

  getTryOnSessions: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getUserTryOnSessions(uid);
    }),

  deleteTryOnSession: publicProcedure
    .input(z.object({ id: z.string(), userId: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const success = await deleteVirtualTryOnSession(input.id, uid);
      return { success };
    }),
});

// -------------------------------------------------------------
// STAGE 08: INTELLIGENT CLOTHING CARE ROUTER
// -------------------------------------------------------------
export const clothingCareRouter = router({
  getOverview: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getClothingCareDashboardOverview(uid);
    }),

  getWardrobeCareList: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const garments = await getUserWardrobe(uid, false);
      const profiles = await getUserCareProfiles(uid);
      const profileMap = new Map(profiles.map(p => [p.garmentId, p]));

      return garments.map(g => {
        const profile = profileMap.get(g.id);
        const plan = generateGarmentCarePlan(g, profile);
        return {
          garment: g,
          careProfile: profile || null,
          carePlan: plan,
        };
      });
    }),

  getCareProfile: publicProcedure
    .input(z.object({ garmentId: z.string(), userId: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const garment = await getWardrobeItem(input.garmentId, uid);
      if (!garment) throw new Error("Garment not found");

      const profile = await getGarmentCareProfile(input.garmentId, uid);
      const labels = await getGarmentCareLabels(input.garmentId, uid);
      const maintenanceLogs = await getGarmentMaintenanceLogs(input.garmentId, uid);
      const latestLabel = labels[0] || null;

      const carePlan = generateGarmentCarePlan(garment, profile, latestLabel);

      return {
        garment,
        careProfile: profile || null,
        carePlan,
        labels,
        maintenanceLogs,
      };
    }),

  saveCareProfile: publicProcedure
    .input(
      z.object({
        garmentId: z.string(),
        userId: z.string().optional(),
        fabric: z.string().default("Cotton"),
        fabricSource: z.enum(["label_confirmed", "user_confirmed", "product_info", "ai_estimated", "unknown"]).default("user_confirmed"),
        fabricConfidence: z.number().default(90),
        washingMethod: z.string().default("Machine wash"),
        waterTemperature: z.string().default("30°C"),
        detergentRecommendation: z.string().optional(),
        bleachingInstructions: z.string().default("Do not bleach"),
        dryingMethod: z.string().default("Air dry"),
        dryingInstructions: z.string().optional(),
        ironingAllowed: z.boolean().default(true),
        ironingTemperature: z.string().default("Medium heat (150°C)"),
        ironingInstructions: z.string().optional(),
        dryCleaningInstructions: z.string().default("Not required"),
        precautions: z.array(z.string()).optional(),
        specialCareNotes: z.string().optional(),
        careLabelVerified: z.boolean().default(false),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const saved = await upsertGarmentCareProfile({
        garmentId: input.garmentId,
        userId: uid,
        fabric: input.fabric,
        fabricSource: input.fabricSource,
        fabricConfidence: input.fabricConfidence,
        washingMethod: input.washingMethod,
        waterTemperature: input.waterTemperature,
        detergentRecommendation: input.detergentRecommendation ?? null,
        bleachingInstructions: input.bleachingInstructions,
        dryingMethod: input.dryingMethod,
        dryingInstructions: input.dryingInstructions ?? null,
        ironingAllowed: input.ironingAllowed ? 1 : 0,
        ironingTemperature: input.ironingTemperature,
        ironingInstructions: input.ironingInstructions ?? null,
        dryCleaningInstructions: input.dryCleaningInstructions,
        precautions: input.precautions ? JSON.stringify(input.precautions) : null,
        specialCareNotes: input.specialCareNotes ?? null,
        careLabelVerified: input.careLabelVerified ? 1 : 0,
      });

      // Sync confirmed fabric back to wardrobe item
      await updateWardrobeItem(input.garmentId, uid, { fabric: input.fabric });

      return saved;
    }),

  scanCareLabel: publicProcedure
    .input(
      z.object({
        garmentId: z.string(),
        imageBase64: z.string(),
        imageFilename: z.string().default("care-label.jpg"),
        userId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";

      let cleanBase64 = input.imageBase64;
      if (cleanBase64.includes(";base64,")) {
        cleanBase64 = cleanBase64.split(";base64,")[1];
      }
      const buffer = Buffer.from(cleanBase64, "base64");

      const { url } = await storagePut(
        `care-labels/${Date.now()}-${input.imageFilename}`,
        buffer,
        "image/jpeg"
      );

      const parsed = await scanCareLabelWithVision(input.imageBase64);

      const savedLabel = await saveGarmentCareLabel({
        garmentId: input.garmentId,
        userId: uid,
        imageUrl: url,
        rawOcrText: parsed.rawText,
        detectedSymbols: JSON.stringify(parsed.detectedSymbols),
        extractedInstructions: JSON.stringify({
          washingMethod: parsed.washingMethod,
          waterTemperature: parsed.waterTemperature,
          bleachInstruction: parsed.bleachInstruction,
          dryingInstruction: parsed.dryingInstruction,
          ironingInstruction: parsed.ironingInstruction,
          dryCleanInstruction: parsed.dryCleanInstruction,
        }),
        userNotes: "Scanned via Care Label Scanner",
      });

      // Automatically sync confirmed care label into the garment's care profile
      const currentProfile = await getGarmentCareProfile(input.garmentId, uid);
      await upsertGarmentCareProfile({
        garmentId: input.garmentId,
        userId: uid,
        fabric: currentProfile?.fabric || "Cotton",
        fabricSource: "label_confirmed",
        fabricConfidence: 98,
        washingMethod: parsed.washingMethod,
        waterTemperature: parsed.waterTemperature,
        bleachingInstructions: parsed.bleachInstruction,
        dryingMethod: parsed.dryingInstruction,
        ironingAllowed: /do not iron/i.test(parsed.ironingInstruction) ? 0 : 1,
        ironingTemperature: parsed.ironingInstruction,
        dryCleaningInstructions: parsed.dryCleanInstruction,
        careLabelVerified: 1,
      });

      return {
        label: savedLabel,
        parsed,
      };
    }),

  getStainGuide: publicProcedure
    .input(
      z.object({
        stainType: z.string(),
        fabricType: z.string(),
        isDried: z.boolean().default(false),
        garmentColor: z.string().optional(),
        garmentId: z.string().optional(),
        userId: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const guide = getStainRemovalGuide({
        stainType: input.stainType,
        fabricType: input.fabricType,
        isDried: input.isDried,
        garmentColor: input.garmentColor,
      });

      // Record this treatment lookup for user history
      await recordStainTreatment({
        userId: uid,
        garmentId: input.garmentId ?? null,
        stainType: input.stainType,
        fabricType: input.fabricType,
        isDried: input.isDried ? 1 : 0,
        garmentColor: input.garmentColor ?? null,
        recommendedTreatment: JSON.stringify(guide),
      });

      return guide;
    }),

  logMaintenance: publicProcedure
    .input(
      z.object({
        garmentId: z.string(),
        actionType: z.enum(["wash", "iron", "repair", "condition_update", "dry_clean"]),
        newCondition: z.string().optional(),
        notes: z.string().optional(),
        userId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const garment = await getWardrobeItem(input.garmentId, uid);
      return await logGarmentMaintenance({
        garmentId: input.garmentId,
        userId: uid,
        actionType: input.actionType,
        previousCondition: garment?.condition || "Good",
        newCondition: input.newCondition ?? garment?.condition ?? "Good",
        notes: input.notes ?? null,
      });
    }),

  getMaintenanceLogs: publicProcedure
    .input(z.object({ garmentId: z.string(), userId: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      return await getGarmentMaintenanceLogs(input.garmentId, uid);
    }),

  getStainHistory: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getStainTreatmentRecords(uid);
    }),
});

// -------------------------------------------------------------
// STAGE 09: SMART LAUNDRY PLANNER & MANAGEMENT ROUTER
// -------------------------------------------------------------
export const laundryRouter = router({
  getOverview: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getSmartLaundryDashboardOverview(uid);
    }),

  getGarments: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        filter: z.enum(["all", "needs_washing", "in_laundry", "clean"]).default("all"),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const wardrobe = await getUserWardrobe(uid, false);
      const careProfiles = await getUserCareProfiles(uid);
      const careMap = new Map(careProfiles.map(p => [p.garmentId, p]));

      const mapped = wardrobe.map(g => ({
        ...g,
        careProfile: careMap.get(g.id) || null,
        isInLaundry: isGarmentInLaundry(g.laundryStatus),
      }));

      if (input?.filter === "needs_washing") {
        return mapped.filter(
          g =>
            g.laundryStatus === "Needs Washing" ||
            (g.condition || "").toLowerCase().includes("wash") ||
            (g.wearCount ?? 0) >= 3
        );
      }
      if (input?.filter === "in_laundry") {
        return mapped.filter(g => g.isInLaundry);
      }
      if (input?.filter === "clean") {
        return mapped.filter(g => !g.isInLaundry && g.laundryStatus !== "Needs Washing");
      }
      return mapped;
    }),

  generatePlan: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const wardrobe = await getUserWardrobe(uid, false);
      const careProfiles = await getUserCareProfiles(uid);
      const careMap = new Map(careProfiles.map(p => [p.garmentId, p]));

      // Identify garments needing washing
      const needingWash = wardrobe.filter(
        g =>
          g.laundryStatus === "Needs Washing" ||
          (g.condition || "").toLowerCase().includes("wash") ||
          (g.wearCount ?? 0) >= 3
      );

      const planResult = generateSmartLaundryPlan(needingWash, careMap);

      // Enhance loads with optimization advice
      const enhancedLoads = planResult.loads.map(load => ({
        ...load,
        optimization: evaluateLoadOptimization(load),
      }));

      return {
        loads: enhancedLoads,
        totalGarmentsProcessed: planResult.totalGarmentsProcessed,
        dryCleanItemsCount: planResult.dryCleanItemsCount,
        explanationSummary: planResult.explanationSummary,
      };
    }),

  validateManualLoad: publicProcedure
    .input(
      z.object({
        garmentIds: z.array(z.string()),
        userId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const wardrobe = await getUserWardrobe(uid, false);
      const careProfiles = await getUserCareProfiles(uid);
      const careMap = new Map(careProfiles.map(p => [p.garmentId, p]));

      const selected = wardrobe.filter(w => input.garmentIds.includes(w.id));
      return validateManualLoadSelection(selected, careMap);
    }),

  createLoad: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        title: z.string(),
        loadType: z.enum([
          "dark_cotton",
          "light_colors",
          "whites",
          "delicates",
          "hand_wash",
          "denim_heavy",
          "dry_clean_only",
          "custom",
        ]),
        washingMethod: z.string(),
        temperature: z.string(),
        recommendedCycle: z.string().default("Normal / Daily"),
        spinSpeed: z.string().default("800 RPM"),
        detergentRecommendation: z.string().optional(),
        fabricSoftener: z.string().default("Safe to use"),
        bleaching: z.string().default("Do not bleach"),
        dryingMethod: z.string().default("Air dry"),
        specialPrecautions: z.array(z.string()).optional(),
        explanation: z.string().optional(),
        scheduledDate: z.string().optional(),
        scheduledTime: z.string().optional(),
        laundryFacility: z.enum(["personal_machine", "shared_machine", "hand_wash", "external_service"]).default("personal_machine"),
        notes: z.string().optional(),
        garmentIds: z.array(z.string()),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const wardrobe = await getUserWardrobe(uid, false);
      const selected = wardrobe.filter(w => input.garmentIds.includes(w.id));

      const loadItems = selected.map(g => ({
        garmentId: g.id,
        userId: uid,
        garmentName: g.name,
        garmentCategory: g.category,
        fabric: g.fabric ?? "Cotton",
        primaryColor: g.primaryColor,
        imageUrl: g.imageUrl,
        itemStatus: "Scheduled",
      }));

      const created = await createLaundryLoad(
        {
          userId: uid,
          title: input.title,
          loadType: input.loadType,
          status: "Planned",
          washingMethod: input.washingMethod,
          temperature: input.temperature,
          recommendedCycle: input.recommendedCycle,
          spinSpeed: input.spinSpeed,
          detergentRecommendation: input.detergentRecommendation ?? null,
          fabricSoftener: input.fabricSoftener,
          bleaching: input.bleaching,
          dryingMethod: input.dryingMethod,
          specialPrecautions: input.specialPrecautions ? JSON.stringify(input.specialPrecautions) : null,
          explanation: input.explanation ?? null,
          scheduledDate: input.scheduledDate ?? null,
          scheduledTime: input.scheduledTime ?? null,
          laundryFacility: input.laundryFacility,
          notes: input.notes ?? null,
        },
        loadItems
      );

      // Create reminder if scheduledDate is provided
      if (input.scheduledDate) {
        await createLaundryReminder({
          userId: uid,
          loadId: created.id,
          title: `Upcoming Laundry: ${input.title}`,
          message: `Scheduled for ${input.scheduledDate}${input.scheduledTime ? ` at ${input.scheduledTime}` : ""} (${selected.length} items).`,
          type: "scheduled",
        });
      }

      return created;
    }),

  getLoads: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getUserLaundryLoads(uid);
    }),

  updateLoadStatus: publicProcedure
    .input(
      z.object({
        loadId: z.string(),
        userId: z.string().optional(),
        status: z.enum([
          "Planned",
          "Ready",
          "Washing",
          "Washing Completed",
          "Needs Drying",
          "Drying",
          "Drying Completed",
          "Needs Ironing",
          "Completed",
          "Cancelled",
        ]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const updated = await updateLaundryLoadStatus(input.loadId, uid, input.status);

      // Generate in-app reminders based on stage
      if (input.status === "Washing Completed") {
        await createLaundryReminder({
          userId: uid,
          loadId: input.loadId,
          title: "Washing Cycle Finished!",
          message: "Remove clothes promptly from the machine to prevent dampness and mildew. Next step: Drying.",
          type: "wash_completed",
        });
      } else if (input.status === "Drying Completed") {
        await createLaundryReminder({
          userId: uid,
          loadId: input.loadId,
          title: "Drying Completed",
          message: "Clothes are dry and ready for folding or ironing.",
          type: "needs_ironing",
        });
      }

      return updated;
    }),

  deleteLoad: publicProcedure
    .input(z.object({ loadId: z.string(), userId: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const success = await deleteLaundryLoad(input.loadId, uid);
      return { success };
    }),

  updateGarmentStatus: publicProcedure
    .input(
      z.object({
        garmentId: z.string(),
        userId: z.string().optional(),
        status: z.enum([
          "Clean",
          "Needs Washing",
          "Scheduled",
          "Ready for Washing",
          "Washing",
          "Washing Completed",
          "Needs Drying",
          "Drying",
          "Drying Completed",
          "Needs Ironing",
          "Ready to Wear",
        ]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const success = await updateGarmentLaundryStatus(input.garmentId, uid, input.status);
      return { success };
    }),

  bulkUpdateGarmentStatus: publicProcedure
    .input(
      z.object({
        garmentIds: z.array(z.string()),
        userId: z.string().optional(),
        status: z.enum([
          "Clean",
          "Needs Washing",
          "Scheduled",
          "Ready for Washing",
          "Washing",
          "Washing Completed",
          "Needs Drying",
          "Drying",
          "Drying Completed",
          "Needs Ironing",
          "Ready to Wear",
        ]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const count = await bulkUpdateGarmentLaundryStatus(input.garmentIds, uid, input.status);
      return { count };
    }),

  getReminders: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getUserLaundryReminders(uid);
    }),

  dismissReminder: publicProcedure
    .input(z.object({ id: z.string(), userId: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const success = await dismissLaundryReminder(input.id, uid);
      return { success };
    }),

  getPreferences: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getUserLaundryPreferences(uid);
    }),

  savePreferences: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        facilityType: z.enum(["personal_machine", "shared_machine", "hand_wash", "external_service"]).default("personal_machine"),
        preferredWashDays: z.array(z.string()).optional(),
        ecoMode: z.boolean().default(true),
        availableCycles: z.array(z.string()).optional(),
        notificationsEnabled: z.boolean().default(true),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      return await upsertUserLaundryPreferences({
        userId: uid,
        facilityType: input.facilityType,
        preferredWashDays: input.preferredWashDays ? JSON.stringify(input.preferredWashDays) : undefined,
        ecoMode: input.ecoMode ? 1 : 0,
        availableCycles: input.availableCycles ? JSON.stringify(input.availableCycles) : undefined,
        notificationsEnabled: input.notificationsEnabled ? 1 : 0,
      });
    }),

  askAssistant: publicProcedure
    .input(
      z.object({
        prompt: z.string(),
        userId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const wardrobe = await getUserWardrobe(uid, false);
      const careProfiles = await getUserCareProfiles(uid);
      const careMap = new Map(careProfiles.map(p => [p.garmentId, p]));
      const loads = await getUserLaundryLoads(uid);

      return await consultAiLaundryAssistant(input.prompt, wardrobe, careMap, loads);
    }),
});

// -------------------------------------------------------------
// STAGE 10: SUSTAINABILITY & WARDROBE ANALYTICS ROUTER
// -------------------------------------------------------------
export const sustainabilityRouter = router({
  getOverview: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const wardrobe = await getUserWardrobe(uid, true); // Include archived to see all lifecycle history
      const usageLogs = await getGarmentUsageLogs(uid);
      const expenses = await getUserClothingExpenses(uid);
      const disposals = await getUserGarmentDisposals(uid);
      const goals = await getUserSustainabilityGoals(uid);

      const activeWardrobe = wardrobe.filter(w => !w.isArchived && !["donated", "recycled", "discarded"].includes((w.lifecycleStatus || "").toLowerCase()));
      const utilization = computeWardrobeUtilization(wardrobe);
      const financials = computeFinancialOverview(wardrobe, expenses, goals.currency);
      const environmental = estimateEnvironmentalImpact(wardrobe, usageLogs, disposals);
      const gaps = evaluateWardrobeGaps(wardrobe);
      const sustainableOutfits = generateSustainableOutfits(wardrobe);

      return {
        wardrobeCounts: {
          totalGarments: wardrobe.length,
          activeGarments: activeWardrobe.length,
          frequentlyUsedCount: utilization.frequentlyUsed.length,
          underutilizedCount: utilization.underutilized.length,
          needsRepairCount: wardrobe.filter(w => (w.lifecycleStatus || "").toLowerCase() === "needs repair" || (w.condition || "").toLowerCase().includes("repair")).length,
          storedCount: wardrobe.filter(w => (w.lifecycleStatus || "").toLowerCase() === "stored").length,
          donatedCount: disposals.filter(d => d.disposalType === "donated").length,
          recycledCount: disposals.filter(d => d.disposalType === "recycled").length,
          discardedCount: disposals.filter(d => d.disposalType === "discarded").length,
        },
        utilization,
        financials,
        environmental,
        gaps,
        sustainableOutfits,
        goals,
        recentDisposals: disposals.slice(0, 5),
      };
    }),

  getUtilization: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const wardrobe = await getUserWardrobe(uid, true);
      return computeWardrobeUtilization(wardrobe);
    }),

  getCostPerWearList: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        sortBy: z.enum(["highest_cpw", "lowest_cpw", "most_wears", "least_wears", "price"]).default("highest_cpw"),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const wardrobe = await getUserWardrobe(uid, false);
      const goals = await getUserSustainabilityGoals(uid);

      const list = wardrobe.map(item => ({
        garment: item,
        analysis: calculateCostPerWear(item, goals.currency),
      }));

      if (input?.sortBy === "highest_cpw") {
        return list.sort((a, b) => (b.analysis.costPerWear ?? -1) - (a.analysis.costPerWear ?? -1));
      }
      if (input?.sortBy === "lowest_cpw") {
        return list.sort((a, b) => (a.analysis.costPerWear ?? 999999) - (b.analysis.costPerWear ?? 999999));
      }
      if (input?.sortBy === "most_wears") {
        return list.sort((a, b) => (b.garment.wearCount ?? 0) - (a.garment.wearCount ?? 0));
      }
      if (input?.sortBy === "least_wears") {
        return list.sort((a, b) => (a.garment.wearCount ?? 0) - (b.garment.wearCount ?? 0));
      }
      if (input?.sortBy === "price") {
        return list.sort((a, b) => (b.analysis.purchasePrice ?? 0) - (a.analysis.purchasePrice ?? 0));
      }
      return list;
    }),

  updatePurchasePrice: publicProcedure
    .input(
      z.object({
        garmentId: z.string(),
        purchasePrice: z.string(),
        userId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const success = await updateGarmentPurchasePrice(input.garmentId, uid, input.purchasePrice);
      return { success };
    }),

  logWear: publicProcedure
    .input(
      z.object({
        garmentId: z.string(),
        wornDate: z.string().optional(),
        outfitId: z.string().optional(),
        occasion: z.string().optional(),
        notes: z.string().optional(),
        userId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      return await logGarmentUsage({
        garmentId: input.garmentId,
        userId: uid,
        outfitId: input.outfitId,
        wornDate: input.wornDate || new Date().toISOString().split("T")[0],
        occasion: input.occasion,
        notes: input.notes,
      });
    }),

  getUsageHistory: publicProcedure
    .input(
      z.object({
        garmentId: z.string().optional(),
        userId: z.string().optional(),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getGarmentUsageLogs(uid, input?.garmentId);
    }),

  getExpenses: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const wardrobe = await getUserWardrobe(uid, false);
      const expenses = await getUserClothingExpenses(uid);
      const goals = await getUserSustainabilityGoals(uid);

      return computeFinancialOverview(wardrobe, expenses, goals.currency);
    }),

  addExpense: publicProcedure
    .input(
      z.object({
        title: z.string(),
        expenseType: z.enum(["purchase", "repair", "alteration", "dry_clean", "maintenance", "accessory"]),
        category: z.enum(["Clothing", "Footwear", "Accessories", "Bags", "Maintenance", "Tailoring"]),
        amount: z.string(),
        currency: z.string().default("INR"),
        brand: z.string().optional(),
        expenseDate: z.string().optional(),
        garmentId: z.string().optional(),
        notes: z.string().optional(),
        userId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      return await addClothingExpense({
        userId: uid,
        title: input.title,
        expenseType: input.expenseType,
        category: input.category,
        amount: input.amount,
        currency: input.currency,
        brand: input.brand,
        expenseDate: input.expenseDate || new Date().toISOString().split("T")[0],
        garmentId: input.garmentId,
        notes: input.notes,
      });
    }),

  deleteExpense: publicProcedure
    .input(z.object({ id: z.string(), userId: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const success = await deleteClothingExpense(input.id, uid);
      return { success };
    }),

  updateLifecycle: publicProcedure
    .input(
      z.object({
        garmentId: z.string(),
        lifecycleStatus: z.enum([
          "Newly Purchased",
          "Active",
          "Frequently Used",
          "Stored",
          "Needs Maintenance",
          "Needs Repair",
          "Donated",
          "Recycled",
          "Discarded",
        ]),
        userId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const success = await updateGarmentLifecycleStatus(input.garmentId, uid, input.lifecycleStatus);
      return { success };
    }),

  recordDisposal: publicProcedure
    .input(
      z.object({
        garmentId: z.string(),
        disposalType: z.enum(["donated", "recycled", "discarded"]),
        destination: z.string().optional(),
        disposalDate: z.string().optional(),
        reason: z.string().optional(),
        notes: z.string().optional(),
        userId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      return await recordGarmentDisposal({
        garmentId: input.garmentId,
        userId: uid,
        disposalType: input.disposalType,
        destination: input.destination,
        disposalDate: input.disposalDate || new Date().toISOString().split("T")[0],
        reason: input.reason,
        notes: input.notes,
      });
    }),

  getDisposals: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getUserGarmentDisposals(uid);
    }),

  getGapAnalysis: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const wardrobe = await getUserWardrobe(uid, false);
      return evaluateWardrobeGaps(wardrobe);
    }),

  getSustainableOutfits: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const wardrobe = await getUserWardrobe(uid, false);
      return generateSustainableOutfits(wardrobe);
    }),

  getGoals: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getUserSustainabilityGoals(uid);
    }),

  saveGoals: publicProcedure
    .input(
      z.object({
        monthlyBudget: z.string().optional(),
        currency: z.string().default("INR"),
        targetUtilizationRate: z.number().default(70),
        noBuyChallengeActive: z.boolean().default(false),
        noBuyTargetDays: z.number().default(30),
        noBuyStartDate: z.string().optional(),
        notes: z.string().optional(),
        userId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      return await upsertUserSustainabilityGoals({
        userId: uid,
        monthlyBudget: input.monthlyBudget,
        currency: input.currency,
        targetUtilizationRate: input.targetUtilizationRate,
        noBuyChallengeActive: input.noBuyChallengeActive ? 1 : 0,
        noBuyTargetDays: input.noBuyTargetDays,
        noBuyStartDate: input.noBuyStartDate,
        notes: input.notes,
      });
    }),

  askAssistant: publicProcedure
    .input(
      z.object({
        prompt: z.string(),
        userId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      const wardrobe = await getUserWardrobe(uid, false);
      const expenses = await getUserClothingExpenses(uid);
      const utilization = computeWardrobeUtilization(wardrobe);
      const goals = await getUserSustainabilityGoals(uid);
      const financials = computeFinancialOverview(wardrobe, expenses, goals.currency);

      return await consultAiSustainabilityAssistant(
        input.prompt,
        wardrobe,
        expenses,
        utilization,
        financials
      );
    }),
});

// -------------------------------------------------------------
// STAGE 11 — ADVANCED PERSONALIZATION, NOTIFICATIONS, SEARCH & DASHBOARD
// -------------------------------------------------------------
export const personalizationRouter = router({
  getPreferences: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getUserPreferences(uid);
    }),

  savePreferences: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        fashionStyles: z.array(z.string()).optional(),
        preferredColors: z.array(z.string()).optional(),
        avoidedColors: z.array(z.string()).optional(),
        preferredFits: z.array(z.string()).optional(),
        preferredOccasions: z.array(z.string()).optional(),
        clothingCarePreferences: z.record(z.string(), z.any()).optional(),
        sustainabilityPreferences: z.record(z.string(), z.any()).optional(),
        currency: z.string().default("INR"),
        measurementUnit: z.string().default("metric"),
        timezone: z.string().default("Asia/Kolkata"),
        personalizationEnabled: z.boolean().default(true),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      return await upsertUserPreferences({
        userId: uid,
        fashionStyles: input.fashionStyles ? JSON.stringify(input.fashionStyles) : undefined,
        preferredColors: input.preferredColors ? JSON.stringify(input.preferredColors) : undefined,
        avoidedColors: input.avoidedColors ? JSON.stringify(input.avoidedColors) : undefined,
        preferredFits: input.preferredFits ? JSON.stringify(input.preferredFits) : undefined,
        preferredOccasions: input.preferredOccasions ? JSON.stringify(input.preferredOccasions) : undefined,
        clothingCarePreferences: input.clothingCarePreferences ? JSON.stringify(input.clothingCarePreferences) : undefined,
        sustainabilityPreferences: input.sustainabilityPreferences ? JSON.stringify(input.sustainabilityPreferences) : undefined,
        currency: input.currency,
        measurementUnit: input.measurementUnit,
        timezone: input.timezone,
        personalizationEnabled: input.personalizationEnabled ? 1 : 0,
      });
    }),

  resetPreferences: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await resetUserPreferences(uid);
    }),

  getPrivacySettings: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getUserPrivacySettings(uid);
    }),

  updatePrivacySettings: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        facePhotoConsent: z.boolean(),
        bodyProfileConsent: z.boolean(),
        imageRetentionDays: z.number().default(90),
        analyticsConsent: z.boolean().default(true),
        aiProcessingConsent: z.boolean().default(true),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      return await upsertUserPrivacySettings({
        userId: uid,
        facePhotoConsent: input.facePhotoConsent ? 1 : 0,
        bodyProfileConsent: input.bodyProfileConsent ? 1 : 0,
        imageRetentionDays: input.imageRetentionDays,
        analyticsConsent: input.analyticsConsent ? 1 : 0,
        aiProcessingConsent: input.aiProcessingConsent ? 1 : 0,
      });
    }),

  getOnboarding: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      const record = await getUserOnboarding(uid);
      return {
        onboarding: record,
        steps: ONBOARDING_STEPS,
        standardStyles: STANDARD_FASHION_STYLES,
        standardFits: STANDARD_FIT_PREFERENCES,
        standardOccasions: STANDARD_OCCASIONS,
      };
    }),

  saveOnboardingStep: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        currentStep: z.number(),
        isCompleted: z.boolean().optional(),
        skippedSteps: z.array(z.number()).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      return await upsertUserOnboarding({
        userId: uid,
        currentStep: input.currentStep,
        isCompleted: input.isCompleted ? 1 : 0,
        skippedSteps: input.skippedSteps ? JSON.stringify(input.skippedSteps) : undefined,
      });
    }),

  completeOnboarding: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await upsertUserOnboarding({
        userId: uid,
        currentStep: 10,
        isCompleted: 1,
        completedAt: new Date(),
      });
    }),

  exportData: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await exportAllUserData(uid);
    }),

  deleteOptionalData: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await deleteOptionalUserData(uid);
    }),

  getStyleAffinities: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await computeUserStyleAffinities(uid);
    }),

  recordFeedback: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        outfitId: z.string(),
        feedbackType: z.enum(["like", "dislike", "save", "not_suitable"]),
        styleTag: z.string().optional(),
        comment: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      return await recordRecommendationFeedback({
        userId: uid,
        outfitId: input.outfitId,
        feedbackType: input.feedbackType,
        styleTag: input.styleTag,
        comment: input.comment,
      });
    }),

  getFeedbacks: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getUserRecommendationFeedbacks(uid);
    }),
});

export const notificationsRouter = router({
  list: publicProcedure
    .input(
      z.object({
        userId: z.string().optional(),
        category: z.string().optional(),
        unreadOnly: z.boolean().default(false),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getUserNotifications(uid, input?.category, input?.unreadOnly);
    }),

  markRead: publicProcedure
    .input(
      z.object({
        id: z.string(),
        userId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      return await markNotificationAsRead(input.id, uid);
    }),

  markAllRead: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await markAllNotificationsAsRead(uid);
    }),

  dismiss: publicProcedure
    .input(
      z.object({
        id: z.string(),
        userId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      return await dismissNotification(input.id, uid);
    }),

  sync: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      await syncUserScheduledNotifications(uid);
      return { success: true };
    }),
});

export const searchRouter = router({
  globalSearch: publicProcedure
    .input(
      z.object({
        query: z.string(),
        userId: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input.userId || "guest";
      return await searchGlobalAcrossApp(uid, input.query);
    }),
});

export const dashboardRouter = router({
  summary: publicProcedure
    .input(z.object({ userId: z.string().optional() }).optional())
    .query(async ({ ctx, input }) => {
      const uid = ctx.user ? String(ctx.user.id) : input?.userId || "guest";
      return await getPersonalizedDashboardSummary(uid);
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
  colourProfile: colourProfileRouter,
  bodyProfile: bodyProfileRouter,
  recommendation: recommendationRouter,
  stylist: stylistRouter,
  virtualStyling: virtualStylingRouter,
  clothingCare: clothingCareRouter,
  laundry: laundryRouter,
  sustainability: sustainabilityRouter,
  personalization: personalizationRouter,
  notifications: notificationsRouter,
  search: searchRouter,
  dashboard: dashboardRouter,
});

export type AppRouter = typeof appRouter;

