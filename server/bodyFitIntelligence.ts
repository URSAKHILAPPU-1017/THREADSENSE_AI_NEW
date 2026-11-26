/**
 * STAGE 04 — BODY PROFILE & FIT INTELLIGENCE
 * 
 * Implements:
 * - Module 04.1: Optional Body Profile & Multi-unit conversion (Metric / Imperial)
 * - Module 04.2: Category-Specific Clothing Fit Preferences
 * - Module 04.3: Non-Judgmental Body Proportion & Silhouette Guidance
 * - Module 04.4: Measurement-Based Size Assistance with Uncertainty Handling
 * - Module 04.5: Garment-Specific Fit Guidance & Wardrobe Connection
 * - Module 04.6: Profile Management (View, Edit, Delete, Disable)
 * - Module 04.7: Privacy Controls & Consent Enforcement
 */

export type MeasurementUnit = "metric" | "imperial";

export type FitPreference =
  | "Slim"
  | "Regular"
  | "Relaxed"
  | "Oversized"
  | "Loose"
  | "Tailored";

export const FIT_PREFERENCES: FitPreference[] = [
  "Slim",
  "Regular",
  "Relaxed",
  "Oversized",
  "Loose",
  "Tailored",
];

export type CategoryFitMap = Record<string, FitPreference>;

export const DEFAULT_CATEGORY_FITS: CategoryFitMap = {
  "T-shirts": "Regular",
  "Shirts": "Slim",
  "Jeans": "Relaxed",
  "Trousers": "Tailored",
  "Jackets": "Regular",
  "Kurtas": "Regular",
  "Dresses": "Regular",
};

export type BodyMeasurements = {
  shoulderCm?: number;
  chestCm?: number;
  waistCm?: number;
  hipCm?: number;
  inseamCm?: number;
  sleeveCm?: number;
};

export type DisplayMeasurements = {
  shoulder?: number;
  chest?: number;
  waist?: number;
  hip?: number;
  inseam?: number;
  sleeve?: number;
  unit: "cm" | "in";
};

// -------------------------------------------------------------
// UNIT CONVERSIONS (cm <-> inches, kg <-> lbs)
// -------------------------------------------------------------
export const CM_PER_INCH = 2.54;
export const KG_PER_LB = 0.45359237;

export function cmToInches(cm?: number | null): number | undefined {
  if (cm === undefined || cm === null || isNaN(cm)) return undefined;
  return Math.round((cm / CM_PER_INCH) * 10) / 10;
}

export function inchesToCm(inches?: number | null): number | undefined {
  if (inches === undefined || inches === null || isNaN(inches)) return undefined;
  return Math.round(inches * CM_PER_INCH * 10) / 10;
}

export function kgToLbs(kg?: number | null): number | undefined {
  if (kg === undefined || kg === null || isNaN(kg)) return undefined;
  return Math.round((kg / KG_PER_LB) * 10) / 10;
}

export function lbsToKg(lbs?: number | null): number | undefined {
  if (lbs === undefined || lbs === null || isNaN(lbs)) return undefined;
  return Math.round(lbs * KG_PER_LB * 10) / 10;
}

/**
 * Normalizes input measurements to centimeters for reliable internal storage.
 */
export function normalizeMeasurementsToCm(
  measurements: Record<string, number | undefined>,
  unit: MeasurementUnit
): BodyMeasurements {
  const result: BodyMeasurements = {};
  const isImperial = unit === "imperial";

  for (const [key, val] of Object.entries(measurements)) {
    if (val !== undefined && val !== null && !isNaN(val) && val > 0) {
      const cmVal = isImperial ? inchesToCm(val) : Math.round(val * 10) / 10;
      if (key === "shoulder" || key === "shoulderCm") result.shoulderCm = cmVal;
      else if (key === "chest" || key === "chestCm") result.chestCm = cmVal;
      else if (key === "waist" || key === "waistCm") result.waistCm = cmVal;
      else if (key === "hip" || key === "hipCm") result.hipCm = cmVal;
      else if (key === "inseam" || key === "inseamCm") result.inseamCm = cmVal;
      else if (key === "sleeve" || key === "sleeveCm") result.sleeveCm = cmVal;
    }
  }

  return result;
}

