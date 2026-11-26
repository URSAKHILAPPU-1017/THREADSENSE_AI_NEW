import { describe, it, expect, beforeEach } from "vitest";
import {
  generateCentralRecommendations,
  evaluateColorHarmony,
  scoreOccasionMatch,
  scoreWeatherMatch,
} from "./recommendationEngine";
import {
  addWardrobeItem,
  upsertUserColourProfile,
  upsertUserBodyProfile,
  saveOutfitRecommendation,
  getUserRecommendations,
  updateRecommendationFeedback,
} from "./db";
import { WardrobeItem } from "../drizzle/schema";

describe("Stage 05 — Central AI Fashion Recommendation Engine", () => {
  const testUserId = `test-user-s05-${Date.now()}`;

  const top1: any = {
    id: `top-navy-shirt-${Date.now()}`,
    userId: testUserId,
    name: "Navy Cotton Oxford Shirt",
    category: "Upper Wear",
    subcategory: "Formal Shirts",
    clothingType: "Shirt",
    primaryColor: "Navy",
    hexColor: "#1e3a8a",
    fabric: "Cotton",
    formality: "Formal",
    occasion: "Office",
    season: "All Season",
    fit: "Slim",
    condition: "Excellent",
    isArchived: 0,
    wearCount: 4,
  };

  const top2: any = {
    id: `top-white-tee-${Date.now()}`,
    userId: testUserId,
    name: "White Crewneck Cotton Tee",
    category: "Upper Wear",
    subcategory: "T-shirts",
    clothingType: "T-shirt",
    primaryColor: "White",
    hexColor: "#ffffff",
    fabric: "Cotton",
    formality: "Casual",
    occasion: "Casual",
    season: "Summer",
    fit: "Regular",
    condition: "Good",
    isArchived: 0,
    wearCount: 8,
  };

  const bottom1: any = {
    id: `bottom-charcoal-pants-${Date.now()}`,
    userId: testUserId,
    name: "Charcoal Wool Trousers",
    category: "Lower Wear",
    subcategory: "Trousers",
    clothingType: "Trousers",
    primaryColor: "Grey",
    hexColor: "#334155",
    fabric: "Wool",
    formality: "Formal",
    occasion: "Office",
    season: "All Season",
    fit: "Tailored",
    condition: "Good",
    isArchived: 0,
    wearCount: 5,
  };

  const bottom2: any = {
    id: `bottom-denim-jeans-${Date.now()}`,
    userId: testUserId,
    name: "Classic Blue Denim Jeans",
    category: "Lower Wear",
    subcategory: "Jeans",
    clothingType: "Jeans",
    primaryColor: "Blue",
    hexColor: "#2563eb",
    fabric: "Denim",
    formality: "Casual",
    occasion: "Casual",
    season: "All Season",
    fit: "Relaxed",
    condition: "Good",
    isArchived: 0,
    wearCount: 15,
  };

  const shoe1: any = {
    id: `shoe-oxford-${Date.now()}`,
    userId: testUserId,
    name: "Black Leather Oxford Shoes",
    category: "Footwear",
    subcategory: "Formal shoes",
    clothingType: "Shoes",
    primaryColor: "Black",
    hexColor: "#000000",
    fabric: "Leather",
    formality: "Formal",
    occasion: "Office",
    condition: "Excellent",
    isArchived: 0,
    wearCount: 3,
  };

  const sampleCloset: WardrobeItem[] = [top1, top2, bottom1, bottom2, shoe1];

  it("TEST A: generates valid recommendations using strictly authentic owned wardrobe items", async () => {
    const result = await generateCentralRecommendations(sampleCloset, {
      occasion: "Office",
      selectedStyles: ["Smart casual", "Formal"],
    });

    expect(result.recommendations.length).toBeGreaterThan(0);
    const topRec = result.recommendations[0];

    // Verify top, bottom, and shoes belong to test wardrobe
    expect([top1.id, top2.id]).toContain(topRec.topItem?.id);
    expect([bottom1.id, bottom2.id]).toContain(topRec.bottomItem?.id);
    expect(topRec.breakdown.wardrobeScore).toBe(100);
    expect(topRec.reason).toContain("Anchored by your");
  });

  it("TEST B: incorporates personal colour profile into outfit scoring", async () => {
    const winterProfile: any = {
      userId: testUserId,
      season: "Winter",
      undertone: "cool",
      contrastLevel: "high",
    };

    const res = await generateCentralRecommendations(
      sampleCloset,
      { occasion: "Office", selectedStyles: ["Formal"] },
      winterProfile
    );

    // Outfits featuring Navy and White should receive optimal color scores
    expect(res.recommendations.length).toBeGreaterThan(0);
    expect(res.recommendations[0].colorHarmonyNote).toBeDefined();
    expect(res.recommendations[0].breakdown.colorScore).toBeGreaterThanOrEqual(85);
  });

  it("TEST C: personalizes outfit generation with body profile fit preferences", async () => {
    const bodyProfile: any = {
      userId: testUserId,
      defaultFitPreference: "Regular",
      categoryFitPreferences: JSON.stringify({
        "Formal Shirts": "Slim",
        "Jeans": "Relaxed",
      }),
      isEnabledForRecommendations: 1,
    };

    const res = await generateCentralRecommendations(
      sampleCloset,
      { occasion: "Casual", selectedStyles: ["Casual"], enableBodyProfileFit: true },
      undefined,
      bodyProfile
    );

    expect(res.recommendations[0].fitGuidanceNote).toContain("directly aligns");
    expect(res.recommendations[0].breakdown.fitScore).toBeGreaterThan(80);
  });

  it("TEST D: adapts recommendations to occasion requirements", () => {
    // Office occasion
    const officeTopScore = scoreOccasionMatch(top1, "Office");
    const casualTopInOffice = scoreOccasionMatch(top2, "Office");
    expect(officeTopScore).toBeGreaterThan(casualTopInOffice);

    // Casual occasion
    const casualTopScore = scoreOccasionMatch(top2, "Casual");
    expect(casualTopScore).toBe(100);
  });

  it("TEST E: considers weather context and handles unavailable weather gracefully", () => {
    // Hot summer weather (32°C)
    const hotWeatherMatch = scoreWeatherMatch(top2, {
      temperature: 32,
      condition: "Sunny",
      isAvailable: true,
    });
    expect(hotWeatherMatch.score).toBeGreaterThanOrEqual(90);

    // Unavailable weather
    const noWeather = scoreWeatherMatch(top1, {
      temperature: 20,
      condition: "Unknown",
      isAvailable: false,
    });
    expect(noWeather.note).toContain("Weather context not considered");
  });

  it("TEST H & I: records recommendation feedback and persists saved outfits", async () => {
    const rec = await saveOutfitRecommendation({
      id: `rec-test-${Date.now()}`,
      userId: testUserId,
      title: "Navy Shirt × Charcoal Trousers",
      occasion: "Office",
      topGarmentId: top1.id,
      bottomGarmentId: bottom1.id,
      shoesGarmentId: shoe1.id,
      score: 95,
      reason: "Classic formal synergy",
      stylingApproach: "Best Match",
      status: "saved",
    });

    expect(rec.userId).toBe(testUserId);
    expect(rec.status).toBe("saved");

    // Submit like feedback
    const withFeedback = await updateRecommendationFeedback(rec.id, testUserId, "like");
    expect(withFeedback?.feedback).toBe("like");

    // Retrieve saved
    const savedList = await getUserRecommendations(testUserId, "saved");
    expect(savedList.length).toBe(1);
    expect(savedList[0].id).toBe(rec.id);
  });

  it("TEST K: explains limitations when user wardrobe is insufficient", async () => {
    const emptyRes = await generateCentralRecommendations([], { occasion: "Casual", selectedStyles: [] });
    expect(emptyRes.recommendations.length).toBe(0);
    expect(emptyRes.insufficientClosetNotice).toContain("empty");

    const onlyPants = await generateCentralRecommendations([bottom1], { occasion: "Office", selectedStyles: [] });
    expect(onlyPants.recommendations.length).toBe(0);
    expect(onlyPants.insufficientClosetNotice).toContain("No tops or one-piece garments found");
  });
});
