import { describe, it, expect } from "vitest";
import {
  validateFaceImageBuffer,
  analyzeFaceDirectly,
  createManualColourProfile,
  createWardrobeInferredProfile,
  calculateWardrobeColourCompatibility,
  SEASONAL_PALETTES,
} from "./appearanceAnalysis";
import {
  getUserColourProfile,
  upsertUserColourProfile,
  deleteUserColourProfile,
  deleteFaceImage,
} from "./db";

describe("Stage 03 — Personal Appearance & Colour Intelligence", () => {
  const testUserId = `test-user-s03-${Date.now()}`;

  it("Module 03.2: validates face image buffers for size and extreme lighting", () => {
    // Too small buffer
    const tinyBuffer = Buffer.alloc(100);
    const tinyResult = validateFaceImageBuffer(tinyBuffer);
    expect(tinyResult.isValid).toBe(false);
    expect(tinyResult.notes[0]).toContain("resolution too low");

    // Valid buffer
    const validBuffer = Buffer.alloc(100 * 1024, 120);
    const validResult = validateFaceImageBuffer(validBuffer);
    expect(validResult.isValid).toBe(true);

    // Overexposed buffer
    const brightBuffer = Buffer.alloc(100 * 1024, 250);
    const brightResult = validateFaceImageBuffer(brightBuffer);
    expect(brightResult.isValid).toBe(true);
    expect(brightResult.notes.some((n) => n.includes("overexposed"))).toBe(true);
  });

  it("Module 03.3 & 03.4: computes skin undertone and contrast level deterministically", () => {
    // Generate synthetic warm image buffer (High R, lower B)
    const warmBuffer = Buffer.alloc(20 * 1024);
    for (let i = 0; i < warmBuffer.length; i += 3) {
      warmBuffer[i] = 210; // R
      warmBuffer[i + 1] = 150; // G
      warmBuffer[i + 2] = 90; // B
    }

    const warmResult = analyzeFaceDirectly(warmBuffer);
    expect(warmResult.mode).toBe("face-photo");
    expect(warmResult.undertone).toBe("warm");
    expect(["Spring", "Autumn"]).toContain(warmResult.season);
    expect(warmResult.paletteData.metalRecommendation).toBe("Gold");
  });

  it("Module 03.1 & 03.5: creates manual colour profiles correctly", () => {
    const manualCool = createManualColourProfile({
      undertone: "cool",
      contrastLevel: "high",
      skinTone: "Fair Cool",
    });

    expect(manualCool.mode).toBe("manual");
    expect(manualCool.undertone).toBe("cool");
    expect(manualCool.season).toBe("Winter");
    expect(manualCool.paletteData.metalRecommendation).toBe("Silver");
    expect(manualCool.paletteData.swatches.some((s) => s.name === "Midnight Black")).toBe(true);

    const manualWarm = createManualColourProfile({
      undertone: "warm",
      contrastLevel: "low",
      skinTone: "Golden Warm",
    });
    expect(manualWarm.season).toBe("Spring");
    expect(manualWarm.paletteData.metalRecommendation).toBe("Gold");
  });

  it("Module 03.1: infers colour profile strictly from wardrobe items without requiring a photo", () => {
    const wardrobeItems = [
      { primaryColor: "Olive" },
      { primaryColor: "Brown" },
      { primaryColor: "Beige" },
      { primaryColor: "Maroon" },
      { primaryColor: "Yellow" },
    ];

    const inferred = createWardrobeInferredProfile(wardrobeItems);
    expect(inferred.mode).toBe("wardrobe-only");
    expect(inferred.undertone).toBe("warm");
    expect(inferred.season).toBe("Autumn");
  });

  it("Module 03.7: calculates wardrobe colour compatibility score and actionable recommendations", () => {
    const autumnPalette = SEASONAL_PALETTES.Autumn;

    const testCloset = [
      { id: "1", name: "Terracotta Linen Shirt", primaryColor: "Terracotta Rust" },
      { id: "2", name: "Olive Field Jacket", primaryColor: "Olive Green" },
      { id: "3", name: "Beige Chinos", primaryColor: "Warm Beige" },
      { id: "4", name: "Electric Blue Tee", primaryColor: "Electric Blue" },
    ];

    const report = calculateWardrobeColourCompatibility(autumnPalette, testCloset);
    expect(report.totalAnalyzed).toBe(4);
    expect(report.overallScore).toBeGreaterThan(60);
    expect(report.bestCount).toBeGreaterThanOrEqual(2);
    expect(report.avoidCount).toBe(1);
    expect(report.recommendations.length).toBeGreaterThan(0);
  });

  it("Module 03.9: persists colour profiles with privacy control and photo deletion", async () => {
    const sampleProfile = {
      id: `cp-test-${Date.now()}`,
      userId: testUserId,
      mode: "face-photo",
      skinTone: "Medium Olive",
      undertone: "neutral",
      contrastLevel: "medium",
      season: "Universal",
      faceImageUrl: "https://example.com/face.jpg",
      paletteData: JSON.stringify(SEASONAL_PALETTES.Universal),
      confidence: 88,
      source: "photo-ai",
    };

    // Save profile
    await upsertUserColourProfile(sampleProfile);

    // Retrieve profile
    const retrieved = await getUserColourProfile(testUserId);
    expect(retrieved?.skinTone).toBe("Medium Olive");
    expect(retrieved?.faceImageUrl).toBe("https://example.com/face.jpg");

    // Delete face image while preserving profile
    const deletedImage = await deleteFaceImage(testUserId);
    expect(deletedImage).toBe(true);

    const retrievedAfterImageDelete = await getUserColourProfile(testUserId);
    expect(retrievedAfterImageDelete?.faceImageUrl).toBeNull();
    expect(retrievedAfterImageDelete?.skinTone).toBe("Medium Olive");

    // Full profile deletion
    const deletedProfile = await deleteUserColourProfile(testUserId);
    expect(deletedProfile).toBe(true);

    const retrievedAfterDelete = await getUserColourProfile(testUserId);
    expect(retrievedAfterDelete).toBeUndefined();
  });
});
