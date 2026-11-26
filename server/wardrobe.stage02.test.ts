import { describe, it, expect, beforeEach } from "vitest";
import {
  addWardrobeItem,
  getUserWardrobe,
  getWardrobeStats,
  searchAndFilterWardrobe,
  archiveWardrobeItem,
  restoreWardrobeItem,
  logWearItem,
  updateWardrobeItem,
  deleteWardrobeItem,
} from "./db";
import {
  findPotentialDuplicates,
  STANDARD_COLORS,
  CLOTHING_HIERARCHY,
  CLOTHING_CONDITIONS,
} from "@shared/threadsense-refinement";

describe("Stage 02 — Smart Digital Wardrobe", () => {
  const testUserId = `test-user-s02-${Date.now()}`;

  const item1 = {
    id: `item-top-1-${Date.now()}`,
    userId: testUserId,
    name: "Classic White Linen Shirt",
    category: "Upper Wear",
    subcategory: "Casual Shirts",
    clothingType: "Shirt",
    primaryColor: "White",
    secondaryColors: JSON.stringify(["Beige"]),
    hexColor: "#FFFFFF",
    pattern: "Solid",
    fabric: "Linen",
    fabricComposition: "100% Linen",
    brand: "Zara",
    purchasePrice: "2499.00",
    fit: "Regular",
    sleeve: "Long Sleeve",
    neckType: "Collared",
    occasion: "Casual",
    tone: "white",
    season: "Summer",
    formality: "Casual",
    condition: "Excellent",
    confidence: 94,
    imageUrl: "https://example.com/shirt.jpg",
    referenceImage: "https://example.com/shirt.jpg",
    notes: "Breathable summer staple",
    isArchived: 0,
    wearCount: 3,
  };

  const item2 = {
    id: `item-bottom-1-${Date.now()}`,
    userId: testUserId,
    name: "Dark Navy Slim Jeans",
    category: "Lower Wear",
    subcategory: "Jeans",
    clothingType: "Jeans",
    primaryColor: "Navy",
    secondaryColors: JSON.stringify(["Blue"]),
    hexColor: "#1B2A4A",
    pattern: "Solid",
    fabric: "Denim",
    fabricComposition: "98% Cotton 2% Elastane",
    brand: "Levi's",
    purchasePrice: "3999.00",
    fit: "Slim",
    sleeve: "N/A",
    neckType: "N/A",
    occasion: "Casual",
    tone: "navy",
    season: "All Season",
    formality: "Casual",
    condition: "Good",
    confidence: 95,
    imageUrl: "https://example.com/jeans.jpg",
    referenceImage: "https://example.com/jeans.jpg",
    notes: "Everyday stretch denim",
    isArchived: 0,
    wearCount: 12,
  };

  const item3 = {
    id: `item-ethnic-1-${Date.now()}`,
    userId: testUserId,
    name: "Maroon Silk Festive Kurta",
    category: "Indian and Traditional",
    subcategory: "Kurtas",
    clothingType: "Kurta",
    primaryColor: "Maroon",
    secondaryColors: JSON.stringify(["Gold"]),
    hexColor: "#800000",
    pattern: "Textured",
    fabric: "Silk",
    fabricComposition: "100% Raw Silk",
    brand: "Fabindia",
    purchasePrice: "4500.00",
    fit: "Regular",
    sleeve: "Full Sleeve",
    neckType: "Mandarin Collar",
    occasion: "Wedding",
    tone: "oxblood",
    season: "Winter",
    formality: "Ethnic / Festive",
    condition: "Needs ironing",
    confidence: 90,
    imageUrl: "https://example.com/kurta.jpg",
    referenceImage: "https://example.com/kurta.jpg",
    notes: "Diwali & wedding wear",
    isArchived: 0,
    wearCount: 1,
  };

  beforeEach(async () => {
    await addWardrobeItem(item1);
    await addWardrobeItem(item2);
    await addWardrobeItem(item3);
  });

  it("Module 02.1: calculates accurate wardrobe dashboard statistics", async () => {
    const stats = await getWardrobeStats(testUserId);

    expect(stats.total).toBe(3);
    expect(stats.tops).toBe(1);
    expect(stats.bottoms).toBe(1);
    expect(stats.traditional).toBe(1);
    expect(stats.archived).toBe(0);

    // Category breakdown
    expect(stats.byCategory["Upper Wear"]).toBe(1);
    expect(stats.byCategory["Lower Wear"]).toBe(1);
    expect(stats.byCategory["Indian and Traditional"]).toBe(1);

    // Color breakdown
    expect(stats.byColor["White"]).toBe(1);
    expect(stats.byColor["Navy"]).toBe(1);
    expect(stats.byColor["Maroon"]).toBe(1);

    // Condition breakdown
    expect(stats.byCondition["Excellent"]).toBe(1);
    expect(stats.byCondition["Good"]).toBe(1);
    expect(stats.byCondition["Needs ironing"]).toBe(1);

    // Frequently worn items sort correctly
    expect(stats.frequentlyWorn.length).toBeGreaterThan(0);
    expect(stats.frequentlyWorn[0].name).toBe("Dark Navy Slim Jeans");
  });

  it("Module 02.4: performs smart search across name, category, fabric, brand, and color", async () => {
    const searchLinen = await searchAndFilterWardrobe(testUserId, { query: "Linen" });
    expect(searchLinen.length).toBe(1);
    expect(searchLinen[0].name).toContain("Linen");

    const searchBrand = await searchAndFilterWardrobe(testUserId, { query: "Levi's" });
    expect(searchBrand.length).toBe(1);
    expect(searchBrand[0].name).toContain("Navy");

    const searchColor = await searchAndFilterWardrobe(testUserId, { query: "Maroon" });
    expect(searchColor.length).toBe(1);
    expect(searchColor[0].category).toBe("Indian and Traditional");
  });

  it("Module 02.5: performs multi-dimensional filtering and sorting", async () => {
    // Filter by category
    const filteredCat = await searchAndFilterWardrobe(testUserId, {
      category: "Lower Wear",
    });
    expect(filteredCat.length).toBe(1);
    expect(filteredCat[0].subcategory).toBe("Jeans");

    // Filter by condition
    const filteredCondition = await searchAndFilterWardrobe(testUserId, {
      condition: "Needs ironing",
    });
    expect(filteredCondition.length).toBe(1);
    expect(filteredCondition[0].name).toContain("Kurta");

    // Sort by wear count descending
    const sortedWear = await searchAndFilterWardrobe(testUserId, {
      sort: "wear_count",
    });
    expect(sortedWear[0].name).toBe("Dark Navy Slim Jeans");
    expect(sortedWear[0].wearCount).toBe(12);
  });

  it("Module 02.7: detects potential duplicates with similarity scoring", () => {
    const candidate = {
      category: "Lower Wear",
      clothingType: "Jeans",
      primaryColor: "Navy",
      pattern: "Solid",
      fabric: "Denim",
    };

    const duplicates = findPotentialDuplicates(candidate, [item1, item2, item3], 60);
    expect(duplicates.length).toBe(1);
    expect(duplicates[0].item.name).toBe("Dark Navy Slim Jeans");
    expect(duplicates[0].score).toBeGreaterThanOrEqual(70);
  });

  it("Module 02.8 & 02.9: handles condition update, wear logging, archive and restore", async () => {
    // Log wear
    const worn = await logWearItem(item1.id, testUserId);
    expect(worn?.wearCount).toBe(4);

    // Update condition
    const updated = await updateWardrobeItem(item1.id, testUserId, {
      condition: "Needs washing",
    });
    expect(updated?.condition).toBe("Needs washing");

    // Archive item
    const archived = await archiveWardrobeItem(item1.id, testUserId);
    expect(archived?.isArchived).toBe(1);

    // List without archived should exclude item1
    const activeItems = await getUserWardrobe(testUserId, false);
    expect(activeItems.find((i) => i.id === item1.id)).toBeUndefined();
    expect(activeItems.length).toBe(2);

    // List with archived should include item1
    const allItems = await getUserWardrobe(testUserId, true);
    expect(allItems.find((i) => i.id === item1.id)).toBeDefined();
    expect(allItems.length).toBe(3);

    // Restore item
    const restored = await restoreWardrobeItem(item1.id, testUserId);
    expect(restored?.isArchived).toBe(0);

    const activeAfterRestore = await getUserWardrobe(testUserId, false);
    expect(activeAfterRestore.find((i) => i.id === item1.id)).toBeDefined();
  });

  it("Module 02.6: verifies standard colors, clothing hierarchy, and conditions definitions", () => {
    expect(STANDARD_COLORS.length).toBe(17);
    const colorNames = STANDARD_COLORS.map(c => c.name);
    expect(colorNames).toContain("Black");
    expect(colorNames).toContain("Navy");
    expect(colorNames).toContain("Maroon");
    expect(colorNames).toContain("Multicolour");

    expect(Object.keys(CLOTHING_HIERARCHY)).toContain("Upper Wear");
    expect(Object.keys(CLOTHING_HIERARCHY)).toContain("Lower Wear");
    expect(Object.keys(CLOTHING_HIERARCHY)).toContain("One-Piece Clothing");
    expect(Object.keys(CLOTHING_HIERARCHY)).toContain("Indian and Traditional Clothing");
    expect(Object.keys(CLOTHING_HIERARCHY)).toContain("Footwear");
    expect(Object.keys(CLOTHING_HIERARCHY)).toContain("Accessories");

    expect(CLOTHING_CONDITIONS).toContain("New");
    expect(CLOTHING_CONDITIONS).toContain("Needs washing");
    expect(CLOTHING_CONDITIONS).toContain("Needs repair");
    expect(CLOTHING_CONDITIONS).toContain("Archived");
  });
});
