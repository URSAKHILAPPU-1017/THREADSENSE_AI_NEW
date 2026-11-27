/**
 * STAGE 09 — SMART LAUNDRY PLANNER & AUTOMATED LAUNDRY MANAGEMENT
 * 
 * Implements:
 * - Module 02: Garment Laundry Status System
 * - Module 03: Intelligent Laundry Compatibility Engine
 * - Module 04: Automatic Laundry Load Generator
 * - Module 05: Laundry Explanation System
 * - Module 06: Manual Laundry Load Builder & Conflict Detector
 * - Module 07: Smart Washing Settings Generator
 * - Module 12: Laundry Optimization & Eco Savings
 * - Module 13: AI Laundry Assistant Dispatcher
 */

import { WardrobeItem, GarmentCareProfile, LaundryLoad, LaundryLoadItem } from "../drizzle/schema";
import { normalizeFabric, FabricType, FABRIC_CARE_DATABASE } from "./clothingCareEngine";
import { invokeLLM } from "./_core/llm";
import { ENV } from "./_core/env";

// -------------------------------------------------------------
// MODULE 02: GARMENT LAUNDRY STATUS TYPES & TRANSITIONS
// -------------------------------------------------------------
export type LaundryStatus =
  | "Clean"
  | "Needs Washing"
  | "Scheduled"
  | "Ready for Washing"
  | "Washing"
  | "Washing Completed"
  | "Needs Drying"
  | "Drying"
  | "Drying Completed"
  | "Needs Ironing"
  | "Ready to Wear";

export const LAUNDRY_STATUS_FLOW: LaundryStatus[] = [
  "Clean",
  "Needs Washing",
  "Scheduled",
  "Ready for Washing",
  "Washing",
  "Washing Completed",
  "Needs Drying",
  "Drying",
  "Drying Completed",
  "Needs Ironing",
  "Ready to Wear",
];

export function isGarmentInLaundry(status?: string | null): boolean {
  if (!status) return false;
  const s = status.toLowerCase();
  return [
    "needs washing",
    "scheduled",
    "ready for washing",
    "washing",
    "washing completed",
    "needs drying",
    "drying",
    "drying completed",
    "needs ironing",
  ].includes(s);
}

// -------------------------------------------------------------
// MODULE 03: COMPATIBILITY DEFINITIONS & COLOR CLUSTERING
// -------------------------------------------------------------
export type ColorFamily = "white" | "light" | "dark" | "bright" | "unknown";

export function classifyGarmentColor(colorStr?: string | null): ColorFamily {
  if (!colorStr) return "unknown";
  const c = colorStr.toLowerCase();

  if (/white|pure white|off white|snow|ivory/i.test(c)) return "white";
  if (/beige|cream|light grey|heather grey|pastel|soft pink|light blue|light green|khaki|tan|peach|pale/i.test(c)) return "light";
  if (/black|navy|dark blue|charcoal|dark grey|dark brown|deep purple|burgundy|maroon|midnight/i.test(c)) return "dark";
  if (/red|crimson|orange|yellow|bright green|emerald|royal blue|turquoise|magenta|fuchsia|violet|hot pink/i.test(c)) return "bright";
  return "dark"; // Default conservative classification for contrast
}

export function parseNumericTemperature(tempStr?: string | null): number {
  if (!tempStr) return 30; // Safe default
  if (/cold/i.test(tempStr)) return 20;
  const match = tempStr.match(/(\d+)/);
  if (match) return parseInt(match[1], 10);
  return 30;
}

export interface CompatibilityConflict {
  type: "washing_method" | "temperature" | "color_bleed" | "fabric_abrasion" | "lint_transfer" | "bleach" | "uncertainty";
  severity: "critical" | "warning";
  garmentAId: string;
  garmentAName: string;
  garmentBId: string;
  garmentBName: string;
  reason: string;
  suggestion: string;
}

export interface PairwiseCompatibility {
  isCompatible: boolean;
  score: number; // 0 - 100
  conflicts: CompatibilityConflict[];
  safeTemperature: string;
  safeCycle: string;
  requiresMeshBag: boolean;
  notes: string[];
}

/**
 * Evaluates whether two garments can be washed in the same load.
 */