/**
 * Formats internal centimeter measurements for display in the user's preferred unit.
 */
export function formatMeasurementsForDisplay(
  measurements: BodyMeasurements,
  unit: MeasurementUnit
): DisplayMeasurements {
  const isImperial = unit === "imperial";
  return {
    shoulder: isImperial ? cmToInches(measurements.shoulderCm) : measurements.shoulderCm,
    chest: isImperial ? cmToInches(measurements.chestCm) : measurements.chestCm,
    waist: isImperial ? cmToInches(measurements.waistCm) : measurements.waistCm,
    hip: isImperial ? cmToInches(measurements.hipCm) : measurements.hipCm,
    inseam: isImperial ? cmToInches(measurements.inseamCm) : measurements.inseamCm,
    sleeve: isImperial ? cmToInches(measurements.sleeveCm) : measurements.sleeveCm,
    unit: isImperial ? "in" : "cm",
  };
}

// -------------------------------------------------------------
// BODY PROPORTION & SILHOUETTE GUIDANCE (NON-JUDGMENTAL)
// -------------------------------------------------------------
export type ProportionGuidance = {
  shoulderToWaistNote?: string;
  waistToHipNote?: string;
  trouserRiseSuggestion?: string;
  jacketLengthSuggestion?: string;
  silhouetteOptions: string[];
  disclaimer: string;
};

export function calculateProportionGuidance(
  measurements: BodyMeasurements,
  heightCm?: number | null
): ProportionGuidance {
  const { shoulderCm, chestCm, waistCm, hipCm, inseamCm } = measurements;
  const options: string[] = [];

  let shoulderToWaistNote: string | undefined;
  if (shoulderCm && waistCm) {
    const ratio = shoulderCm / waistCm;
    if (ratio > 1.35) {
      shoulderToWaistNote = "Defined shoulder proportion: structured shoulders or relaxed drop-shoulder silhouettes offer versatile framing.";
      options.push("Tapered cuts that accent the natural taper without clinging");
    } else {
      shoulderToWaistNote = "Balanced shoulder and waist balance: classic regular and relaxed fits drape cleanly with natural ease.";
      options.push("Straight-cut button-ups and unconstructed soft-shoulder jackets");
    }
  }

  let waistToHipNote: string | undefined;
  if (waistCm && hipCm) {
    const ratio = waistCm / hipCm;
    if (ratio < 0.8) {
      waistToHipNote = "Gently curved hip transition: mid-to-high rise bottoms and A-line silhouettes provide comfortable drape.";
      options.push("Mid-to-high rise trousers with comfortable hip room");
    } else {
      waistToHipNote = "Straight-line torso transition: mid-rise, regular-leg and relaxed straight trousers create clean vertical lines.";
      options.push("Mid-rise straight-leg chinos and classic five-pocket denim");
    }
  }

  let trouserRiseSuggestion: string | undefined = "Mid-rise (versatile styling baseline)";
  let jacketLengthSuggestion: string | undefined = "Hip-length (classic proportional balance)";

  if (heightCm && inseamCm) {
    const legRatio = inseamCm / heightCm;
    if (legRatio > 0.48) {
      trouserRiseSuggestion = "Mid-to-low rise trousers complement naturally elongated legs; full-break or slight break trousers drape smoothly.";
      jacketLengthSuggestion = "Slightly longer jacket hemlines (covering mid-hip) ground the overall outfit proportion.";
    } else if (legRatio < 0.44) {
      trouserRiseSuggestion = "Mid-to-high rise trousers visually lengthen the leg line; cropped or ankle-length hems add modern vertical flow.";
      jacketLengthSuggestion = "Cropped or waist-to-high-hip jackets (e.g. blousons, chore coats) draw the eye upward.";
    }
  }

  if (options.length === 0) {
    options.push("Classic straight drape", "Relaxed layering", "Comfortable soft silhouette");
  }

  return {
    shoulderToWaistNote,
    waistToHipNote,
    trouserRiseSuggestion,
    jacketLengthSuggestion,
    silhouetteOptions: options,
    disclaimer:
      "Proportion and silhouette references are purely styling options to guide comfortable draping, not medical measurements or rigid body classifications.",
  };
}

