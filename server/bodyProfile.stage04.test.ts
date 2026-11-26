import { describe, it, expect } from "vitest";
import {
  cmToInches,
  inchesToCm,
  kgToLbs,
  lbsToKg,
  normalizeMeasurementsToCm,
  formatMeasurementsForDisplay,
  calculateProportionGuidance,
  estimateSizeAssistance,
  evaluateGarmentFit,
} from "./bodyFitIntelligence";
import {
  getUserBodyProfile,
  upsertUserBodyProfile,
  deleteUserBodyProfile,
} from "./db";

describe("Stage 04 — Body Profile & Fit Intelligence", () => {
  const testUserId = `test-user-s04-${Date.now()}`;

  it("Test A & C: verifies unit conversion functions (cm <-> in, kg <-> lbs)", () => {
    // 100 cm is ~39.4 inches
    expect(cmToInches(100)).toBe(39.4);
    // 39.4 inches is ~100.1 cm
    expect(inchesToCm(39.4)).toBe(100.1);

    // 70 kg is ~154.3 lbs
    expect(kgToLbs(70)).toBe(154.3);
    // 154.3 lbs is ~70.0 kg
    expect(lbsToKg(154.3)).toBe(70);

    // Handles undefined and null gracefully
    expect(cmToInches(null)).toBeUndefined();
    expect(kgToLbs(undefined)).toBeUndefined();
  });

  it("Test B: normalizes imperial & metric measurements to internal cm storage", () => {
    const imperialInputs = {
      shoulder: 18, // 18 inches = 45.7 cm
      chest: 40,    // 40 inches = 101.6 cm
      waist: 32,    // 32 inches = 81.3 cm
      inseam: 31,   // 31 inches = 78.7 cm
    };

    const normalized = normalizeMeasurementsToCm(imperialInputs, "imperial");
    expect(normalized.shoulderCm).toBe(45.7);
    expect(normalized.chestCm).toBe(101.6);
    expect(normalized.waistCm).toBe(81.3);
    expect(normalized.inseamCm).toBe(78.7);

    // Display formatted back in imperial
    const formattedDisplay = formatMeasurementsForDisplay(normalized, "imperial");
    expect(formattedDisplay.unit).toBe("in");
    expect(formattedDisplay.waist).toBe(32);
    expect(formattedDisplay.chest).toBe(40);
  });

  it("Test D: evaluates category-specific fit preferences against garment cuts", () => {
    const userCategoryFits = {
      "T-shirts": "Regular" as const,
      "Shirts": "Slim" as const,
      "Jeans": "Relaxed" as const,
      "Jackets": "Oversized" as const,
    };

    // Case 1: T-shirt with matching fit
    const matchTee = evaluateGarmentFit(
      { category: "T-shirt", subcategory: "T-shirts", fit: "Regular" },
      userCategoryFits
    );
    expect(matchTee.fitAlignment).toBe("Matches Preference");
    expect(matchTee.guidanceText).toContain("directly aligns");

    // Case 2: Shirt with different cut (Regular vs preferred Slim)
    const diffShirt = evaluateGarmentFit(
      { category: "Shirt", subcategory: "Shirts", fit: "Regular" },
      userCategoryFits
    );
    expect(diffShirt.fitAlignment).toBe("Different Cut");
    expect(diffShirt.guidanceText).toContain("tailored as Regular");
  });

  it("Test E: computes non-judgmental silhouette guidance and proportion notes", () => {
    const measurements = {
      shoulderCm: 115,
      chestCm: 102,
      waistCm: 82,
      hipCm: 98,
      inseamCm: 84,
    };
    const heightCm = 180;

    const guidance = calculateProportionGuidance(measurements, heightCm);
    expect(guidance.shoulderToWaistNote).toBeDefined();
    expect(guidance.waistToHipNote).toBeDefined();
    expect(guidance.trouserRiseSuggestion).toBeDefined();
    expect(guidance.silhouetteOptions.length).toBeGreaterThan(0);
    expect(guidance.disclaimer).toContain("purely styling options");
  });

  it("Test F: estimates size assistance and transparently explains measurement uncertainty", () => {
    // Complete measurements
    const complete = {
      shoulderCm: 46,
      chestCm: 100, // ~39.4" -> M
      waistCm: 81,  // ~31.9" -> 32
      hipCm: 96,
      inseamCm: 80,
    };
    const estComplete = estimateSizeAssistance(complete, 178);
    expect(estComplete.estimatedTopSize).toContain("M");
    expect(estComplete.estimatedBottomSize).toContain("32");
    expect(estComplete.confidence).toBe("High");
    expect(estComplete.missingMeasurements.length).toBe(0);

    // Incomplete measurements (missing chest & waist)
    const incomplete = {
      shoulderCm: 45,
    };
    const estIncomplete = estimateSizeAssistance(incomplete, 175);
    expect(estIncomplete.confidence).toBe("Approximate");
    expect(estIncomplete.missingMeasurements).toContain("Chest circumference");
    expect(estIncomplete.missingMeasurements).toContain("Waist circumference");
    expect(estIncomplete.explanation).toContain("approximate");
  });

  it("Test G, H & Acceptance: handles profile persistence, updating, privacy controls, and deletion", async () => {
    // 1. Initial State: No profile exists
    const initial = await getUserBodyProfile(testUserId);
    expect(initial).toBeUndefined();

    // 2. Create profile with optional fields
    const created = await upsertUserBodyProfile({
      id: `bp-${Date.now()}`,
      userId: testUserId,
      heightCm: "178.0",
      weightKg: "72.5",
      preferredUnit: "metric",
      defaultFitPreference: "Regular",
      categoryFitPreferences: JSON.stringify({
        "T-shirts": "Regular",
        "Jeans": "Relaxed",
      }),
      measurements: JSON.stringify({
        chestCm: 100,
        waistCm: 82,
      }),
      isEnabledForRecommendations: 1,
    });
    expect(created.userId).toBe(testUserId);
    expect(created.heightCm).toBe("178.0");

    // 3. Retrieve profile
    const retrieved = await getUserBodyProfile(testUserId);
    expect(retrieved).toBeDefined();
    expect(retrieved?.defaultFitPreference).toBe("Regular");

    // 4. Update profile (switch preference and disable)
    const updated = await upsertUserBodyProfile({
      ...retrieved!,
      defaultFitPreference: "Relaxed",
      isEnabledForRecommendations: 0,
    });
    expect(updated.defaultFitPreference).toBe("Relaxed");
    expect(updated.isEnabledForRecommendations).toBe(0);

    // 5. Delete profile
    const deleted = await deleteUserBodyProfile(testUserId);
    expect(deleted).toBe(true);

    const afterDelete = await getUserBodyProfile(testUserId);
    expect(afterDelete).toBeUndefined();
  });
});