export function evaluatePairwiseCompatibility(
  garmentA: WardrobeItem,
  careA: GarmentCareProfile | undefined,
  garmentB: WardrobeItem,
  careB: GarmentCareProfile | undefined
): PairwiseCompatibility {
  const conflicts: CompatibilityConflict[] = [];
  const notes: string[] = [];

  const fabricA = normalizeFabric(careA?.fabric || garmentA.fabric || "Cotton").normalized;
  const fabricB = normalizeFabric(careB?.fabric || garmentB.fabric || "Cotton").normalized;

  const methodA = (careA?.washingMethod || "Machine wash").toLowerCase();
  const methodB = (careB?.washingMethod || "Machine wash").toLowerCase();

  const colorA = classifyGarmentColor(garmentA.primaryColor);
  const colorB = classifyGarmentColor(garmentB.primaryColor);

  const tempA = parseNumericTemperature(careA?.waterTemperature);
  const tempB = parseNumericTemperature(careB?.waterTemperature);

  // 1. Dry Clean Only Check (CRITICAL)
  const isDryCleanA = methodA.includes("dry clean") || /leather|suede/i.test(fabricA);
  const isDryCleanB = methodB.includes("dry clean") || /leather|suede/i.test(fabricB);

  if (isDryCleanA !== isDryCleanB) {
    conflicts.push({
      type: "washing_method",
      severity: "critical",
      garmentAId: garmentA.id,
      garmentAName: garmentA.name,
      garmentBId: garmentB.id,
      garmentBName: garmentB.name,
      reason: isDryCleanA
        ? `"${garmentA.name}" is Dry Clean Only and will be ruined by water washing.`
        : `"${garmentB.name}" is Dry Clean Only and cannot be washed in water.`,
      suggestion: "Separate dry-clean-only garments from standard laundry loads.",
    });
  }

  // 2. Hand Wash vs Machine Wash (CRITICAL)
  const isHandWashA = methodA.includes("hand wash") || /silk|cashmere|velvet/i.test(fabricA);
  const isHandWashB = methodB.includes("hand wash") || /silk|cashmere|velvet/i.test(fabricB);

  if (isHandWashA && !isHandWashB && !methodB.includes("delicate") && !methodB.includes("hand")) {
    conflicts.push({
      type: "washing_method",
      severity: "critical",
      garmentAId: garmentA.id,
      garmentAName: garmentA.name,
      garmentBId: garmentB.id,
      garmentBName: garmentB.name,
      reason: `"${garmentA.name}" requires hand washing or delicate care, whereas "${garmentB.name}" is a standard machine garment.`,
      suggestion: "Wash delicates and hand-wash items in a separate gentle/delicate cycle or hand-wash tub.",
    });
  } else if (!isHandWashA && isHandWashB && !methodA.includes("delicate") && !methodA.includes("hand")) {
    conflicts.push({
      type: "washing_method",
      severity: "critical",
      garmentAId: garmentA.id,
      garmentAName: garmentA.name,
      garmentBId: garmentB.id,
      garmentBName: garmentB.name,
      reason: `"${garmentB.name}" requires hand washing or delicate care, incompatible with standard cycle for "${garmentA.name}".`,
      suggestion: "Separate hand-wash garments into a delicate load.",
    });
  }

  // 3. Color & Dye Bleed Compatibility
  if (colorA === "white" && (colorB === "dark" || colorB === "bright")) {
    conflicts.push({
      type: "color_bleed",
      severity: "critical",
      garmentAId: garmentA.id,
      garmentAName: garmentA.name,
      garmentBId: garmentB.id,
      garmentBName: garmentB.name,
      reason: `White garment "${garmentA.name}" will absorb dye from dark/bright "${garmentB.name}" causing irreversible greying or discoloration.`,
      suggestion: "Wash pure whites in an exclusive all-white load.",
    });
  } else if (colorB === "white" && (colorA === "dark" || colorA === "bright")) {
    conflicts.push({
      type: "color_bleed",
      severity: "critical",
      garmentAId: garmentA.id,
      garmentAName: garmentA.name,
      garmentBId: garmentB.id,
      garmentBName: garmentB.name,
      reason: `White garment "${garmentB.name}" will absorb dye from "${garmentA.name}".`,
      suggestion: "Wash whites separately from dark and bright garments.",
    });
  } else if (colorA === "light" && colorB === "dark" && (tempA > 30 || tempB > 30)) {
    conflicts.push({
      type: "color_bleed",
      severity: "warning",
      garmentAId: garmentA.id,
      garmentAName: garmentA.name,
      garmentBId: garmentB.id,
      garmentBName: garmentB.name,
      reason: `Light garment "${garmentA.name}" washed with dark "${garmentB.name}" above 30°C risks gradual color transfer.`,
      suggestion: "If washing light and dark colors together, use strictly Cold water (20°C - 30°C) with a color catcher sheet.",
    });
  }

  // 4. Fabric Physical & Mechanical Compatibility (Heavy Denim vs Fine Delicates)
  const isHeavyDenimOrHardwareA = /denim|canvas/i.test(fabricA) || /jean|jeans|jacket|zipper|coat/i.test(garmentA.category + " " + garmentA.clothingType);
  const isHeavyDenimOrHardwareB = /denim|canvas/i.test(fabricB) || /jean|jeans|jacket|zipper|coat/i.test(garmentB.category + " " + garmentB.clothingType);
  const isDelicateA = /silk|chiffon|lace|viscose|rayon|satin/i.test(fabricA);
  const isDelicateB = /silk|chiffon|lace|viscose|rayon|satin/i.test(fabricB);

  if ((isHeavyDenimOrHardwareA && isDelicateB) || (isHeavyDenimOrHardwareB && isDelicateA)) {
    conflicts.push({
      type: "fabric_abrasion",
      severity: "critical",
      garmentAId: garmentA.id,
      garmentAName: garmentA.name,
      garmentBId: garmentB.id,
      garmentBName: garmentB.name,
      reason: `Heavy abrasion and hardware from "${isHeavyDenimOrHardwareA ? garmentA.name : garmentB.name}" will snag, tear, or cause pilling on delicate "${isDelicateA ? garmentA.name : garmentB.name}".`,
      suggestion: "Never wash heavy denim or items with exposed metal zippers with delicate or lightweight fabrics.",
    });
  }

  // 5. Temperature Compatibility
  const commonTemp = Math.min(tempA, tempB);
  if (Math.abs(tempA - tempB) >= 20) {
    if (tempA >= 60 && tempB <= 30) {
      notes.push(`Garment "${garmentA.name}" is sanitized best at 60°C, but must be reduced to 30°C to accommodate "${garmentB.name}".`);
    }
  }

  // 6. Mesh Bag Requirement
  let requiresMeshBag = false;
  if (/lace|mesh|chiffon|straps|embellished|sequin/i.test(garmentA.name + " " + fabricA) ||
      /lace|mesh|chiffon|straps|embellished|sequin/i.test(garmentB.name + " " + fabricB)) {
    requiresMeshBag = true;
    notes.push("Place delicate or strap garments in a zippered mesh laundry bag to prevent tangling.");
  }

  // 7. Uncertainty Flag
  if (!careA?.careLabelVerified && !careB?.careLabelVerified && fabricA === "Unknown Fabric") {
    conflicts.push({
      type: "uncertainty",
      severity: "warning",
      garmentAId: garmentA.id,
      garmentAName: garmentA.name,
      garmentBId: garmentB.id,
      garmentBName: garmentB.name,
      reason: `Care label unverified and fabric uncertain for "${garmentA.name}".`,
      suggestion: "Verify care label symbols before combining with valuable garments.",
    });
  }

  const criticalConflicts = conflicts.filter(c => c.severity === "critical");
  const isCompatible = criticalConflicts.length === 0;

  // Calculate compatibility score
  let score = 100;
  if (criticalConflicts.length > 0) score = Math.max(0, 40 - criticalConflicts.length * 20);
  else score = Math.max(60, 100 - conflicts.length * 15);

  return {
    isCompatible,
    score,
    conflicts,
    safeTemperature: `${commonTemp}°C`,
    safeCycle: isHandWashA || isHandWashB ? "Delicates / Wool" : "Cottons / Daily",
    requiresMeshBag,
    notes,
  };
}