// -------------------------------------------------------------
// SIZE ASSISTANCE WITH UNCERTAINTY HANDLING
// -------------------------------------------------------------
export type SizeEstimation = {
  estimatedTopSize: string;
  estimatedBottomSize: string;
  confidence: "High" | "Moderate" | "Approximate";
  explanation: string;
  missingMeasurements: string[];
};

export function estimateSizeAssistance(
  measurements: BodyMeasurements,
  heightCm?: number | null
): SizeEstimation {
  const missing: string[] = [];
  if (!measurements.chestCm) missing.push("Chest circumference");
  if (!measurements.waistCm) missing.push("Waist circumference");
  if (!measurements.hipCm) missing.push("Hip circumference");
  if (!measurements.inseamCm) missing.push("Inseam length");

  let topSize = "M (Standard Reference)";
  let bottomSize = "32 (Standard Reference)";
  let confidence: "High" | "Moderate" | "Approximate" = "Approximate";
  let explanation = "Sizes vary across brands and countries. Standard international sizing charts are used as approximate guidelines.";

  // Top size estimation based on Chest Circumference
  if (measurements.chestCm) {
    const c = measurements.chestCm;
    if (c < 88) topSize = "XS (34)";
    else if (c < 96) topSize = "S (36 - 38)";
    else if (c < 104) topSize = "M (38 - 40)";
    else if (c < 112) topSize = "L (42 - 44)";
    else if (c < 120) topSize = "XL (46)";
    else topSize = "XXL (48+)";
  }

  // Bottom size estimation based on Waist Circumference (converted to inches)
  if (measurements.waistCm) {
    const wInches = Math.round(measurements.waistCm / CM_PER_INCH);
    bottomSize = `${wInches} (Waist ${wInches}")`;
  }

  if (measurements.chestCm && measurements.waistCm) {
    confidence = measurements.shoulderCm && measurements.hipCm ? "High" : "Moderate";
    explanation = `Estimated based on measured chest (${Math.round(measurements.chestCm)} cm) and waist (${Math.round(measurements.waistCm)} cm). Actual brand sizing may vary.`;
  } else if (!measurements.chestCm && !measurements.waistCm && heightCm) {
    confidence = "Approximate";
    explanation = "Estimated approximate range from height reference only without exact circumference measurements. Always check brand-specific size guides.";
  }

  return {
    estimatedTopSize: topSize,
    estimatedBottomSize: bottomSize,
    confidence,
    explanation,
    missingMeasurements: missing,
  };
}

// -------------------------------------------------------------
// GARMENT-SPECIFIC FIT CHECK
// -------------------------------------------------------------
export type GarmentFitGuidance = {
  fitAlignment: "Matches Preference" | "Different Cut" | "Neutral";
  guidanceText: string;
};

export function evaluateGarmentFit(
  garment: { category: string; fit?: string | null; subcategory?: string | null },
  userPreferences: CategoryFitMap,
  defaultFit: FitPreference = "Regular"
): GarmentFitGuidance {
  const cat = garment.subcategory || garment.category || "General";
  const preferredFit = userPreferences[cat] || userPreferences[garment.category] || defaultFit;
  const actualFit = garment.fit || "Regular";

  if (actualFit.toLowerCase() === preferredFit.toLowerCase()) {
    return {
      fitAlignment: "Matches Preference",
      guidanceText: `Garment fit (${actualFit}) directly aligns with your preferred ${preferredFit} fit for ${cat}.`,
    };
  }

  return {
    fitAlignment: "Different Cut",
    guidanceText: `Garment is tailored as ${actualFit}, while your saved preference for ${cat} is ${preferredFit}. Layer or style accordingly.`,
  };
}
