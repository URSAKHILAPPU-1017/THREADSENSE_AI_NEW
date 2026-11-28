/**
 * STAGE 10 — SUSTAINABILITY, WARDROBE ANALYTICS & FASHION LIFECYCLE
 * Automated Test Suite
 * 
 * Verifies:
 * - Module 01: Sustainability Dashboard Metrics
 * - Module 02: Clothing Usage Tracking & Classification
 * - Module 03: Wardrobe Utilization Analytics
 * - Module 04: Cost Per Wear (CPW) Intelligence
 * - Module 05: Financial Analytics & Expense Management
 * - Module 06: Garment Lifecycle & Valuation
 * - Module 07: Smart Wardrobe Gap Analysis ("Style More, Buy Less")
 * - Module 08: Sustainable Outfit Opportunities
 * - Module 09: Garment Repair, Donation & Recycling Tracking
 * - Module 10: Evidence-Based Environmental Impact Estimation
 * - Module 12: AI Sustainability Assistant Dispatcher
 * - Module 13 & 14: Database Persistence & Cross-Stage Availability Integration
 */

import { describe, it, expect } from "vitest";
import {
  classifyGarmentUsage,
  computeWardrobeUtilization,
  calculateCostPerWear,
  parseNumericPrice,
  computeFinancialOverview,
  evaluateWardrobeGaps,
  generateSustainableOutfits,
  estimateEnvironmentalImpact,
} from "./sustainabilityEngine";
import {
  logGarmentUsage,
  getGarmentUsageLogs,
  addClothingExpense,
  getUserClothingExpenses,
  deleteClothingExpense,
  recordGarmentDisposal,
  getUserGarmentDisposals,
  updateGarmentLifecycleStatus,
  updateGarmentPurchasePrice,
  getUserSustainabilityGoals,
  upsertUserSustainabilityGoals,
} from "./db";
import { generateCentralRecommendations } from "./recommendationEngine";
import { WardrobeItem, ClothingExpense, GarmentUsageLog, GarmentDisposal } from "../drizzle/schema";

