import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createMockContext(userId?: number, name?: string): TrpcContext {
  return {
    req: {
      headers: {},
      cookies: {},
    } as any,
    res: {
      cookie: () => {},
      clearCookie: () => {},
    } as any,
    user: userId
      ? {
          id: userId,
          openId: `openid-${userId}`,
          name: name || `User ${userId}`,
          email: `user${userId}@example.com`,
          loginMethod: "mock",
          role: "user" as const,
          createdAt: new Date(),
          updatedAt: new Date(),
          lastSignedIn: new Date(),
        }
      : null,
  };
}

describe("Wardrobe End-to-End Functional Pipeline", () => {
  it("executes upload -> AI recognition -> DB storage -> recommendations -> update -> delete", async () => {
    const callerUser1 = appRouter.createCaller(createMockContext(101, "Aarav"));
    const callerUser2 = appRouter.createCaller(createMockContext(102, "Priya"));

    // 1. Upload black cotton t-shirt image
    const sampleBuffer = Buffer.alloc(1500, 0x10); // dark byte values (black tone)
    const base64Data = sampleBuffer.toString("base64");

    const shirt = await callerUser1.wardrobe.uploadAndRecognize({
      filename: "black_crew_tshirt.jpg",
      base64Data,
      contentType: "image/jpeg",
    });

    expect(shirt.id).toBeDefined();
    expect(shirt.name.toLowerCase()).toContain("tshirt");
    expect(shirt.category).toBe("T-shirt");
    expect(shirt.primaryColor).toMatch(/Black|Navy|Charcoal/);
    expect(shirt.imageUrl).toContain("/wardrobe/");

    // 2. Upload blue jeans
    const jeans = await callerUser1.wardrobe.uploadAndRecognize({
      filename: "indigo_slim_jeans.jpg",
      base64Data,
      contentType: "image/jpeg",
    });
    expect(jeans.category).toBe("Jeans");

    // 3. Upload white sneakers
    const shoes = await callerUser1.wardrobe.uploadAndRecognize({
      filename: "white_leather_sneakers.png",
      base64Data,
      contentType: "image/png",
    });
    expect(shoes.category).toBe("Shoes");

    // 4. Verify list retrieval and user isolation
    const user1Wardrobe = await callerUser1.wardrobe.list();
    expect(user1Wardrobe.length).toBeGreaterThanOrEqual(3);
    expect(user1Wardrobe.some(item => item.id === shirt.id)).toBe(true);

    const user2Wardrobe = await callerUser2.wardrobe.list();
    expect(user2Wardrobe.some(item => item.id === shirt.id)).toBe(false);

    // 5. Generate recommendations from real items
    const recs = await callerUser1.wardrobe.recommendations({
      occasion: "Office",
      weather: "Sunny",
      temperature: 25,
      fit: "Regular",
      styles: ["Smart casual"],
      gender: "Male",
    });

    expect(recs.totalGarments).toBeGreaterThanOrEqual(3);
    expect(recs.looks.length).toBe(8);
    expect(recs.looks[0].top).toBe(shirt.name);
    expect(recs.looks[0].bottom).toBe(jeans.name);
    expect(recs.looks[0].shoes).toBe(shoes.name);
    expect(recs.looks[0].reason).toContain(shirt.name);
    expect(recs.looks[0].reason).toContain("25°C");

    // 6. Update garment attributes manually
    const updated = await callerUser1.wardrobe.update({
      id: shirt.id,
      patch: {
        name: "Corrected Onyx Heavyweight Tee",
        primaryColor: "Onyx Black",
        tone: "black",
        fit: "Relaxed",
      },
    });

    expect(updated.name).toBe("Corrected Onyx Heavyweight Tee");
    expect(updated.primaryColor).toBe("Onyx Black");

    // 7. Verify subsequent recommendations reflect the updated attribute
    const updatedRecs = await callerUser1.wardrobe.recommendations({
      occasion: "Office",
      weather: "Sunny",
      temperature: 25,
      fit: "Relaxed",
      styles: ["Smart casual"],
      gender: "Male",
    });
    expect(updatedRecs.looks[0].top).toBe("Corrected Onyx Heavyweight Tee");

    // 8. Delete garment and verify exclusion
    const delResult = await callerUser1.wardrobe.delete({ id: shirt.id });
    expect(delResult.success).toBe(true);

    const afterDelWardrobe = await callerUser1.wardrobe.list();
    expect(afterDelWardrobe.some(item => item.id === shirt.id)).toBe(false);

    // Clean up remaining test items and generated test assets
    await callerUser1.wardrobe.delete({ id: jeans.id });
    await callerUser1.wardrobe.delete({ id: shoes.id });

    [shirt.imageUrl, jeans.imageUrl, shoes.imageUrl].forEach((url) => {
      if (url && typeof url === "string") {
        const filePath = path.join(process.cwd(), "client/public", url.replace(/^\//, ""));
        if (fs.existsSync(filePath)) {
          try {
            fs.unlinkSync(filePath);
          } catch {}
        }
      }
    });
  });
});