// -------------------------------------------------------------
// MODULE 04 & 05: SMART LAUNDRY PLAN GENERATOR
// -------------------------------------------------------------
export interface PlannedLaundryLoad {
  id: string;
  title: string;
  loadType: "dark_cotton" | "light_colors" | "whites" | "delicates" | "hand_wash" | "denim_heavy" | "dry_clean_only" | "custom";
  garments: WardrobeItem[];
  itemCount: number;
  washingMethod: string;
  temperature: string;
  recommendedCycle: string;
  spinSpeed: string;
  detergentRecommendation: string;
  fabricSoftener: string;
  bleaching: string;
  dryingMethod: string;
  specialPrecautions: string[];
  explanation: string;
  requiresMeshBag: boolean;
  energyRating: "Eco (Low Energy)" | "Standard" | "Intensive";
}

export function generateSmartLaundryPlan(
  garmentsNeedingWash: WardrobeItem[],
  careProfiles: Map<string, GarmentCareProfile>
): {
  loads: PlannedLaundryLoad[];
  totalGarmentsProcessed: number;
  dryCleanItemsCount: number;
  explanationSummary: string;
} {
  if (garmentsNeedingWash.length === 0) {
    return {
      loads: [],
      totalGarmentsProcessed: 0,
      dryCleanItemsCount: 0,
      explanationSummary: "No garments are currently marked as needing washing in your wardrobe.",
    };
  }

  // Partitions
  const dryCleanGarments: WardrobeItem[] = [];
  const handWashDelicates: WardrobeItem[] = [];
  const heavyDenimItems: WardrobeItem[] = [];
  const whiteGarments: WardrobeItem[] = [];
  const lightGarments: WardrobeItem[] = [];
  const darkAndColoredGarments: WardrobeItem[] = [];

  for (const garment of garmentsNeedingWash) {
    const care = careProfiles.get(garment.id);
    const fabric = normalizeFabric(care?.fabric || garment.fabric || "Cotton").normalized;
    const method = (care?.washingMethod || "Machine wash").toLowerCase();
    const color = classifyGarmentColor(garment.primaryColor);

    // 1. Dry Clean Only
    if (method.includes("dry clean") || /leather|suede/i.test(fabric)) {
      dryCleanGarments.push(garment);
      continue;
    }

    // 2. Delicates & Hand Wash
    if (
      method.includes("hand wash") ||
      method.includes("delicate") ||
      /silk|wool|cashmere|velvet|chiffon|lace|satin/i.test(fabric)
    ) {
      handWashDelicates.push(garment);
      continue;
    }

    // 3. Heavy Denim
    if (/denim/i.test(fabric) || (/jean|jeans/i.test(garment.clothingType) && !/shirt/i.test(garment.clothingType))) {
      heavyDenimItems.push(garment);
      continue;
    }

    // 4. Pure Whites
    if (color === "white") {
      whiteGarments.push(garment);
      continue;
    }

    // 5. Light / Pastels
    if (color === "light") {
      lightGarments.push(garment);
      continue;
    }

    // 6. Darks & Brights
    darkAndColoredGarments.push(garment);
  }

  const loads: PlannedLaundryLoad[] = [];
  let loadCounter = 1;

  // LOAD 1: DRY CLEAN ADVISORY
  if (dryCleanGarments.length > 0) {
    loads.push({
      id: `plan-load-${loadCounter++}`,
      title: "Special Care: Professional Dry Clean Only",
      loadType: "dry_clean_only",
      garments: dryCleanGarments,
      itemCount: dryCleanGarments.length,
      washingMethod: "Professional dry clean only",
      temperature: "No water wash",
      recommendedCycle: "Do not machine wash",
      spinSpeed: "None",
      detergentRecommendation: "Professional hydrocarbon / perchlorethylene solvent",
      fabricSoftener: "Prohibited",
      bleaching: "Strictly prohibited",
      dryingMethod: "Professional dry cleaner press",
      specialPrecautions: [
        "Do NOT immerse in water or spot-clean aggressively",
        "Deliver to professional dry cleaner with itemized care instructions",
      ],
      explanation: `Separated ${dryCleanGarments.length} garment${dryCleanGarments.length > 1 ? "s" : ""} (${dryCleanGarments.map(g => g.name).join(", ")}) because their confirmed care labels or materials (e.g. leather, silk, structured wool) cannot tolerate water agitation without shrinkage or fiber warping.`,
      requiresMeshBag: false,
      energyRating: "Eco (Low Energy)",
    });
  }

  // LOAD 2: DELICATES & HAND WASH
  if (handWashDelicates.length > 0) {
    const hasSilkOrWool = handWashDelicates.some(g => {
      const c = careProfiles.get(g.id);
      return /silk|wool|cashmere/i.test(normalizeFabric(c?.fabric || g.fabric || "").normalized);
    });

    loads.push({
      id: `plan-load-${loadCounter++}`,
      title: "Delicates & Woollens Care (30°C Gentle / Hand Wash)",
      loadType: "delicates",
      garments: handWashDelicates,
      itemCount: handWashDelicates.length,
      washingMethod: "Machine wash gentle or hand wash",
      temperature: "Cold / 30°C",
      recommendedCycle: "Delicates / Woollens cycle (Low agitation)",
      spinSpeed: "400 - 600 RPM (Low spin)",
      detergentRecommendation: hasSilkOrWool
        ? "pH-neutral delicate wool/silk liquid detergent (enzyme-free)"
        : "Mild liquid delicate detergent",
      fabricSoftener: "Avoid fabric softener on fine knits to prevent residue accumulation",
      bleaching: "Strictly prohibited",
      dryingMethod: "Flat dry on clean towel or drying rack in shade",
      specialPrecautions: [
        "Place fine items in zippered mesh laundry bags",
        "Do not wring or twist when wet",
        "Wash in cold water to prevent protein fiber shrinkage",
      ],
      explanation: `Grouped ${handWashDelicates.length} delicate garment${handWashDelicates.length > 1 ? "s" : ""} to shield fine protein fibers and lightweight weaves from high mechanical agitation and hot water distortion.`,
      requiresMeshBag: true,
      energyRating: "Eco (Low Energy)",
    });
  }

  // LOAD 3: HEAVY DENIM & STURDY COTTONS
  if (heavyDenimItems.length > 0) {
    loads.push({
      id: `plan-load-${loadCounter++}`,
      title: "Denim & Heavy Cotton Load (30°C)",
      loadType: "denim_heavy",
      garments: heavyDenimItems,
      itemCount: heavyDenimItems.length,
      washingMethod: "Machine wash normal",
      temperature: "30°C",
      recommendedCycle: "Jeans / Cottons Cycle",
      spinSpeed: "800 - 1000 RPM",
      detergentRecommendation: "Color-protecting liquid detergent",
      fabricSoftener: "Optional (Use sparingly to preserve elastane recovery)",
      bleaching: "Prohibited",
      dryingMethod: "Line dry inside-out away from direct hot sunlight",
      specialPrecautions: [
        "Zip up all zippers and fasten buttons before loading",
        "Turn inside out to minimize surface abrasion and indigo fading",
        "Keep separate from fine cottons and light garments to avoid lint and color rubbing",
      ],
      explanation: `Grouped ${heavyDenimItems.length} heavy denim item${heavyDenimItems.length > 1 ? "s" : ""}. Heavy denim fabric and metal rivets generate substantial abrasive friction that would damage lightweight garments.`,
      requiresMeshBag: false,
      energyRating: "Eco (Low Energy)",
    });
  }

  // LOAD 4: PURE WHITES
  if (whiteGarments.length > 0) {
    loads.push({
      id: `plan-load-${loadCounter++}`,
      title: "Pure Whites & Light Cottons (40°C)",
      loadType: "whites",
      garments: whiteGarments,
      itemCount: whiteGarments.length,
      washingMethod: "Machine wash normal",
      temperature: "40°C (or 60°C for 100% white cottons)",
      recommendedCycle: "Whites / Cottons cycle",
      spinSpeed: "1000 - 1200 RPM",
      detergentRecommendation: "Detergent powder or liquid with oxygen-based brightening agents",
      fabricSoftener: "Safe to use",
      bleaching: "Non-chlorine oxygen bleach permitted if care label allows",
      dryingMethod: "Line dry in gentle sunlight (natural whitening)",
      specialPrecautions: [
        "Keep strictly isolated from any colored items",
        "Wash at 40°C to activate oxygen bleaching agents without fabric stress",
      ],
      explanation: `Separated ${whiteGarments.length} white garment${whiteGarments.length > 1 ? "s" : ""} to maintain crisp brilliance and eliminate any risk of dye contamination from colored garments.`,
      requiresMeshBag: false,
      energyRating: "Standard",
    });
  }

  // LOAD 5: LIGHT / PASTEL COLORED GARMENTS
  if (lightGarments.length > 0) {
    // If only 1-2 light items and dark garments are also present, check if safe to combine with darks under cold wash
    loads.push({
      id: `plan-load-${loadCounter++}`,
      title: "Light & Pastel Everyday Load (30°C)",
      loadType: "light_colors",
      garments: lightGarments,
      itemCount: lightGarments.length,
      washingMethod: "Machine wash normal",
      temperature: "30°C",
      recommendedCycle: "Synthetics / Daily Wash",
      spinSpeed: "800 - 1000 RPM",
      detergentRecommendation: "Mild color-safe liquid detergent",
      fabricSoftener: "Safe to use",
      bleaching: "Do not bleach",
      dryingMethod: "Line dry or low-heat tumble dry",
      specialPrecautions: [
        "Wash with like pastel colors",
        "Use cold to 30°C water to prevent color transfer",
      ],
      explanation: `Grouped ${lightGarments.length} light/pastel piece${lightGarments.length > 1 ? "s" : ""} to preserve soft hues from heavy dark dye absorption.`,
      requiresMeshBag: false,
      energyRating: "Eco (Low Energy)",
    });
  }

  // LOAD 6: DARKS & VIBRANT COLORS
  if (darkAndColoredGarments.length > 0) {
    loads.push({
      id: `plan-load-${loadCounter++}`,
      title: "Dark & Vibrant Everyday Colors (30°C)",
      loadType: "dark_cotton",
      garments: darkAndColoredGarments,
      itemCount: darkAndColoredGarments.length,
      washingMethod: "Machine wash normal",
      temperature: "Cold / 30°C",
      recommendedCycle: "Colors / Daily Wash",
      spinSpeed: "800 - 1000 RPM",
      detergentRecommendation: "Color-lock liquid detergent without optical brighteners",
      fabricSoftener: "Safe to use (avoid on moisture-wicking sportswear)",
      bleaching: "Strictly prohibited",
      dryingMethod: "Line dry in shade (prevent UV solar bleaching)",
      specialPrecautions: [
        "Turn dark graphic t-shirts inside out",
        "Wash at 30°C to prevent thermal dye bleeding and retain depth of dark shades",
      ],
      explanation: `Grouped ${darkAndColoredGarments.length} dark & colored garment${darkAndColoredGarments.length > 1 ? "s" : ""} for safe washing at 30°C, preserving rich pigments and locking in dye vibrancy.`,
      requiresMeshBag: false,
      energyRating: "Eco (Low Energy)",
    });
  }

  return {
    loads,
    totalGarmentsProcessed: garmentsNeedingWash.length,
    dryCleanItemsCount: dryCleanGarments.length,
    explanationSummary: `Generated ${loads.length} optimized laundry load${loads.length > 1 ? "s" : ""} balancing fiber safety, dye-transfer prevention, and energy efficiency.`,
  };
}

