import { describe, expect, it } from "vitest";
import {
  getUserWardrobe,
  addWardrobeItem,
  updateWardrobeItem,
  deleteWardrobeItem,
} from "./db";
import { recognizeClothingImage } from "./clothingRecognition";
import { buildInventoryLooks, InventoryGarment } from "@shared/threadsense-refinement";

describe("Wardrobe Core Functional Pipeline", () => {
  it("enforces strict user data isolation across distinct users", async () => {
    const userA = "test-user-alice";
    const userB = "test-user-bob";

    // Clean up previous test runs if any
    const existingA = await getUserWardrobe(userA);
    for (const item of existingA) {
      await deleteWardrobeItem(item.id, userA);
    }
    const existingB = await getUserWardrobe(userB);
    for (const item of existingB) {
      await deleteWardrobeItem(item.id, userB);
    }

    // Add item for user A
    const itemA = await addWardrobeItem({
      id: "item-alice-1",
      userId: userA,
      name: "Alice Navy Silk Blouse",
      category: "Shirt",
      clothingType: "Silk Blouse",
      primaryColor: "Navy",
      pattern: "Solid",
      fabric: "Silk",
      fit: "Relaxed",
      occasion: "Office",
      tone: "navy",
      confidence: 94,
      imageUrl: "/wardrobe/alice-shirt.jpg",
    });

    // Add item for user B
    const itemB = await addWardrobeItem({
      id: "item-bob-1",
      userId: userB,
      name: "Bob Leather Moto Jacket",
      category: "Jacket",
      clothingType: "Moto Jacket",
      primaryColor: "Black",
      pattern: "Solid",
      fabric: "Leather",
      fit: "Tailored",
      occasion: "Casual",
      tone: "black",
      confidence: 96,
      imageUrl: "/wardrobe/bob-jacket.jpg",
    });

    // Verify isolation
    const listA = await getUserWardrobe(userA);
    const listB = await getUserWardrobe(userB);

    expect(listA.some(i => i.id === itemA.id)).toBe(true);
    expect(listA.some(i => i.id === itemB.id)).toBe(false);

    expect(listB.some(i => i.id === itemB.id)).toBe(true);
    expect(listB.some(i => i.id === itemA.id)).toBe(false);

    // User A cannot delete User B's item
    const deletedByWrongUser = await deleteWardrobeItem(itemB.id, userA);
    expect(deletedByWrongUser).toBe(false);
    const verifyBobStillHasItem = await getUserWardrobe(userB);
    expect(verifyBobStillHasItem.some(i => i.id === itemB.id)).toBe(true);

    // Clean up
    await deleteWardrobeItem(itemA.id, userA);
    await deleteWardrobeItem(itemB.id, userB);
  });

  it("recognizes distinct clothing attributes from image buffer and metadata", async () => {
    // Synthetic JPEG header with tall dimensions (height > width) representing trousers
    const tallJpegHeader = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
      0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11,
      0x08, 0x03, 0x20, 0x01, 0x90, 0x03, 0x01, 0x22, 0x00, // 800h x 400w
    ]);
    // Fill with sample dark blue pixel bytes
    const tallBuffer = Buffer.concat([
      tallJpegHeader,
      Buffer.alloc(2000, 0x1a), // dark indigo tone
    ]);

    const result = await recognizeClothingImage(
      tallBuffer,
      "/wardrobe/blue-trousers.jpg",
      "navy_chino_trousers.jpg"
    );

    expect(result.category).toBe("Trousers");
    expect(result.primaryColor).toMatch(/Navy|Blue|Black|Charcoal/);
    expect(result.confidence).toBeGreaterThanOrEqual(70);
    expect(result.fit).toBeDefined();
    expect(result.fabric).toBeDefined();
  });

  it("recognizes ethnic wear (Kurta / Saree) appropriately without Western misclassification", async () => {
    const dummyBuffer = Buffer.alloc(1000, 0x40);
    const kurtaResult = await recognizeClothingImage(
      dummyBuffer,
      "/wardrobe/silk-kurta.jpg",
      "maroon_silk_kurta.jpg"
    );

    expect(kurtaResult.category).toBe("Kurta");
    expect(kurtaResult.clothingType).toContain("Kurta");
    expect(kurtaResult.fabric).toContain("Silk");

    const sareeResult = await recognizeClothingImage(
      dummyBuffer,
      "/wardrobe/kanchipuram-saree.png",
      "kanchipuram_saree.png"
    );
    expect(sareeResult.category).toBe("Saree");
  });

  it("dynamically generates recommendations exclusively using real wardrobe items", () => {
    const wardrobe: InventoryGarment[] = [
      { id: "g-1", name: "Custom Crimson Tee", category: "T-shirt", color: "Crimson", tone: "oxblood", fit: "Regular", style: "Casual", confidence: 90 },
      { id: "g-2", name: "Custom Light Denim", category: "Jeans", color: "Light Blue", tone: "navy", fit: "Straight", style: "Casual", confidence: 92 },
      { id: "g-3", name: "Custom White Runners", category: "Shoes", color: "White", tone: "white", fit: "Regular", style: "Casual", confidence: 95 },
    ];

    const looks = buildInventoryLooks(
      wardrobe,
      "Weekend",
      "Sunny",
      26,
      "Regular",
      ["Casual"],
      "Male"
    );

    expect(looks.length).toBeGreaterThan(0);
    // Ensure every look references the user's actual items, NEVER hardcoded static clothes
    for (const look of looks) {
      expect(look.top).toBe("Custom Crimson Tee");
      expect(look.bottom).toBe("Custom Light Denim");
      expect(look.shoes).toBe("Custom White Runners");
      expect(look.reason).toContain("Custom Crimson Tee");
      expect(look.reason).toContain("26°C");
    }
  });

  it("adapts recommendations when items are updated or deleted", () => {
    // If user changes top color or name
    const modifiedWardrobe: InventoryGarment[] = [
      { id: "g-1", name: "Vintage Oversized Tee", category: "T-shirt", color: "Vintage Black", tone: "black", fit: "Oversized", style: "Streetwear", confidence: 92 },
      { id: "g-2", name: "Custom Light Denim", category: "Jeans", color: "Light Blue", tone: "navy", fit: "Straight", style: "Casual", confidence: 92 },
      { id: "g-3", name: "Custom White Runners", category: "Shoes", color: "White", tone: "white", fit: "Regular", style: "Casual", confidence: 95 },
    ];

    const newLooks = buildInventoryLooks(
      modifiedWardrobe,
      "Street Event",
      "Cool",
      18,
      "Oversized",
      ["Streetwear"],
      "Male"
    );

    expect(newLooks[0].top).toBe("Vintage Oversized Tee");
    expect(newLooks[0].topColor).toBe("black");
    expect(newLooks[0].reason).toContain("Vintage Oversized Tee");
  });
});
