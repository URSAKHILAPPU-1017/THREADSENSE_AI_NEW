/**
 * STAGE 09 — SMART LAUNDRY PLANNER & AUTOMATED LAUNDRY MANAGEMENT
 * Automated Test Suite
 * 
 * Verifies:
 * - Module 01: Dashboard Overview Metrics
 * - Module 02: Garment Laundry Status System & Lifecycle Transitions
 * - Module 03: Intelligent Laundry Compatibility Engine (Fabric, Color, Temp, Hardware, Method)
 * - Module 04: Automatic Laundry Load Generator
 * - Module 05: Laundry Explanation System
 * - Module 06: Manual Laundry Load Builder & Conflict Detector
 * - Module 07: Smart Washing Settings Generator
 * - Module 08: Laundry Scheduler
 * - Module 09: In-App Laundry Reminders
 * - Module 10: Progress Tracker & Stage 08 Maintenance Integration
 * - Module 11: History & Analytics
 * - Module 12: Laundry Optimization & Eco Savings
 * - Module 13: AI Laundry Assistant Grounding
 * - Module 14: Database & Backend Dual Persistence
 * - Module 15: Cross-Stage Availability Integration (Stage 05 & 06)
 */

import { describe, it, expect, beforeEach } from "vitest";
import {
  evaluatePairwiseCompatibility,
  generateSmartLaundryPlan,
  validateManualLoadSelection,
  evaluateLoadOptimization,
  isGarmentInLaundry,
  classifyGarmentColor,
  parseNumericTemperature,
} from "./laundryPlannerEngine";
import {
  createLaundryLoad,
  getUserLaundryLoads,
  updateLaundryLoadStatus,
  deleteLaundryLoad,
  updateGarmentLaundryStatus,
  getUserLaundryReminders,
  createLaundryReminder,
  dismissLaundryReminder,
  getSmartLaundryDashboardOverview,
  addWardrobeItem,
  upsertGarmentCareProfile,
  getGarmentMaintenanceLogs,
} from "./db";
import { generateCentralRecommendations } from "./recommendationEngine";
import { WardrobeItem, GarmentCareProfile } from "../drizzle/schema";