// -------------------------------------------------------------
// MODULE 06: MANUAL LAUNDRY LOAD BUILDER & CONFLICT DETECTOR
// -------------------------------------------------------------
export function validateManualLoadSelection(
  selectedGarments: WardrobeItem[],
  careProfiles: Map<string, GarmentCareProfile>
): {
  isValid: boolean;
  overallScore: number;
  conflicts: CompatibilityConflict[];
  recommendedSettings: {
    washingMethod: string;
    temperature: string;
    cycle: string;
    spinSpeed: string;
    detergent: string;
    fabricSoftener: string;
    precautions: string[];
  };
} {
  if (selectedGarments.length === 0) {
    return {
      isValid: true,
      overallScore: 100,
      conflicts: [],
      recommendedSettings: {
        washingMethod: "Machine wash",
        temperature: "30°C",
        cycle: "Normal",
        spinSpeed: "800 RPM",
        detergent: "Standard liquid detergent",
        fabricSoftener: "Safe to use",
        precautions: [],
      },
    };
  }

  const allConflicts: CompatibilityConflict[] = [];
  const minTemp = Math.min(
    ...selectedGarments.map(g => parseNumericTemperature(careProfiles.get(g.id)?.waterTemperature))
  );

  let hasDelicate = false;
  let hasDryClean = false;
  let hasDenim = false;
  let hasWhite = false;
  let hasDark = false;

  for (let i = 0; i < selectedGarments.length; i++) {
    const itemA = selectedGarments[i];
    const careA = careProfiles.get(itemA.id);
    const fabricA = normalizeFabric(careA?.fabric || itemA.fabric || "").normalized;
    const methodA = (careA?.washingMethod || "").toLowerCase();
    const colorA = classifyGarmentColor(itemA.primaryColor);

    if (methodA.includes("dry clean") || /leather|suede/i.test(fabricA)) hasDryClean = true;
    if (methodA.includes("hand") || methodA.includes("delicate") || /silk|wool|cashmere/i.test(fabricA)) hasDelicate = true;
    if (/denim/i.test(fabricA)) hasDenim = true;
    if (colorA === "white") hasWhite = true;
    if (colorA === "dark" || colorA === "bright") hasDark = true;

    for (let j = i + 1; j < selectedGarments.length; j++) {
      const itemB = selectedGarments[j];
      const careB = careProfiles.get(itemB.id);
      const pairResult = evaluatePairwiseCompatibility(itemA, careA, itemB, careB);
      if (pairResult.conflicts.length > 0) {
        allConflicts.push(...pairResult.conflicts);
      }
    }
  }

  const criticalConflicts = allConflicts.filter(c => c.severity === "critical");
  const isValid = criticalConflicts.length === 0;

  let overallScore = 100;
  if (criticalConflicts.length > 0) overallScore = Math.max(20, 50 - criticalConflicts.length * 15);
  else if (allConflicts.length > 0) overallScore = Math.max(65, 95 - allConflicts.length * 10);

  const precautions: string[] = [];
  if (hasDelicate && hasDenim) {
    precautions.push("CRITICAL WARNING: Heavy denim will cause friction and damage to delicates. Consider removing delicate items.");
  }
  if (hasWhite && hasDark) {
    precautions.push("WARNING: White garments mixed with dark colors risk color greying. Use a color-catcher sheet or separate.");
  }
  if (hasDelicate) {
    precautions.push("Use low spin speed (400-600 RPM) and enclose delicates in mesh bags.");
  }

  return {
    isValid,
    overallScore,
    conflicts: allConflicts,
    recommendedSettings: {
      washingMethod: hasDryClean ? "Professional Dry Clean Only" : hasDelicate ? "Delicate / Hand wash" : "Machine wash",
      temperature: `${minTemp}°C`,
      cycle: hasDelicate ? "Delicates / Gentle" : "Daily Cottons",
      spinSpeed: hasDelicate ? "400 - 600 RPM" : "800 - 1000 RPM",
      detergent: hasDelicate ? "Mild pH-neutral liquid detergent" : "Color-safe liquid detergent",
      fabricSoftener: hasDelicate ? "Not recommended for fine wool or silk" : "Safe to use",
      precautions,
    },
  };
}

