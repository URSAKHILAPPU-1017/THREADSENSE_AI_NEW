import { describe, it, expect } from "vitest";
import {
  normalizeFabric,
  parseCareLabelText,
  generateGarmentCarePlan,
  getStainRemovalGuide,
} from "./clothingCareEngine";
import {
  upsertGarmentCareProfile,
  getGarmentCareProfile,
  saveGarmentCareLabel,
  getGarmentCareLabels,
  logGarmentMaintenance,
  getGarmentMaintenanceLogs,
  getClothingCareDashboardOverview,
  addWardrobeItem,
} from "./db";
import type { WardrobeItem } from "../drizzle/schema";

describe("Stage 08 — Intelligent Clothing Care & Washing Recommendations", () => {
  const testUserId = `test-user-care-${Date.now()}`;

  const mockCottonShirt: WardrobeItem = {
    id: `garment-cotton-${Date.now()}`,
    userId: testUserId,
    name: "Classic Oxford Cotton Shirt",
    category: "Upper Wear",
    clothingType: "Shirt",
    primaryColor: "White",
    fabric: "100% Cotton",
    condition: "Good",
    wearCount: 2,
    isArchived: 0,
    imageUrl: "https://example.com/cotton-shirt.jpg",
    createdAt: new Date(),
    updatedAt: new Date(),
    subcategory: "Formal Shirts",
    brand: "Ralph Lauren",
    purchasePrice: "4500",
    secondaryColors: null,
    hexColor: "#FFFFFF",
    pattern: "Solid",
    fabricComposition: "100% Cotton",
    careInstructions: null,
    fit: "Regular",
    silhouette: null,
    sleeve: "Long Sleeve",
    neckType: "Collared",
    length: null,
    occasion: "Office",
    season: "All-Season",
    formality: "Formal",
    tone: "white",
    lastWornAt: null,
    confidence: 95,
    aiDetected: 1,
    userVerified: 1,
    referenceImage: null,
    notes: "Office essential",
  };

  const mockWoolSweater: WardrobeItem = {
    id: `garment-wool-${Date.now()}`,
    userId: testUserId,
    name: "Merino Wool Knit Sweater",
    category: "Upper Wear",
    clothingType: "Sweater",
    primaryColor: "Navy",
    fabric: "100% Merino Wool",
    condition: "Good",
    wearCount: 4,
    isArchived: 0,
    imageUrl: "https://example.com/wool-sweater.jpg",
    createdAt: new Date(),
    updatedAt: new Date(),
    subcategory: "Knitwear",
    brand: "Uniqlo",
    purchasePrice: "3200",
    secondaryColors: null,
    hexColor: "#000080",
    pattern: "Solid",
    fabricComposition: "100% Wool",
    careInstructions: null,
    fit: "Regular",
    silhouette: null,
    sleeve: "Long Sleeve",
    neckType: "Crewneck",
    length: null,
    occasion: "Casual",
    season: "Winter",
    formality: "Smart Casual",
    tone: "navy",
    lastWornAt: null,
    confidence: 92,
    aiDetected: 1,
    userVerified: 1,
    referenceImage: null,
    notes: "Keep folded",
  };

  const mockSilkBlouse: WardrobeItem = {
    id: `garment-silk-${Date.now()}`,
    userId: testUserId,
    name: "Silk Satin Evening Blouse",
    category: "Upper Wear",
    clothingType: "Blouse",
    primaryColor: "Emerald Green",
    fabric: "Silk",
    condition: "Excellent",
    wearCount: 1,
    isArchived: 0,
    imageUrl: "https://example.com/silk-blouse.jpg",
    createdAt: new Date(),
    updatedAt: new Date(),
    subcategory: "Party Tops",
    brand: "Zara",
    purchasePrice: "5000",
    secondaryColors: null,
    hexColor: "#50C878",
    pattern: "Solid",
    fabricComposition: "100% Mulberry Silk",
    careInstructions: null,
    fit: "Relaxed",
    silhouette: null,
    sleeve: "Short Sleeve",
    neckType: "V-Neck",
    length: null,
    occasion: "Party",
    season: "All-Season",
    formality: "Chic",
    tone: "green",
    lastWornAt: null,
    confidence: 90,
    aiDetected: 1,
    userVerified: 1,
    referenceImage: null,
    notes: "Dry clean or hand wash cold",
  };

  describe("Module 01: Fabric Identification & Blend Normalization", () => {
    it("normalizes standard single-fiber fabrics correctly", () => {
      const cotton = normalizeFabric("100% Organic Cotton");
      expect(cotton.primaryKey).toBe("cotton");
      expect(cotton.isBlend).toBe(false);

      const wool = normalizeFabric("Merino Wool");
      expect(wool.primaryKey).toBe("wool");

      const silk = normalizeFabric("Pure Mulberry Silk");
      expect(silk.primaryKey).toBe("silk");

      const linen = normalizeFabric("Pure Linen");
      expect(linen.primaryKey).toBe("linen");
    });

    it("identifies blended fabrics and prioritizes the most delicate fiber", () => {
      // Cotton + Elastane blend: Spandex/Elastane needs gentle care (no high heat dryer)
      const blend1 = normalizeFabric("98% Cotton + 2% Elastane");
      expect(blend1.isBlend).toBe(true);
      expect(blend1.primaryKey).toBe("spandex");

      // Wool + Acrylic blend: Wool dictates hand wash/flat dry
      const blend2 = normalizeFabric("70% Acrylic / 30% Wool");
      expect(blend2.isBlend).toBe(true);
      expect(blend2.primaryKey).toBe("wool");
    });

    it("returns conservative fallback when fabric is unknown", () => {
      const unknown = normalizeFabric(null);
      expect(unknown.normalized).toBe("Unknown Fabric");
      expect(unknown.primaryKey).toBe("cotton");
    });
  });

  describe("Module 02: Care Label Scanner & Symbol Parsing", () => {
    it("parses OCR label text and extracts human-readable washing and temperature instructions", () => {
      const sampleText = "MACHINE WASH WARM 40C GENTLE CYCLE. DO NOT BLEACH. TUMBLE DRY LOW. COOL IRON 110C. DO NOT DRY CLEAN.";
      const parsed = parseCareLabelText(sampleText);

      expect(parsed.washingMethod).toBe("Gentle machine wash");
      expect(parsed.waterTemperature).toContain("40°C");
      expect(parsed.bleachInstruction).toBe("Do not bleach");
      expect(parsed.dryingInstruction).toBe("Tumble dry low");
      expect(parsed.ironingInstruction).toContain("110°C");
      expect(parsed.dryCleanInstruction).toBe("Do not dry clean");
      expect(parsed.detectedSymbols.length).toBeGreaterThan(0);
    });

    it("detects dry-clean-only restrictions and prohibited washing", () => {
      const dryCleanText = "100% SILK. DRY CLEAN ONLY. DO NOT WASH. DO NOT TUMBLE DRY. COOL IRON WITHOUT STEAM.";
      const parsed = parseCareLabelText(dryCleanText);

      expect(parsed.washingMethod).toBe("Dry clean only");
      expect(parsed.detectedSymbols.some(s => s.category === "dryclean")).toBe(true);
    });
  });

  describe("Module 03, 04, 05: Smart Care Recommendation Generation", () => {
    it("generates correct washing, drying, and ironing guidance for cotton", () => {
      const plan = generateGarmentCarePlan(mockCottonShirt);

      expect(plan.washing.method).toBe("Machine wash");
      expect(plan.washing.temperature).toContain("30°C");
      expect(plan.ironing.allowed).toBe(true);
      expect(plan.ironing.temperature).toContain("200°C");
      expect(plan.drying.canTumbleDry).toBe(true);
      expect(plan.maintenance.storageType).toBe("hang");
    });

    it("enforces gentle washing, flat drying, and no bleach for wool garments", () => {
      const plan = generateGarmentCarePlan(mockWoolSweater);

      expect(plan.washing.method).toContain("Hand wash");
      expect(plan.washing.temperature).toContain("Cold");
      expect(plan.drying.method).toContain("flat");
      expect(plan.drying.canTumbleDry).toBe(false);
      expect(plan.washing.isDelicate).toBe(true);
      expect(plan.maintenance.storageType).toBe("fold"); // Crucial: wool should be folded, not hung!
    });

    it("allows confirmed care labels to override generic fabric recommendations", () => {
      // Mock care label that specifies Dry Clean Only for a cotton blend jacket
      const mockCareLabel = {
        id: "lbl-1",
        garmentId: mockCottonShirt.id,
        userId: testUserId,
        imageUrl: "https://example.com/label.jpg",
        rawOcrText: "DRY CLEAN ONLY",
        detectedSymbols: null,
        extractedInstructions: JSON.stringify({
          washingMethod: "Dry clean only",
          waterTemperature: "Do not wash in water",
          ironingInstruction: "Do not iron this garment",
        }),
        userNotes: null,
        createdAt: new Date(),
      };

      const plan = generateGarmentCarePlan(mockCottonShirt, null, mockCareLabel);

      expect(plan.washing.method).toBe("Dry clean only");
      expect(plan.ironing.allowed).toBe(false);
      expect(plan.careLabelVerified).toBe(true);
      expect(plan.warnings.some(w => w.includes("Care label specifies"))).toBe(true);
    });
  });

  describe("Module 06: AI Stain Removal Assistant", () => {
    it("strictly requires COLD water for blood stains to prevent coagulating proteins", () => {
      const bloodGuide = getStainRemovalGuide({
        stainType: "blood",
        fabricType: "Cotton",
        isDried: false,
      });

      expect(bloodGuide.waterTemperature).toBe("Cold only");
      expect(bloodGuide.prohibitedActions.some(a => a.includes("NEVER use warm or hot water"))).toBe(true);
      expect(bloodGuide.recommendedProducts).toContain("Cold water");
    });

    it("recommends dish soap and warns against dryer heat for oil/grease stains", () => {
      const oilGuide = getStainRemovalGuide({
        stainType: "oil_grease",
        fabricType: "Denim",
        isDried: true,
      });

      expect(bloodGuideDishSoapCheck(oilGuide.recommendedProducts)).toBe(true);
      expect(oilGuide.prohibitedActions.some(a => a.toLowerCase().includes("tumble dry"))).toBe(true);
      expect(oilGuide.initialTreatment).toContain("Dried stain: Pre-soak");
    });

    it("advises professional cleaning for delicate fabrics like silk with severe stains", () => {
      const silkWineGuide = getStainRemovalGuide({
        stainType: "wine",
        fabricType: "Silk",
        isDried: true,
      });

      expect(silkWineGuide.requiresProfessionalCleaning).toBe(true);
      expect(silkWineGuide.safetyCaution).toContain("Silk");
    });
  });

  describe("Module 07, 08 & 10: Database CRUD, Maintenance Tracking & Dashboard Overview", () => {
    it("saves and retrieves garment care profile", async () => {
      const savedProfile = await upsertGarmentCareProfile({
        garmentId: mockCottonShirt.id,
        userId: testUserId,
        fabric: "100% Linen",
        fabricSource: "user_confirmed",
        washingMethod: "Gentle wash",
        waterTemperature: "30°C",
        dryingMethod: "Line dry in shade",
        ironingAllowed: 1,
        ironingTemperature: "High heat (200°C)",
      });

      expect(savedProfile.id).toBeDefined();
      expect(savedProfile.fabric).toBe("100% Linen");

      const retrieved = await getGarmentCareProfile(mockCottonShirt.id, testUserId);
      expect(retrieved).toBeDefined();
      expect(retrieved?.fabric).toBe("100% Linen");
      expect(retrieved?.washingMethod).toBe("Gentle wash");
    });

    it("logs garment maintenance actions and updates condition status", async () => {
      // Add garment to test wardrobe first
      await addWardrobeItem(mockCottonShirt);

      const log = await logGarmentMaintenance({
        garmentId: mockCottonShirt.id,
        userId: testUserId,
        actionType: "repair",
        previousCondition: "Needs repair",
        newCondition: "Good",
        notes: "Mended loose cuff button",
      });

      expect(log.id).toBeDefined();
      expect(log.actionType).toBe("repair");

      const logs = await getGarmentMaintenanceLogs(mockCottonShirt.id, testUserId);
      expect(logs.length).toBeGreaterThanOrEqual(1);
      expect(logs.some(l => l.notes === "Mended loose cuff button")).toBe(true);
    });

    it("saves care label scan records", async () => {
      const label = await saveGarmentCareLabel({
        garmentId: mockWoolSweater.id,
        userId: testUserId,
        imageUrl: "https://example.com/care-label-scan.jpg",
        rawOcrText: "WOOLMARK HAND WASH COLD",
        detectedSymbols: JSON.stringify([{ category: "wash", name: "Hand wash" }]),
        extractedInstructions: JSON.stringify({ washingMethod: "Hand wash" }),
        userNotes: "Verified from inner seam label",
      });

      expect(label.id).toBeDefined();

      const labels = await getGarmentCareLabels(mockWoolSweater.id, testUserId);
      expect(labels.length).toBeGreaterThanOrEqual(1);
      expect(labels[0].imageUrl).toContain("care-label-scan");
    });

    it("calculates accurate clothing care dashboard overview metrics", async () => {
      await addWardrobeItem(mockCottonShirt);
      await addWardrobeItem(mockWoolSweater);
      await addWardrobeItem(mockSilkBlouse);

      const overview = await getClothingCareDashboardOverview(testUserId);
      expect(overview.totalGarments).toBeGreaterThanOrEqual(3);
      expect(overview.totalDelicate).toBeGreaterThanOrEqual(1); // Wool or Silk blouse
    });
  });
});

function bloodGuideDishSoapCheck(products: string[]): boolean {
  return products.some(p => p.toLowerCase().includes("dish soap"));
}