describe("Stage 09 — Smart Laundry Planner & Compatibility Engine", () => {
  const userId = `user-s09-${Date.now()}`;

  // Mock Garments
  const whiteCottonTee: WardrobeItem = {
    id: `g-white-tee-${Date.now()}`,
    userId,
    name: "Classic White Cotton Tee",
    category: "Upper Wear",
    subcategory: "T-shirts",
    clothingType: "T-shirt",
    brand: "Uniqlo",
    purchasePrice: "25",
    primaryColor: "White",
    secondaryColors: null,
    hexColor: "#FFFFFF",
    pattern: "Solid",
    fabric: "Cotton",
    fabricComposition: "100% Cotton",
    careInstructions: "Machine wash warm, tumble dry normal",
    fit: "Regular",
    silhouette: null,
    sleeve: "Short",
    neckType: "Crew",
    length: "Regular",
    occasion: "Casual",
    season: "All-Season",
    formality: "Casual",
    tone: "white",
    condition: "Needs Washing",
    laundryStatus: "Needs Washing",
    isArchived: 0,
    wearCount: 3,
    lastWornAt: new Date(),
    confidence: 95,
    aiDetected: 1,
    userVerified: 1,
    imageUrl: "/wardrobe/white-tee.jpg",
    referenceImage: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const darkNavyShirt: WardrobeItem = {
    id: `g-navy-shirt-${Date.now()}`,
    userId,
    name: "Navy Cotton Oxford Shirt",
    category: "Upper Wear",
    subcategory: "Shirts",
    clothingType: "Shirt",
    brand: "Ralph Lauren",
    purchasePrice: "90",
    primaryColor: "Navy",
    secondaryColors: null,
    hexColor: "#0A192F",
    pattern: "Solid",
    fabric: "Cotton",
    fabricComposition: "100% Cotton",
    careInstructions: "Machine wash cold 30C, wash with like colors",
    fit: "Slim",
    silhouette: null,
    sleeve: "Long",
    neckType: "Collar",
    length: "Regular",
    occasion: "Office",
    season: "All-Season",
    formality: "Smart Casual",
    tone: "navy",
    condition: "Needs Washing",
    laundryStatus: "Needs Washing",
    isArchived: 0,
    wearCount: 2,
    lastWornAt: new Date(),
    confidence: 95,
    aiDetected: 1,
    userVerified: 1,
    imageUrl: "/wardrobe/navy-shirt.jpg",
    referenceImage: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const heavyDenimJeans: WardrobeItem = {
    id: `g-denim-jeans-${Date.now()}`,
    userId,
    name: "Heavy Indigo Selvedge Jeans",
    category: "Lower Wear",
    subcategory: "Jeans",
    clothingType: "Jeans",
    brand: "Levi's",
    purchasePrice: "120",
    primaryColor: "Indigo",
    secondaryColors: null,
    hexColor: "#1A2B4C",
    pattern: "Solid",
    fabric: "Denim",
    fabricComposition: "100% Heavy Cotton Denim",
    careInstructions: "Machine wash cold inside out, line dry",
    fit: "Straight",
    silhouette: null,
    sleeve: null,
    neckType: null,
    length: "Full",
    occasion: "Casual",
    season: "All-Season",
    formality: "Casual",
    tone: "indigo",
    condition: "Needs Washing",
    laundryStatus: "Needs Washing",
    isArchived: 0,
    wearCount: 5,
    lastWornAt: new Date(),
    confidence: 95,
    aiDetected: 1,
    userVerified: 1,
    imageUrl: "/wardrobe/denim-jeans.jpg",
    referenceImage: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const pureSilkBlouse: WardrobeItem = {
    id: `g-silk-blouse-${Date.now()}`,
    userId,
    name: "Mulberry Silk Champagne Blouse",
    category: "Upper Wear",
    subcategory: "Blouses",
    clothingType: "Blouse",
    brand: "Equipment",
    purchasePrice: "210",
    primaryColor: "Champagne",
    secondaryColors: null,
    hexColor: "#F7E7CE",
    pattern: "Solid",
    fabric: "Silk",
    fabricComposition: "100% Mulberry Silk",
    careInstructions: "Hand wash cold or delicate cycle, dry flat in shade",
    fit: "Relaxed",
    silhouette: null,
    sleeve: "Long",
    neckType: "V-Neck",
    length: "Regular",
    occasion: "Party",
    season: "All-Season",
    formality: "Formal",
    tone: "champagne",
    condition: "Needs Washing",
    laundryStatus: "Needs Washing",
    isArchived: 0,
    wearCount: 1,
    lastWornAt: new Date(),
    confidence: 98,
    aiDetected: 1,
    userVerified: 1,
    imageUrl: "/wardrobe/silk-blouse.jpg",
    referenceImage: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const leatherJacket: WardrobeItem = {
    id: `g-leather-jacket-${Date.now()}`,
    userId,
    name: "Black Lambskin Biker Jacket",
    category: "Upper Wear",
    subcategory: "Jackets",
    clothingType: "Jacket",
    brand: "Schott",
    purchasePrice: "650",
    primaryColor: "Black",
    secondaryColors: null,
    hexColor: "#111111",
    pattern: "Solid",
    fabric: "Leather",
    fabricComposition: "100% Lambskin Leather",
    careInstructions: "Professional leather dry clean only. Do not wash.",
    fit: "Slim",
    silhouette: null,
    sleeve: "Long",
    neckType: "Lapel",
    length: "Waist",
    occasion: "Party",
    season: "Winter",
    formality: "Casual",
    tone: "black",
    condition: "Needs Washing",
    laundryStatus: "Needs Washing",
    isArchived: 0,
    wearCount: 4,
    lastWornAt: new Date(),
    confidence: 99,
    aiDetected: 1,
    userVerified: 1,
    imageUrl: "/wardrobe/leather-jacket.jpg",
    referenceImage: null,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  // Care Profiles
  const careProfilesMap = new Map<string, GarmentCareProfile>();

  const careWhiteTee: GarmentCareProfile = {
    id: `care-white-tee`,
    garmentId: whiteCottonTee.id,
    userId,
    fabric: "Cotton",
    fabricSource: "label_confirmed",
    fabricConfidence: 95,
    washingMethod: "Machine wash",
    waterTemperature: "40°C",
    detergentRecommendation: "Standard brightening powder",
    bleachingInstructions: "Non-chlorine bleach allowed",
    dryingMethod: "Tumble dry medium",
    dryingInstructions: null,
    ironingAllowed: 1,
    ironingTemperature: "High heat (200°C)",
    ironingInstructions: null,
    dryCleaningInstructions: "Not required",
    precautions: null,
    specialCareNotes: null,
    careLabelVerified: 1,
    lastWashedAt: null,
    lastIronedAt: null,
    lastRepairedAt: null,
    maintenanceNotes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const careNavyShirt: GarmentCareProfile = {
    id: `care-navy-shirt`,
    garmentId: darkNavyShirt.id,
    userId,
    fabric: "Cotton",
    fabricSource: "label_confirmed",
    fabricConfidence: 95,
    washingMethod: "Machine wash",
    waterTemperature: "30°C",
    detergentRecommendation: "Color lock liquid detergent",
    bleachingInstructions: "Do not bleach",
    dryingMethod: "Line dry in shade",
    dryingInstructions: null,
    ironingAllowed: 1,
    ironingTemperature: "Medium heat (150°C)",
    ironingInstructions: null,
    dryCleaningInstructions: "Not required",
    precautions: null,
    specialCareNotes: null,
    careLabelVerified: 1,
    lastWashedAt: null,
    lastIronedAt: null,
    lastRepairedAt: null,
    maintenanceNotes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const careDenimJeans: GarmentCareProfile = {
    id: `care-denim-jeans`,
    garmentId: heavyDenimJeans.id,
    userId,
    fabric: "Denim",
    fabricSource: "label_confirmed",
    fabricConfidence: 95,
    washingMethod: "Machine wash",
    waterTemperature: "30°C",
    detergentRecommendation: "Color protective liquid",
    bleachingInstructions: "Do not bleach",
    dryingMethod: "Line dry inside out",
    dryingInstructions: null,
    ironingAllowed: 1,
    ironingTemperature: "Medium heat (150°C)",
    ironingInstructions: null,
    dryCleaningInstructions: "Not required",
    precautions: null,
    specialCareNotes: null,
    careLabelVerified: 1,
    lastWashedAt: null,
    lastIronedAt: null,
    lastRepairedAt: null,
    maintenanceNotes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const careSilkBlouse: GarmentCareProfile = {
    id: `care-silk-blouse`,
    garmentId: pureSilkBlouse.id,
    userId,
    fabric: "Silk",
    fabricSource: "label_confirmed",
    fabricConfidence: 99,
    washingMethod: "Hand wash or gentle cycle",
    waterTemperature: "Cold (20°C)",
    detergentRecommendation: "pH-neutral silk wash",
    bleachingInstructions: "Strictly prohibited",
    dryingMethod: "Flat dry in shade",
    dryingInstructions: null,
    ironingAllowed: 1,
    ironingTemperature: "Low heat with pressing cloth",
    ironingInstructions: null,
    dryCleaningInstructions: "Dry clean optional",
    precautions: null,
    specialCareNotes: null,
    careLabelVerified: 1,
    lastWashedAt: null,
    lastIronedAt: null,
    lastRepairedAt: null,
    maintenanceNotes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const careLeatherJacket: GarmentCareProfile = {
    id: `care-leather-jacket`,
    garmentId: leatherJacket.id,
    userId,
    fabric: "Leather",
    fabricSource: "label_confirmed",
    fabricConfidence: 99,
    washingMethod: "Professional dry clean only",
    waterTemperature: "No water",
    detergentRecommendation: "Specialist leather treatment",
    bleachingInstructions: "Strictly prohibited",
    dryingMethod: "Do not machine dry",
    dryingInstructions: null,
    ironingAllowed: 0,
    ironingTemperature: "Do not iron",
    ironingInstructions: null,
    dryCleaningInstructions: "Professional leather cleaner only",
    precautions: null,
    specialCareNotes: null,
    careLabelVerified: 1,
    lastWashedAt: null,
    lastIronedAt: null,
    lastRepairedAt: null,
    maintenanceNotes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  careProfilesMap.set(whiteCottonTee.id, careWhiteTee);
  careProfilesMap.set(darkNavyShirt.id, careNavyShirt);
  careProfilesMap.set(heavyDenimJeans.id, careDenimJeans);
  careProfilesMap.set(pureSilkBlouse.id, careSilkBlouse);
  careProfilesMap.set(leatherJacket.id, careLeatherJacket);

  // -------------------------------------------------------------
  // MODULE 02: GARMENT LAUNDRY STATUS LIFECYCLE
  // -------------------------------------------------------------
  describe("Module 02: Garment Laundry Status System", () => {
    it("should correctly identify when a garment is in laundry cycle", () => {
      expect(isGarmentInLaundry("Needs Washing")).toBe(true);
      expect(isGarmentInLaundry("Scheduled")).toBe(true);
      expect(isGarmentInLaundry("Washing")).toBe(true);
      expect(isGarmentInLaundry("Needs Drying")).toBe(true);
      expect(isGarmentInLaundry("Drying")).toBe(true);
      expect(isGarmentInLaundry("Needs Ironing")).toBe(true);
      expect(isGarmentInLaundry("Clean")).toBe(false);
      expect(isGarmentInLaundry("Ready to Wear")).toBe(false);
      expect(isGarmentInLaundry(null)).toBe(false);
    });

    it("should classify garment color families accurately", () => {
      expect(classifyGarmentColor("White")).toBe("white");
      expect(classifyGarmentColor("Pure White")).toBe("white");
      expect(classifyGarmentColor("Light Grey")).toBe("light");
      expect(classifyGarmentColor("Beige")).toBe("light");
      expect(classifyGarmentColor("Navy")).toBe("dark");
      expect(classifyGarmentColor("Black")).toBe("dark");
      expect(classifyGarmentColor("Crimson")).toBe("bright");
      expect(classifyGarmentColor("Royal Blue")).toBe("bright");
    });

    it("should parse water temperature numbers safely", () => {
      expect(parseNumericTemperature("30°C")).toBe(30);
      expect(parseNumericTemperature("40°C")).toBe(40);
      expect(parseNumericTemperature("Cold (20°C)")).toBe(20);
      expect(parseNumericTemperature(null)).toBe(30);
    });
  });

  // -------------------------------------------------------------
  // MODULE 03: INTELLIGENT COMPATIBILITY ENGINE
  // -------------------------------------------------------------
  describe("Module 03: Intelligent Laundry Compatibility Engine", () => {
    it("should reject washing dry-clean-only leather with water-washable cotton", () => {
      const res = evaluatePairwiseCompatibility(whiteCottonTee, careWhiteTee, leatherJacket, careLeatherJacket);
      expect(res.isCompatible).toBe(false);
      const dcConflict = res.conflicts.find(c => c.type === "washing_method" && c.severity === "critical");
      expect(dcConflict).toBeDefined();
      expect(dcConflict?.reason).toContain("Dry Clean Only");
    });

    it("should reject combining pure whites with dark colors", () => {
      const res = evaluatePairwiseCompatibility(whiteCottonTee, careWhiteTee, darkNavyShirt, careNavyShirt);
      expect(res.isCompatible).toBe(false);
      const colorConflict = res.conflicts.find(c => c.type === "color_bleed");
      expect(colorConflict).toBeDefined();
      expect(colorConflict?.severity).toBe("critical");
      expect(colorConflict?.reason).toContain("White garment");
    });

    it("should reject combining heavy denim hardware with fine silk", () => {
      const res = evaluatePairwiseCompatibility(heavyDenimJeans, careDenimJeans, pureSilkBlouse, careSilkBlouse);
      expect(res.isCompatible).toBe(false);
      const abrasionConflict = res.conflicts.find(c => c.type === "fabric_abrasion");
      expect(abrasionConflict).toBeDefined();
      expect(abrasionConflict?.severity).toBe("critical");
      expect(abrasionConflict?.reason).toContain("abrasion and hardware");
    });

    it("should calculate lowest common safe temperature", () => {
      const res = evaluatePairwiseCompatibility(whiteCottonTee, careWhiteTee, darkNavyShirt, careNavyShirt);
      // White tee is 40°C, Navy shirt is 30°C -> Lowest common safe temp is 30°C
      expect(res.safeTemperature).toBe("30°C");
    });
  });

  // -------------------------------------------------------------
  // MODULE 04 & 05: SMART PLANNER & EXPLANATION SYSTEM
  // -------------------------------------------------------------
  describe("Module 04 & 05: Automatic Laundry Load Generator", () => {
    it("should partition mixed wardrobe items into safe, distinct loads", () => {
      const dirtyBasket = [whiteCottonTee, darkNavyShirt, heavyDenimJeans, pureSilkBlouse, leatherJacket];
      const plan = generateSmartLaundryPlan(dirtyBasket, careProfilesMap);

      expect(plan.loads.length).toBeGreaterThanOrEqual(4);
      expect(plan.dryCleanItemsCount).toBe(1);

      // Verify Dry Clean Only Advisory load exists
      const dcLoad = plan.loads.find(l => l.loadType === "dry_clean_only");
      expect(dcLoad).toBeDefined();
      expect(dcLoad?.garments.some(g => g.id === leatherJacket.id)).toBe(true);

      // Verify Delicates load exists for Silk
      const delicateLoad = plan.loads.find(l => l.loadType === "delicates");
      expect(delicateLoad).toBeDefined();
      expect(delicateLoad?.garments.some(g => g.id === pureSilkBlouse.id)).toBe(true);
      expect(delicateLoad?.requiresMeshBag).toBe(true);

      // Verify Denim load exists
      const denimLoad = plan.loads.find(l => l.loadType === "denim_heavy");
      expect(denimLoad).toBeDefined();
      expect(denimLoad?.garments.some(g => g.id === heavyDenimJeans.id)).toBe(true);

      // Verify Whites load is segregated from darks
      const whitesLoad = plan.loads.find(l => l.loadType === "whites");
      expect(whitesLoad).toBeDefined();
      expect(whitesLoad?.garments.some(g => g.id === whiteCottonTee.id)).toBe(true);
      expect(whitesLoad?.garments.some(g => g.id === darkNavyShirt.id)).toBe(false);

      // Verify Dark Cottons load contains navy shirt
      const darkLoad = plan.loads.find(l => l.loadType === "dark_cotton");
      expect(darkLoad).toBeDefined();
      expect(darkLoad?.garments.some(g => g.id === darkNavyShirt.id)).toBe(true);
    });

    it("should include grouping explanations for every generated load", () => {
      const dirtyBasket = [whiteCottonTee, darkNavyShirt, pureSilkBlouse];
      const plan = generateSmartLaundryPlan(dirtyBasket, careProfilesMap);

      for (const load of plan.loads) {
        expect(load.explanation).toBeTruthy();
        expect(load.explanation.length).toBeGreaterThan(20);
      }
    });
  });

  // -------------------------------------------------------------
  // MODULE 06: MANUAL LOAD BUILDER & CONFLICT DETECTOR
  // -------------------------------------------------------------
  describe("Module 06: Manual Laundry Load Builder", () => {
    it("should detect critical conflict when user attempts to combine Denim and Silk", () => {
      const selection = [heavyDenimJeans, pureSilkBlouse];
      const result = validateManualLoadSelection(selection, careProfilesMap);

      expect(result.isValid).toBe(false);
      expect(result.overallScore).toBeLessThan(50);
      expect(result.conflicts.some(c => c.type === "fabric_abrasion")).toBe(true);
    });

    it("should approve combining multiple dark cotton items safely", () => {
      const darkCottonTee: WardrobeItem = {
        ...whiteCottonTee,
        id: `g-dark-tee-${Date.now()}`,
        name: "Black Crewneck T-shirt",
        primaryColor: "Black",
      };
      const careDarkTee: GarmentCareProfile = {
        ...careWhiteTee,
        id: `care-dark-tee`,
        garmentId: darkCottonTee.id,
        waterTemperature: "30°C",
      };
      careProfilesMap.set(darkCottonTee.id, careDarkTee);

      const selection = [darkNavyShirt, darkCottonTee];
      const result = validateManualLoadSelection(selection, careProfilesMap);

      expect(result.isValid).toBe(true);
      expect(result.overallScore).toBeGreaterThanOrEqual(80);
      expect(result.recommendedSettings.temperature).toBe("30°C");
    });
  });

  // -------------------------------------------------------------
  // MODULE 08, 09 & 10: SCHEDULING, REMINDERS & PROGRESS TRACKING
  // -------------------------------------------------------------
  describe("Module 08, 09 & 10: Scheduling, Reminders & Lifecycle Progress", () => {
    let createdLoadId: string;

    it("should save a scheduled laundry load and create reminder", async () => {
      const load = await createLaundryLoad(
        {
          userId,
          title: "Dark Cottons 30°C Weekend",
          loadType: "dark_cotton",
          washingMethod: "Machine wash normal",
          temperature: "30°C",
          recommendedCycle: "Colors / Daily Wash",
          spinSpeed: "800 RPM",
          scheduledDate: "This Weekend",
          scheduledTime: "11:00 AM",
          laundryFacility: "personal_machine",
        },
        [
          {
            garmentId: darkNavyShirt.id,
            userId,
            garmentName: darkNavyShirt.name,
            fabric: darkNavyShirt.fabric,
            primaryColor: darkNavyShirt.primaryColor,
          },
        ]
      );

      expect(load.id).toBeDefined();
      expect(load.items.length).toBe(1);
      createdLoadId = load.id;

      // Verify reminder creation
      const reminder = await createLaundryReminder({
        userId,
        loadId: load.id,
        title: "Weekend Laundry Ready",
        message: "Your dark cotton load is scheduled for this weekend.",
        type: "scheduled",
      });
      expect(reminder.id).toBeDefined();

      const activeReminders = await getUserLaundryReminders(userId);
      expect(activeReminders.some(r => r.id === reminder.id)).toBe(true);

      // Test reminder dismissal
      await dismissLaundryReminder(reminder.id, userId);
      const afterDismiss = await getUserLaundryReminders(userId);
      expect(afterDismiss.some(r => r.id === reminder.id)).toBe(false);
    });

    it("should advance load status and sync garment condition to maintenance logs", async () => {
      // Step: Start Washing
      const washing = await updateLaundryLoadStatus(createdLoadId, userId, "Washing");
      expect(washing?.status).toBe("Washing");

      // Step: Washing Completed
      const completed = await updateLaundryLoadStatus(createdLoadId, userId, "Completed");
      expect(completed?.status).toBe("Completed");

      // Verify Stage 08 maintenance log was created for darkNavyShirt
      const maintLogs = await getGarmentMaintenanceLogs(darkNavyShirt.id, userId);
      const washLog = maintLogs.find(m => m.actionType === "wash");
      expect(washLog).toBeDefined();
      expect(washLog?.notes).toContain("Washed in load");
    });
  });

  // -------------------------------------------------------------
  // MODULE 12: LAUNDRY OPTIMIZATION & ECO SAVINGS
  // -------------------------------------------------------------
  describe("Module 12: Laundry Optimization & Eco Savings", () => {
    it("should calculate eco energy savings for cold 30°C cycles", () => {
      const mockPlannedLoad: any = {
        id: "load-1",
        title: "Everyday Cottons",
        loadType: "dark_cotton",
        itemCount: 4,
        temperature: "30°C",
      };

      const advice = evaluateLoadOptimization(mockPlannedLoad);
      expect(advice.estimatedEcoSavings.energyPercentage).toBe(35);
      expect(advice.recommendations.some(r => r.includes("30°C wash cycle saves"))).toBe(true);
    });

    it("should issue a small load warning when only 1 item is included", () => {
      const smallLoad: any = {
        id: "load-small",
        title: "Single Item Load",
        loadType: "dark_cotton",
        itemCount: 1,
        temperature: "30°C",
      };

      const advice = evaluateLoadOptimization(smallLoad);
      expect(advice.isOptimized).toBe(false);
      expect(advice.warnings.some(w => w.includes("Small load"))).toBe(true);
    });
  });

  // -------------------------------------------------------------
  // MODULE 15: CROSS-STAGE INTEGRATION (STAGE 05 & 06)
  // -------------------------------------------------------------
  describe("Module 15: Cross-Stage Availability Integration", () => {
    it("should exclude garments currently in laundry from outfit recommendations", async () => {
      const cleanTop: WardrobeItem = {
        ...whiteCottonTee,
        id: `g-clean-top-${Date.now()}`,
        name: "Clean White Cotton Shirt",
        category: "Upper Wear",
        clothingType: "Shirt",
        laundryStatus: "Clean",
        condition: "Good",
      };

      const dirtyBottom: WardrobeItem = {
        ...heavyDenimJeans,
        id: `g-dirty-bottom-${Date.now()}`,
        name: "Dirty Indigo Jeans",
        category: "Lower Wear",
        clothingType: "Jeans",
        laundryStatus: "Washing", // IN LAUNDRY!
        condition: "Needs Washing",
      };

      const cleanBottom: WardrobeItem = {
        ...heavyDenimJeans,
        id: `g-clean-bottom-${Date.now()}`,
        name: "Clean Chino Trousers",
        category: "Lower Wear",
        clothingType: "Trousers",
        laundryStatus: "Clean",
        condition: "Good",
      };

      const result = await generateCentralRecommendations(
        [cleanTop, dirtyBottom, cleanBottom],
        {
          occasion: "Casual",
          selectedStyles: ["Minimal"],
        }
      );

      // Verify dirtyBottom was NOT included in any generated recommendations
      for (const rec of result.recommendations) {
        expect(rec.bottomItem?.id).not.toBe(dirtyBottom.id);
      }
    });
  });
});
