import { describe, it, expect } from "vitest";
import { parseFashionPromptHeuristic, analyzeWardrobeGaps } from "./advancedStylist";
import { saveOutfitPlan, getUserOutfitPlans, deleteOutfitPlan } from "./db";
import type { Garment } from "../drizzle/schema";

describe("Stage 06 — Advanced AI Fashion Stylist", () => {
  describe("Heuristic Fashion Prompt Parsing", () => {
    it("interprets college and casual wear intents", () => {
      const intent = parseFashionPromptHeuristic("I need a streetwear college outfit for tomorrow with blue jeans");
      expect(intent.occasion.toLowerCase()).toBe("college");
      expect(intent.style.toLowerCase()).toBe("streetwear");
      expect(intent.requiredCategories).toContain("jeans");
      expect(intent.requiredColors).toContain("blue");
    });

    it("interprets office and professional business attire", () => {
      const intent = parseFashionPromptHeuristic("Suggest a formal office meeting outfit with a white shirt");
      expect(intent.occasion.toLowerCase()).toBe("office");
      expect(intent.style.toLowerCase()).toBe("formal");
      expect(intent.requiredCategories).toContain("shirt");
      expect(intent.requiredColors).toContain("white");
    });

    it("interprets traditional Indian festive attire", () => {
      const intent = parseFashionPromptHeuristic("I want to wear a traditional kurta for a wedding celebration");
      expect(intent.occasion.toLowerCase()).toBe("wedding");
      expect(intent.isIndianFashion).toBe(true);
      expect(intent.requiredCategories).toContain("traditional");
    });

    it("interprets evening party and social gathering queries", () => {
      const intent = parseFashionPromptHeuristic("Need an outfit for date night dinner and party");
      expect(intent.occasion.toLowerCase()).toBe("party");
    });
  });

  describe("Wardrobe Gap Analysis", () => {
    const mockWardrobe: Garment[] = [
      {
        id: "g1",
        userId: "test-user-1",
        title: "Casual Graphic T-Shirt",
        category: "tops",
        subCategory: "t-shirt",
        primaryColor: "#000000",
        colorName: "Black",
        accentColors: [],
        pattern: "graphic",
        fabricType: "cotton",
        formalityScore: 2,
        weatherSuitability: ["all-season"],
        fitType: "regular",
        conditionStatus: "good",
        wearCount: 4,
        isArchived: false,
        isFavorite: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "g2",
        userId: "test-user-1",
        title: "Distressed Denim Jeans",
        category: "bottoms",
        subCategory: "jeans",
        primaryColor: "#1e3a8a",
        colorName: "Blue",
        accentColors: [],
        pattern: "solid",
        fabricType: "denim",
        formalityScore: 3,
        weatherSuitability: ["all-season"],
        fitType: "slim",
        conditionStatus: "good",
        wearCount: 10,
        isArchived: false,
        isFavorite: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: "g3",
        userId: "test-user-1",
        title: "White Sneakers",
        category: "shoes",
        subCategory: "sneakers",
        primaryColor: "#ffffff",
        colorName: "White",
        accentColors: [],
        pattern: "solid",
        fabricType: "leather",
        formalityScore: 3,
        weatherSuitability: ["all-season"],
        fitType: "regular",
        conditionStatus: "good",
        wearCount: 15,
        isArchived: false,
        isFavorite: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    it("identifies missing essential categories like formal wear, outerwear, and traditional wear", () => {
      const gapReport = analyzeWardrobeGaps(mockWardrobe);
      expect(gapReport.totalItems).toBe(3);
      expect(gapReport.missingEssentials.length).toBeGreaterThan(0);
      
      const gapCategories = gapReport.missingEssentials.map(g => g.category);
      expect(gapCategories).toContain("formal");
      expect(gapCategories).toContain("outerwear");
      expect(gapCategories).toContain("traditional");
      
      expect(gapReport.recommendations.length).toBeGreaterThan(0);
    });

    it("calculates category breakdown accurately", () => {
      const gapReport = analyzeWardrobeGaps(mockWardrobe);
      expect(gapReport.categoryBreakdown["tops"]).toBe(1);
      expect(gapReport.categoryBreakdown["bottoms"]).toBe(1);
      expect(gapReport.categoryBreakdown["shoes"]).toBe(1);
      expect(gapReport.categoryBreakdown["outerwear"]).toBe(0);
    });
  });

  describe("Outfit Planner & Saved Outfits Persistence", () => {
    const testUserId = "stage06-test-user";

    it("saves, retrieves, and deletes an outfit plan", async () => {
      const newPlan = await saveOutfitPlan({
        userId: testUserId,
        plannedDate: "2026-11-28",
        occasion: "presentation",
        title: "Quarterly Review Look",
        topGarmentId: "g1",
        bottomGarmentId: "g2",
        shoesGarmentId: "g3",
        notes: "Remember to iron the shirt before wearing",
      });

      expect(newPlan.id).toBeDefined();
      expect(newPlan.title).toBe("Quarterly Review Look");

      const userPlans = await getUserOutfitPlans(testUserId);
      expect(userPlans.length).toBeGreaterThanOrEqual(1);
      const retrieved = userPlans.find(p => p.id === newPlan.id);
      expect(retrieved).toBeDefined();
      expect(retrieved?.occasion).toBe("presentation");

      const deleteSuccess = await deleteOutfitPlan(newPlan.id, testUserId);
      expect(deleteSuccess).toBe(true);

      const afterDelete = await getUserOutfitPlans(testUserId);
      expect(afterDelete.find(p => p.id === newPlan.id)).toBeUndefined();
    });
  });
});