// -------------------------------------------------------------
// MODULE 12: LAUNDRY OPTIMIZATION & ECO SAVINGS
// -------------------------------------------------------------
export interface LaundryOptimizationAdvice {
  isOptimized: boolean;
  warnings: string[];
  recommendations: string[];
  estimatedEcoSavings: {
    energyPercentage: number;
    description: string;
  };
}

export function evaluateLoadOptimization(load: PlannedLaundryLoad): LaundryOptimizationAdvice {
  const warnings: string[] = [];
  const recommendations: string[] = [];
  let energySavings = 0;

  if (load.itemCount <= 2 && load.loadType !== "delicates" && load.loadType !== "dry_clean_only") {
    warnings.push(`Small load: Only ${load.itemCount} garment${load.itemCount > 1 ? "s" : ""} selected.`);
    recommendations.push("Consider waiting for 1-2 more compatible garments before running a full cycle, or select 'Quick Wash / Half Load' mode on your machine.");
  }

  const tempNum = parseNumericTemperature(load.temperature);
  if (tempNum <= 30) {
    energySavings = 35; // Washing at 30°C vs 40°C saves up to 35-40% electricity
    recommendations.push("Eco Advantage: 30°C wash cycle saves up to ~35% electricity compared to 40°C while modern enzyme detergents deliver equal cleaning efficacy.");
  } else if (tempNum >= 60) {
    recommendations.push("High heat (60°C) consumes substantial energy; reserve strictly for sanitizing hospital/kitchen linens or heavily soiled cottons.");
  }

  return {
    isOptimized: warnings.length === 0,
    warnings,
    recommendations,
    estimatedEcoSavings: {
      energyPercentage: energySavings,
      description: energySavings > 0 ? `~${energySavings}% energy saved with Cold/30°C cycle` : "Standard energy consumption",
    },
  };
}