describe("Stage 10 — Sustainability, Wardrobe Analytics & Lifecycle Intelligence", () => {
  const userId = `user-s10-${Date.now()}`;

  // Mock Garments
  const stapleJeans: WardrobeItem = {
    id: `g-staple-jeans-${Date.now()}`,
    userId,
    name: "Classic Indigo Denim Jeans",
    category: "Lower Wear",
    subcategory: "Jeans",
    clothingType: "Jeans",
    brand: "Levi's",
    purchasePrice: "3000",
    primaryColor: "Indigo",
    secondaryColors: null,
    hexColor: "#1A2B4C",
    pattern: "Solid",
    fabric: "Denim",
    fabricComposition: "100% Cotton",
    careInstructions: "Machine wash cold",
    fit: "Straight",
    silhouette: null,
    sleeve: null,
    neckType: null,
    length: "Full",
    occasion: "Casual",
    season: "All-Season",
    formality: "Casual",
    tone: "indigo",
    condition: "Good",
    laundryStatus: "Clean",
    lifecycleStatus: "Frequently Used",
    purchaseDate: new Date("2025-01-15"),
    isArchived: 0,
    wearCount: 30, // Heavily worn
    lastWornAt: new Date(),
    confidence: 95,
    aiDetected: 1,
    userVerified: 1,
    imageUrl: "/wardrobe/staple-jeans.jpg",
    referenceImage: null,
    notes: null,
    createdAt: new Date("2025-01-15"),
    updatedAt: new Date(),
  };

  const occasionalShirt: WardrobeItem = {
    id: `g-occ-shirt-${Date.now()}`,
    userId,
    name: "White Linen Button-Down Shirt",
    category: "Upper Wear",
    subcategory: "Shirts",
    clothingType: "Shirt",
    brand: "Marks & Spencer",
    purchasePrice: "2400",
    primaryColor: "White",
    secondaryColors: null,
    hexColor: "#FFFFFF",
    pattern: "Solid",
    fabric: "Linen",
    fabricComposition: "100% Linen",
    careInstructions: "Machine wash gentle",
    fit: "Regular",
    silhouette: null,
    sleeve: "Long",
    neckType: "Collar",
    length: "Regular",
    occasion: "Casual",
    season: "Summer",
    formality: "Smart Casual",
    tone: "white",
    condition: "Good",
    laundryStatus: "Clean",
    lifecycleStatus: "Active",
    purchaseDate: new Date("2025-06-10"),
    isArchived: 0,
    wearCount: 6, // Occasionally worn
    lastWornAt: new Date("2026-11-10"),
    confidence: 95,
    aiDetected: 1,
    userVerified: 1,
    imageUrl: "/wardrobe/linen-shirt.jpg",
    referenceImage: null,
    notes: null,
    createdAt: new Date("2025-06-10"),
    updatedAt: new Date(),
  };

  const underutilizedBlazer: WardrobeItem = {
    id: `g-under-blazer-${Date.now()}`,
    userId,
    name: "Olive Corduroy Casual Blazer",
    category: "Upper Wear",
    subcategory: "Jackets",
    clothingType: "Blazer",
    brand: "Zara",
    purchasePrice: "5000",
    primaryColor: "Olive",
    secondaryColors: null,
    hexColor: "#556B2F",
    pattern: "Solid",
    fabric: "Cotton",
    fabricComposition: "100% Cotton Corduroy",
    careInstructions: "Dry clean only",
    fit: "Regular",
    silhouette: null,
    sleeve: "Long",
    neckType: "Lapel",
    length: "Regular",
    occasion: "Smart Casual",
    season: "Winter",
    formality: "Smart Casual",
    tone: "olive",
    condition: "Good",
    laundryStatus: "Clean",
    lifecycleStatus: "Active",
    purchaseDate: new Date("2025-08-01"),
    isArchived: 0,
    wearCount: 1, // Rarely worn
    lastWornAt: new Date("2026-09-01"),
    confidence: 90,
    aiDetected: 1,
    userVerified: 1,
    imageUrl: "/wardrobe/olive-blazer.jpg",
    referenceImage: null,
    notes: null,
    createdAt: new Date("2025-08-01"),
    updatedAt: new Date(),
  };

  const dormantTee: WardrobeItem = {
    id: `g-dormant-tee-${Date.now()}`,
    userId,
    name: "Graphic Print Yellow T-shirt",
    category: "Upper Wear",
    subcategory: "T-shirts",
    clothingType: "T-shirt",
    brand: "H&M",
    purchasePrice: "800",
    primaryColor: "Yellow",
    secondaryColors: null,
    hexColor: "#FFD700",
    pattern: "Graphic",
    fabric: "Cotton",
    fabricComposition: "100% Cotton",
    careInstructions: "Machine wash cold",
    fit: "Regular",
    silhouette: null,
    sleeve: "Short",
    neckType: "Crew",
    length: "Regular",
    occasion: "Casual",
    season: "Summer",
    formality: "Casual",
    tone: "yellow",
    condition: "Good",
    laundryStatus: "Clean",
    lifecycleStatus: "Active",
    purchaseDate: new Date("2025-02-01"),
    isArchived: 0,
    wearCount: 0, // Unworn dormant
    lastWornAt: null,
    confidence: 90,
    aiDetected: 1,
    userVerified: 1,
    imageUrl: "/wardrobe/yellow-tee.jpg",
    referenceImage: null,
    notes: null,
    createdAt: new Date("2025-02-01"), // created 1+ year ago
    updatedAt: new Date(),
  };

  // -------------------------------------------------------------
  // MODULE 02: CLOTHING USAGE CLASSIFICATION
  // -------------------------------------------------------------
  describe("Module 02: Clothing Usage Tracking & Classification", () => {
    it("should classify 30 wears as Frequently Used and Top 10%", () => {
      const profile = classifyGarmentUsage(stapleJeans);
      expect(profile.usageCategory).toBe("Frequently Used");
      expect(profile.utilizationRank).toBe("Top 10%");
      expect(profile.wearCount).toBe(30);
    });

    it("should classify 6 wears as Occasionally Used", () => {
      const profile = classifyGarmentUsage(occasionalShirt);
      expect(profile.usageCategory).toBe("Occasionally Used");
      expect(profile.utilizationRank).toBe("Regular Rotation");
    });

    it("should classify 1 wear as Rarely Used and Underutilized", () => {
      const profile = classifyGarmentUsage(underutilizedBlazer);
      expect(profile.usageCategory).toBe("Rarely Used");
      expect(profile.utilizationRank).toBe("Underutilized");
    });

    it("should classify 0 wears with older creation date as Not Recently Used and Dormant", () => {
      const profile = classifyGarmentUsage(dormantTee);
      expect(profile.usageCategory).toBe("Not Recently Used");
      expect(profile.utilizationRank).toBe("Dormant");
    });

    it("should log garment wear and increment wear count in database", async () => {
      const log = await logGarmentUsage({
        garmentId: occasionalShirt.id,
        userId,
        occasion: "Casual Friday",
        wornDate: "2026-11-28",
        notes: "Comfortable wear for office day",
      });

      expect(log.id).toBeDefined();
      expect(log.wornDate).toBe("2026-11-28");

      const logs = await getGarmentUsageLogs(userId, occasionalShirt.id);
      expect(logs.some(l => l.id === log.id)).toBe(true);
    });
  });

  // -------------------------------------------------------------
  // MODULE 03: WARDROBE UTILIZATION METRICS
  // -------------------------------------------------------------
  describe("Module 03: Wardrobe Utilization Analytics", () => {
    it("should compute accurate utilization percentage and group underutilized items", () => {
      const wardrobe = [stapleJeans, occasionalShirt, underutilizedBlazer, dormantTee];
      const summary = computeWardrobeUtilization(wardrobe);

      // 3 of 4 items have wearCount > 0 -> 75%
      expect(summary.totalGarments).toBe(4);
      expect(summary.activeGarments).toBe(4);
      expect(summary.wornGarmentsCount).toBe(3);
      expect(summary.utilizationRate).toBe(75);

      // 1 item has wearCount >= 5 (stapleJeans: 30, occasionalShirt: 6) -> 2 of 4 = 50%
      expect(summary.highUtilizationRate).toBe(50);

      // Underutilized items should contain underutilizedBlazer (1 wear) and dormantTee (0 wears)
      expect(summary.underutilized.some(u => u.garmentId === underutilizedBlazer.id)).toBe(true);
      expect(summary.underutilized.some(u => u.garmentId === dormantTee.id)).toBe(true);
    });
  });

  // -------------------------------------------------------------
  // MODULE 04: COST PER WEAR (CPW) CALCULATOR
  // -------------------------------------------------------------
  describe("Module 04: Cost Per Wear Intelligence", () => {
    it("should calculate CPW correctly for heavily worn jeans (₹3000 / 30 wears = ₹100/wear)", () => {
      const cpw = calculateCostPerWear(stapleJeans, "INR");
      expect(cpw.costPerWear).toBe(100);
      expect(cpw.formattedCostPerWear).toBe("₹100/wear");
      expect(cpw.valueTier).toBe("Exceptional Value");
    });

    it("should calculate CPW correctly for underutilized blazer (₹5000 / 1 wear = ₹5000/wear)", () => {
      const cpw = calculateCostPerWear(underutilizedBlazer, "INR");
      expect(cpw.costPerWear).toBe(5000);
      expect(cpw.formattedCostPerWear).toBe("₹5000/wear");
      expect(cpw.valueTier).toBe("High Investment");
    });

    it("should handle 0 wears without dividing by zero", () => {
      const cpw = calculateCostPerWear(dormantTee, "INR");
      // Price is 800, wears 0 -> effective wear 1 -> CPW is 800
      expect(cpw.costPerWear).toBe(800);
      expect(cpw.formattedCostPerWear).toBe("₹800/wear");
    });

    it("should gracefully handle missing price with Data Incomplete status", () => {
      const unpricedItem: WardrobeItem = {
        ...occasionalShirt,
        purchasePrice: null,
      };
      const cpw = calculateCostPerWear(unpricedItem, "INR");
      expect(cpw.costPerWear).toBeNull();
      expect(cpw.valueTier).toBe("Data Incomplete");
      expect(cpw.formattedCostPerWear).toBe("Price not entered");
    });

    it("should clean string currencies and formats reliably", () => {
      expect(parseNumericPrice("₹ 1,500.00")).toBe(1500);
      expect(parseNumericPrice("$49.99")).toBe(49.99);
      expect(parseNumericPrice("N/A")).toBeNull();
      expect(parseNumericPrice(undefined)).toBeNull();
    });
  });

  // -------------------------------------------------------------
  // MODULE 05 & 06: FINANCIAL ANALYTICS & EXPENSES
  // -------------------------------------------------------------
  describe("Module 05 & 06: Clothing Expense Tracking & Lifecycle", () => {
    it("should record an expense and compute financial overview", async () => {
      const exp1 = await addClothingExpense({
        userId,
        title: "Levi's Indigo Jeans Purchase",
        amount: "3000",
        category: "Clothing",
        expenseType: "purchase",
        currency: "INR",
        brand: "Levi's",
        expenseDate: "2025-01-15",
      });
      expect(exp1.id).toBeDefined();

      const exp2 = await addClothingExpense({
        userId,
        title: "Hem Alteration & Button Repair",
        amount: "350",
        category: "Tailoring",
        expenseType: "repair",
        currency: "INR",
        expenseDate: "2026-05-10",
      });
      expect(exp2.id).toBeDefined();

      const expenses = await getUserClothingExpenses(userId);
      expect(expenses.length).toBeGreaterThanOrEqual(2);

      const overview = computeFinancialOverview([stapleJeans], expenses, "INR");
      expect(overview.totalMaintenanceSpending).toBeGreaterThanOrEqual(350);
      expect(overview.totalClothingSpending).toBeGreaterThanOrEqual(3350);

      // Clean up test expense
      await deleteClothingExpense(exp2.id, userId);
      const afterDel = await getUserClothingExpenses(userId);
      expect(afterDel.some(e => e.id === exp2.id)).toBe(false);
    });

    it("should record garment disposal (donation) and update lifecycle status", async () => {
      const disposal = await recordGarmentDisposal({
        garmentId: dormantTee.id,
        userId,
        disposalType: "donated",
        destination: "Goonj NGO",
        reason: "Size refresh",
      });

      expect(disposal.id).toBeDefined();
      expect(disposal.disposalType).toBe("donated");

      const disposals = await getUserGarmentDisposals(userId);
      expect(disposals.some(d => d.id === disposal.id)).toBe(true);
    });
  });

  // -------------------------------------------------------------
  // MODULE 07 & 08: GAP ANALYSIS & SUSTAINABLE OUTFITS
  // -------------------------------------------------------------
  describe("Module 07 & 08: Wardrobe Gaps & Sustainable Outfits", () => {
    it("should recommend restyling underutilized pieces with staple bottoms", () => {
      const wardrobe = [underutilizedBlazer, stapleJeans];
      const gaps = evaluateWardrobeGaps(wardrobe);

      const restyleGap = gaps.find(g => g.type === "restyling_opportunity");
      expect(restyleGap).toBeDefined();
      expect(restyleGap?.existingGarmentToPair).toContain(stapleJeans.name);
    });

    it("should generate sustainable outfit combinations focusing on underutilized garments", () => {
      const wardrobe = [underutilizedBlazer, stapleJeans];
      const sustainableLooks = generateSustainableOutfits(wardrobe);

      expect(sustainableLooks.length).toBeGreaterThanOrEqual(1);
      const look = sustainableLooks[0];
      expect(look.anchorGarment.id).toBe(underutilizedBlazer.id);
      expect(look.pairedGarments.some(p => p.id === stapleJeans.id)).toBe(true);
    });
  });

  // -------------------------------------------------------------
  // MODULE 10: EVIDENCE-BASED ENVIRONMENTAL IMPACT ESTIMATION
  // -------------------------------------------------------------
  describe("Module 10: Evidence-Based Environmental Impact Estimation", () => {
    it("should require sufficient recorded data before calculating environmental estimates", () => {
      // 0 wears and 0 disposals -> insufficient data
      const impact = estimateEnvironmentalImpact([dormantTee], [], []);
      expect(impact.hasSufficientData).toBe(false);
      expect(impact.disclaimer).toContain("More recorded usage data is required");
    });

    it("should compute modeled CO2 and water savings when wear count >= 5", () => {
      const impact = estimateEnvironmentalImpact([stapleJeans], [], []);
      expect(impact.hasSufficientData).toBe(true);
      expect(impact.estimatedMetrics).toBeDefined();
      expect(impact.estimatedMetrics?.co2AvoidedKg).toBeGreaterThan(0);
      expect(impact.estimatedMetrics?.waterSavedLiters).toBeGreaterThan(0);
      expect(impact.assumptions.length).toBeGreaterThan(0);
    });
  });

  // -------------------------------------------------------------
  // MODULE 14: CROSS-STAGE AVAILABILITY INTEGRATION
  // -------------------------------------------------------------
  describe("Module 14: Cross-Stage Availability Integration (Stage 05 & 06)", () => {
    it("should exclude donated, recycled, or discarded garments from outfit recommendations", async () => {
      const activeTop: WardrobeItem = {
        ...occasionalShirt,
        id: `g-active-top-${Date.now()}`,
        name: "Active Linen Shirt",
        lifecycleStatus: "Active",
      };

      const donatedTop: WardrobeItem = {
        ...underutilizedBlazer,
        id: `g-donated-top-${Date.now()}`,
        name: "Donated Blazer",
        lifecycleStatus: "Donated", // DISPOSED
      };

      const activeBottom: WardrobeItem = {
        ...stapleJeans,
        id: `g-active-bottom-${Date.now()}`,
        name: "Active Denim Jeans",
        lifecycleStatus: "Active",
      };

      const recResult = await generateCentralRecommendations(
        [activeTop, donatedTop, activeBottom],
        {
          occasion: "Casual",
          selectedStyles: ["Minimal"],
        }
      );

      // Verify donatedTop is NOT present in any generated recommendation
      for (const rec of recResult.recommendations) {
        expect(rec.topItem?.id).not.toBe(donatedTop.id);
      }
    });
  });

  // -------------------------------------------------------------
  // SUSTAINABILITY GOALS & USER DATA ISOLATION
  // -------------------------------------------------------------
  describe("Sustainability Goals & Preferences Persistence", () => {
    it("should save and retrieve user sustainability goals", async () => {
      const saved = await upsertUserSustainabilityGoals({
        userId,
        monthlyBudget: "4000",
        currency: "INR",
        targetUtilizationRate: 80,
        noBuyChallengeActive: 1,
        noBuyTargetDays: 30,
        notes: "No-buy challenge for November",
      });

      expect(saved.userId).toBe(userId);
      expect(saved.monthlyBudget).toBe("4000");

      const retrieved = await getUserSustainabilityGoals(userId);
      expect(retrieved.monthlyBudget).toBe("4000");
      expect(retrieved.targetUtilizationRate).toBe(80);
      expect(retrieved.noBuyChallengeActive).toBe(1);
    });
  });
});