// -------------------------------------------------------------
// MODULE 13: AI LAUNDRY ASSISTANT DISPATCHER
// -------------------------------------------------------------
export async function consultAiLaundryAssistant(
  prompt: string,
  wardrobe: WardrobeItem[],
  careProfiles: Map<string, GarmentCareProfile>,
  activeLoads: LaundryLoad[]
): Promise<{
  replyMessage: string;
  relatedGarments: WardrobeItem[];
  suggestedAction?: "generate_plan" | "view_delicates" | "view_active_loads" | "create_manual_load";
}> {
  const p = prompt.toLowerCase();
  const garmentsNeedingWash = wardrobe.filter(w => isGarmentInLaundry(w.laundryStatus) || (w.condition || "").toLowerCase().includes("wash"));

  // Check for common deterministic queries
  if (p.includes("which clothes should i wash") || p.includes("what need washing") || p.includes("ready to wash")) {
    if (garmentsNeedingWash.length === 0) {
      return {
        replyMessage: "All garments in your wardrobe are currently recorded as clean. If you've recently worn any items, you can update their status to 'Needs Washing' in the Wardrobe or Laundry view.",
        relatedGarments: [],
        suggestedAction: "create_manual_load",
      };
    }
    return {
      replyMessage: `You have ${garmentsNeedingWash.length} garment${garmentsNeedingWash.length > 1 ? "s" : ""} waiting for laundry: ${garmentsNeedingWash.slice(0, 4).map(g => g.name).join(", ")}${garmentsNeedingWash.length > 4 ? ` and ${garmentsNeedingWash.length - 4} more` : ""}. I recommend running 'Generate Smart Laundry Plan' to automatically sort them into safe loads.`,
      relatedGarments: garmentsNeedingWash,
      suggestedAction: "generate_plan",
    };
  }

  if (p.includes("cotton") && p.includes("denim")) {
    return {
      replyMessage: "You can wash sturdy dark cottons with denim at 30°C, provided the cottons are also dark. However, avoid washing fine or lightweight cotton shirts with heavy denim jeans because denim's coarse texture, metal zippers, and heavy weight cause surface abrasion, pilling, and premature wear on lighter weaves. Always zip up denim before washing.",
      relatedGarments: wardrobe.filter(w => /denim|jean|cotton/i.test(w.fabric || "")),
    };
  }

  if (p.includes("delicate") || p.includes("hand wash") || p.includes("silk") || p.includes("wool")) {
    const delicateItems = wardrobe.filter(w => {
      const c = careProfiles.get(w.id);
      const fabric = normalizeFabric(c?.fabric || w.fabric || "").normalized;
      const method = (c?.washingMethod || "").toLowerCase();
      return /silk|wool|cashmere|velvet/i.test(fabric) || method.includes("hand") || method.includes("delicate");
    });

    return {
      replyMessage: `Found ${delicateItems.length} garment${delicateItems.length > 1 ? "s" : ""} in your wardrobe requiring special gentle or hand wash handling (${delicateItems.map(g => g.name).join(", ")}). Always use a cold 30°C wool/delicate cycle or hand wash with pH-neutral detergent and dry flat.`,
      relatedGarments: delicateItems,
      suggestedAction: "view_delicates",
    };
  }

  // LLM Fallback with grounded wardrobe context
  if (ENV.forgeApiKey || process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY) {
    try {
      const wardrobeSummary = wardrobe.slice(0, 15).map(w => {
        const c = careProfiles.get(w.id);
        return `- ${w.name} (${w.primaryColor} ${w.fabric || "Cotton"}, Status: ${w.laundryStatus || "Clean"}, Wash: ${c?.washingMethod || "Machine"}, Temp: ${c?.waterTemperature || "30°C"})`;
      }).join("\n");

      const systemPrompt = `You are the THREADSENSE AI Smart Laundry Assistant.
Answer the user's laundry question accurately using the actual wardrobe items and textile care rules:
- Strictly observe fabric physics: Cold (30°C) for wool/silk/elastane, never mix whites with darks, never wash heavy denim with delicate lace/chiffon.
- Ground your answers in the user's real wardrobe items where applicable.
- Keep answers practical, actionable, and under 3-4 paragraphs.

User's Real Wardrobe Sample:
${wardrobeSummary}
`;

      const aiResponse = await invokeLLM({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: prompt },
        ],
      });

      const replyContent = aiResponse.choices[0]?.message?.content;
      const reply = typeof replyContent === "string" ? replyContent : undefined;
      if (reply) {
        return {
          replyMessage: reply,
          relatedGarments: garmentsNeedingWash.slice(0, 3),
        };
      }
    } catch (err) {
      console.warn("[Laundry Assistant] LLM query failed, falling back to rule response:", err);
    }
  }

  return {
    replyMessage: "To keep your clothes looking new, remember to wash at 30°C for colors and synthetics, separate pure whites into their own load, and wash heavy denim separately from lightweight tops. Use the Smart Laundry Plan to automatically sort your current dirty clothes.",
    relatedGarments: garmentsNeedingWash.slice(0, 3),
    suggestedAction: "generate_plan",
  };
}
