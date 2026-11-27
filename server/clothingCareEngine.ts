/**
 * STAGE 08 — INTELLIGENT CLOTHING CARE & FABRIC-BASED WASHING RECOMMENDATIONS
 * 
 * Implements:
 * - Module 01: Intelligent Garment Care Profile & Fabric Normalization
 * - Module 02: Care Label Scanner & Symbol Interpreter
 * - Module 03: Smart Washing Recommendations
 * - Module 04: Smart Drying Assistant
 * - Module 05: Intelligent Ironing Assistant
 * - Module 06: AI Stain Removal Assistant
 * - Module 07: Garment Maintenance & Lifespan Management
 * - Module 09: Central AI Care Recommendation Engine with Rule-Based Fallback
 */

import { WardrobeItem, GarmentCareProfile, GarmentCareLabel } from "../drizzle/schema";
import { invokeLLM } from "./_core/llm";
import { ENV } from "./_core/env";

// -------------------------------------------------------------
// FABRICS & TEXTILE DATABASE
// -------------------------------------------------------------
export type FabricType =
  | "Cotton"
  | "Polyester"
  | "Silk"
  | "Wool"
  | "Linen"
  | "Denim"
  | "Rayon"
  | "Viscose"
  | "Nylon"
  | "Acrylic"
  | "Spandex"
  | "Elastane"
  | "Leather"
  | "Suede"
  | "Velvet"
  | "Chiffon"
  | "Georgette"
  | "Satin"
  | "Cashmere"
  | "Modal"
  | "Blended Fabric"
  | "Unknown Fabric";

export type FabricSource = "label_confirmed" | "user_confirmed" | "product_info" | "ai_estimated" | "unknown";

export interface FabricCareProfile {
  name: string;
  defaultWashingMethod: string;
  defaultTemperature: string;
  detergent: string;
  bleachAllowed: string;
  dryingMethod: string;
  dryingRationale: string;
  ironingAllowed: boolean;
  ironingTemperature: string;
  ironingInstructions: string;
  precautions: string[];
  storageType: "hang" | "fold";
  washFrequency: string;
  pillingRisk: "Low" | "Medium" | "High";
  shrinkageRisk: "Low" | "Medium" | "High";
  dryCleaning: string;
}

export const FABRIC_CARE_DATABASE: Record<string, FabricCareProfile> = {
  cotton: {
    name: "Cotton",
    defaultWashingMethod: "Machine wash",
    defaultTemperature: "30°C - 40°C",
    detergent: "Standard liquid or powder detergent. Avoid harsh chlorine bleach on colored cotton.",
    bleachAllowed: "Non-chlorine bleach only for colors; oxygen bleach safe for whites.",
    dryingMethod: "Line dry or tumble dry low",
    dryingRationale: "Cotton can shrink under high heat. Low heat tumble dry or natural line drying preserves garment shape.",
    ironingAllowed: true,
    ironingTemperature: "High heat (200°C)",
    ironingInstructions: "Iron on high heat while slightly damp, or use steam for crisp finish.",
    precautions: [
      "Wash dark cotton garments inside out to prevent color fading",
      "Separate whites from bright or dark colors",
      "Avoid over-drying to reduce static and stubborn wrinkles",
    ],
    storageType: "hang",
    washFrequency: "Every 1 - 2 wears for tops; 3 - 4 wears for trousers",
    pillingRisk: "Low",
    shrinkageRisk: "Medium",
    dryCleaning: "Not required unless structured tailoring",
  },
  linen: {
    name: "Linen",
    defaultWashingMethod: "Gentle machine wash or hand wash",
    defaultTemperature: "30°C",
    detergent: "Mild liquid detergent. Never use bleach or detergents with optical brighteners.",
    bleachAllowed: "Do not bleach",
    dryingMethod: "Air dry flat or hang in shade",
    dryingRationale: "Machine drying weakens flax fibers and creates deep stubborn creases.",
    ironingAllowed: true,
    ironingTemperature: "High heat (200°C)",
    ironingInstructions: "Iron while thoroughly damp with high steam on reverse side.",
    precautions: [
      "Do not wring or twist vigorously",
      "Use low spin cycle (max 600 RPM)",
      "Give a gentle shake before hanging to relax creases",
    ],
    storageType: "hang",
    washFrequency: "Every 2 - 3 wears",
    pillingRisk: "Low",
    shrinkageRisk: "Medium",
    dryCleaning: "Optional for structured linen suits",
  },
  wool: {
    name: "Wool",
    defaultWashingMethod: "Hand wash cold or Wool cycle",
    defaultTemperature: "Cold / 20°C - 30°C max",
    detergent: "Woolmark-approved pH-neutral wool detergent. Never use biological or enzyme detergents.",
    bleachAllowed: "Strictly prohibited (dissolves protein fibers)",
    dryingMethod: "Dry flat on clean towel in shade",
    dryingRationale: "Hanging stretches wet wool out of shape permanently. High heat causes irreversible felting and severe shrinkage.",
    ironingAllowed: true,
    ironingTemperature: "Low heat (110°C)",
    ironingInstructions: "Use low steam with a damp pressing cloth between iron and wool. Do not press soleplate directly onto fabric.",
    precautions: [
      "Never soak for longer than 10 minutes",
      "Squeeze water gently without twisting",
      "Store folded with natural cedar blocks to prevent moth damage",
    ],
    storageType: "fold",
    washFrequency: "Every 4 - 6 wears (air out between wears to naturally refresh)",
    pillingRisk: "High",
    shrinkageRisk: "High",
    dryCleaning: "Recommended for tailored wool coats and blazers",
  },
  cashmere: {
    name: "Cashmere",
    defaultWashingMethod: "Hand wash cold in basin",
    defaultTemperature: "Cold (sub 20°C)",
    detergent: "Specialized cashmere shampoo or baby shampoo.",
    bleachAllowed: "Strictly prohibited",
    dryingMethod: "Roll in towel to absorb moisture, dry flat in shade",
    dryingRationale: "Ultra-delicate luxury fiber; agitation and heat cause immediate felting.",
    ironingAllowed: true,
    ironingTemperature: "Low heat (110°C) with cloth",
    ironingInstructions: "Hold steam wand 2 inches away or use protective cloth on lowest setting.",
    precautions: [
      "Depill using a manual cashmere comb rather than electric shaper",
      "Store folded in breathable cotton storage bag",
    ],
    storageType: "fold",
    washFrequency: "Every 4 - 5 wears",
    pillingRisk: "High",
    shrinkageRisk: "High",
    dryCleaning: "Safe alternative if hesitant to hand wash",
  },
  silk: {
    name: "Silk",
    defaultWashingMethod: "Hand wash cold or Dry clean only",
    defaultTemperature: "Cold water",
    detergent: "Delicate silk wash or pH-neutral gentle liquid. No enzymes.",
    bleachAllowed: "Do not bleach",
    dryingMethod: "Drip dry on padded hanger in shade",
    dryingRationale: "Direct sunlight turns white silk yellow and degrades natural protein fibers. Machine drying destroys luster.",
    ironingAllowed: true,
    ironingTemperature: "Low heat (110°C)",
    ironingInstructions: "Iron on wrong (reverse) side while damp. Do not use water spray (causes permanent water rings).",
    precautions: [
      "Keep away from perfume, alcohol sprays, and deodorants",
      "Do not spot-treat with water alone as it leaves visible rings",
      "Use mesh bag if washing on certified delicate machine cycle",
    ],
    storageType: "hang",
    washFrequency: "Every 2 - 3 wears",
    pillingRisk: "Low",
    shrinkageRisk: "Medium",
    dryCleaning: "Recommended for complex cuts, linings, or vibrant dyes",
  },
  denim: {
    name: "Denim",
    defaultWashingMethod: "Machine wash cold",
    defaultTemperature: "Cold / 30°C",
    detergent: "Color-protecting mild liquid detergent without optical brighteners.",
    bleachAllowed: "Do not bleach",
    dryingMethod: "Air dry / Line dry in shade",
    dryingRationale: "Tumble dry heat degrades elastane in stretch denim and causes artificial fade lines.",
    ironingAllowed: true,
    ironingTemperature: "Medium - High heat (150°C - 180°C)",
    ironingInstructions: "Iron inside out to preserve surface texture and wash character.",
    precautions: [
      "Turn jeans inside out before washing",
      "Button fly and close zippers to prevent snagging",
      "Wash infrequently (spot clean minor spills with damp cloth)",
    ],
    storageType: "fold",
    washFrequency: "Every 5 - 10 wears",
    pillingRisk: "Low",
    shrinkageRisk: "Low",
    dryCleaning: "Not required",
  },
  polyester: {
    name: "Polyester",
    defaultWashingMethod: "Machine wash",
    defaultTemperature: "30°C - 40°C",
    detergent: "Standard liquid detergent. Fabric softener optional.",
    bleachAllowed: "Non-chlorine bleach if needed",
    dryingMethod: "Tumble dry low or line dry",
    dryingRationale: "Dries exceptionally fast. High dryer heat can melt synthetic polymers and set permanent wrinkles.",
    ironingAllowed: true,
    ironingTemperature: "Low heat (110°C)",
    ironingInstructions: "Low heat only. High heat will scorch or melt polyester fibers instantly.",
    precautions: [
      "Wash with similar light synthetic fabrics to prevent lint clinging",
      "Turn inside out to prevent static buildup and snagging",
    ],
    storageType: "hang",
    washFrequency: "Every 1 - 2 wears (synthetics absorb and hold body odor oils quickly)",
    pillingRisk: "Medium",
    shrinkageRisk: "Low",
    dryCleaning: "Usually not required",
  },
  viscose: {
    name: "Rayon / Viscose",
    defaultWashingMethod: "Gentle cycle or Hand wash",
    defaultTemperature: "Cold / 30°C max",
    detergent: "Mild liquid detergent.",
    bleachAllowed: "Do not bleach",
    dryingMethod: "Dry flat or line dry on padded hanger",
    dryingRationale: "Viscose loses up to 50% of tensile strength when wet. Machine drying causes severe shrinkage and distortion.",
    ironingAllowed: true,
    ironingTemperature: "Medium heat (150°C)",
    ironingInstructions: "Iron inside out while damp using a pressing cloth to avoid shiny spots.",
    precautions: [
      "Do not wring or spin at high speeds",
      "Reshape gently while wet",
    ],
    storageType: "hang",
    washFrequency: "Every 2 - 3 wears",
    pillingRisk: "Medium",
    shrinkageRisk: "High",
    dryCleaning: "Recommended for delicate blouses and dresses",
  },
  nylon: {
    name: "Nylon",
    defaultWashingMethod: "Machine wash gentle",
    defaultTemperature: "30°C",
    detergent: "Standard mild liquid detergent.",
    bleachAllowed: "Do not bleach",
    dryingMethod: "Air dry / Line dry",
    dryingRationale: "High dryer temperatures can melt or warp nylon fibers.",
    ironingAllowed: true,
    ironingTemperature: "Very low heat (110°C)",
    ironingInstructions: "Iron on lowest synthetic setting with pressing cloth; avoid direct contact.",
    precautions: [
      "Keep away from sharp zippers and velcro",
      "Wash in mesh laundry bag",
    ],
    storageType: "hang",
    washFrequency: "Every 1 - 2 wears for activewear; 3 - 4 for outerwear",
    pillingRisk: "Medium",
    shrinkageRisk: "Low",
    dryCleaning: "Not required",
  },
  spandex: {
    name: "Spandex / Elastane",
    defaultWashingMethod: "Gentle machine wash cold",
    defaultTemperature: "Cold / 30°C",
    detergent: "Mild detergent. NEVER use chlorine bleach or fabric softeners.",
    bleachAllowed: "Strictly prohibited (destroys elastic core)",
    dryingMethod: "Air dry flat or line dry",
    dryingRationale: "Tumble dryer heat permanently degrades elastomeric elasticity, causing bagging and sagging.",
    ironingAllowed: false,
    ironingTemperature: "Do not iron",
    ironingInstructions: "Do not iron. Heat destroys elastic elasticity.",
    precautions: [
      "Avoid fabric softeners as they coat fibers and trap sweat and bacteria",
      "Air dry out of direct sun",
    ],
    storageType: "fold",
    washFrequency: "Every 1 wear for activewear",
    pillingRisk: "Low",
    shrinkageRisk: "Low",
    dryCleaning: "Not recommended",
  },
  leather: {
    name: "Leather",
    defaultWashingMethod: "Do not wash in water",
    defaultTemperature: "Not applicable",
    detergent: "Specialized leather cleaner and conditioner balm only.",
    bleachAllowed: "Strictly prohibited",
    dryingMethod: "Air dry at room temperature away from heat sources",
    dryingRationale: "Water and heat cause leather to stiffen, crack, and discolor permanently.",
    ironingAllowed: false,
    ironingTemperature: "Do not iron",
    ironingInstructions: "Do not iron directly. Use professional leather steam pressing if required.",
    precautions: [
      "Never immerse in water or washing machine",
      "Wipe clean with soft damp cloth for surface dirt",
      "Apply protective leather conditioner every 6 months",
      "Store on wide contoured hanger in breathable garment bag",
    ],
    storageType: "hang",
    washFrequency: "Professional clean only as needed",
    pillingRisk: "Low",
    shrinkageRisk: "High",
    dryCleaning: "Professional leather specialist only",
  },
  suede: {
    name: "Suede",
    defaultWashingMethod: "Do not wash with water",
    defaultTemperature: "Not applicable",
    detergent: "Suede eraser and specialized suede brush.",
    bleachAllowed: "Strictly prohibited",
    dryingMethod: "Air dry naturally away from heat",
    dryingRationale: "Water permanently stains and hardens suede napped texture.",
    ironingAllowed: false,
    ironingTemperature: "Do not iron",
    ironingInstructions: "Do not iron.",
    precautions: [
      "Brush nap with rubber or brass suede brush in one direction",
      "Spray with water-repellent protector before first outdoor wear",
    ],
    storageType: "hang",
    washFrequency: "Professional suede cleaning only",
    pillingRisk: "Low",
    shrinkageRisk: "High",
    dryCleaning: "Professional suede specialist only",
  },
  velvet: {
    name: "Velvet",
    defaultWashingMethod: "Dry clean only or delicate cold inside out",
    defaultTemperature: "Cold / 20°C",
    detergent: "Delicate liquid detergent.",
    bleachAllowed: "Do not bleach",
    dryingMethod: "Line dry flat, never tumble dry",
    dryingRationale: "Machine drying crushes the plush vertical pile.",
    ironingAllowed: true,
    ironingTemperature: "Steam only",
    ironingInstructions: "Never press flat with an iron! Steam gently from reverse side, or hang in steamy bathroom.",
    precautions: [
      "Always wash inside out",
      "Never fold sharply as creases in pile can be permanent",
    ],
    storageType: "hang",
    washFrequency: "Every 4 - 6 wears",
    pillingRisk: "Medium",
    shrinkageRisk: "Medium",
    dryCleaning: "Recommended for silk or rayon velvet",
  },
  satin: {
    name: "Satin",
    defaultWashingMethod: "Hand wash cold or gentle machine cycle",
    defaultTemperature: "Cold / 30°C max",
    detergent: "Gentle liquid detergent without bleach.",
    bleachAllowed: "Do not bleach",
    dryingMethod: "Line dry in shade on padded hanger",
    dryingRationale: "Tumble drying causes intense friction, snags, and dulls the lustrous sheen.",
    ironingAllowed: true,
    ironingTemperature: "Low heat (110°C)",
    ironingInstructions: "Iron inside out with pressing cloth on low heat to preserve sheen.",
    precautions: [
      "Wash inside mesh laundry bag to prevent snags",
      "Keep away from velcro and sharp jewelry",
    ],
    storageType: "hang",
    washFrequency: "Every 2 - 3 wears",
    pillingRisk: "Low",
    shrinkageRisk: "Low",
    dryCleaning: "Recommended for silk satin",
  },
  chiffon: {
    name: "Chiffon / Georgette",
    defaultWashingMethod: "Hand wash cold in mesh bag",
    defaultTemperature: "Cold water",
    detergent: "Gentle delicate wash.",
    bleachAllowed: "Do not bleach",
    dryingMethod: "Drip dry in shade",
    dryingRationale: "Ultra-fine sheer weave tears and snags under mechanical agitation.",
    ironingAllowed: true,
    ironingTemperature: "Lowest heat (110°C)",
    ironingInstructions: "Low heat with pressing cloth; steam preferred.",
    precautions: [
      "Wash separately from items with zippers, hooks, or buttons",
      "Do not wring",
    ],
    storageType: "hang",
    washFrequency: "Every 1 - 2 wears",
    pillingRisk: "Low",
    shrinkageRisk: "Medium",
    dryCleaning: "Safe alternative",
  },
};

// -------------------------------------------------------------
// MODULE 01: FABRIC IDENTIFICATION & NORMALIZATION
// -------------------------------------------------------------
export function normalizeFabric(rawFabric?: string | null): {
  normalized: string;
  primaryKey: string;
  isBlend: boolean;
  blendComponents: string[];
} {
  if (!rawFabric || !rawFabric.trim()) {
    return {
      normalized: "Unknown Fabric",
      primaryKey: "cotton", // Conservative default
      isBlend: false,
      blendComponents: [],
    };
  }

  const clean = rawFabric.trim();
  const lower = clean.toLowerCase();

  // Detect blend combinations
  const isBlend = lower.includes("+") || lower.includes("/") || lower.includes("blend") || lower.includes("mix");
  const blendComponents: string[] = [];

  const candidateKeys = Object.keys(FABRIC_CARE_DATABASE);
  for (const key of candidateKeys) {
    if (lower.includes(key)) {
      blendComponents.push(FABRIC_CARE_DATABASE[key].name);
    }
  }

  // Handle specific fabric keywords
  let primaryKey = "cotton"; // baseline fallback
  if (lower.includes("wool") || lower.includes("merino") || lower.includes("knitwear")) primaryKey = "wool";
  else if (lower.includes("cashmere")) primaryKey = "cashmere";
  else if (lower.includes("silk")) primaryKey = "silk";
  else if (lower.includes("linen")) primaryKey = "linen";
  else if (lower.includes("denim") || lower.includes("jeans")) primaryKey = "denim";
  else if (lower.includes("leather")) primaryKey = "leather";
  else if (lower.includes("suede")) primaryKey = "suede";
  else if (lower.includes("velvet") || lower.includes("corduroy")) primaryKey = "velvet";
  else if (lower.includes("chiffon") || lower.includes("georgette")) primaryKey = "chiffon";
  else if (lower.includes("satin")) primaryKey = "satin";
  else if (lower.includes("viscose") || lower.includes("rayon") || lower.includes("modal")) primaryKey = "viscose";
  else if (lower.includes("spandex") || lower.includes("elastane") || lower.includes("lycra")) primaryKey = "spandex";
  else if (lower.includes("nylon") || lower.includes("polyamide")) primaryKey = "nylon";
  else if (lower.includes("poly")) primaryKey = "polyester";
  else if (lower.includes("cotton")) primaryKey = "cotton";

  // For blends, if a delicate fiber (wool, silk, cashmere, spandex) is in the blend, it dictates the primary constraint
  if (isBlend) {
    if (blendComponents.includes("Cashmere")) primaryKey = "cashmere";
    else if (blendComponents.includes("Silk")) primaryKey = "silk";
    else if (blendComponents.includes("Wool")) primaryKey = "wool";
    else if (blendComponents.includes("Spandex") || blendComponents.includes("Elastane")) primaryKey = "spandex";
    else if (blendComponents.includes("Linen")) primaryKey = "linen";
    else if (blendComponents.includes("Rayon / Viscose")) primaryKey = "viscose";
  }

  return {
    normalized: clean,
    primaryKey,
    isBlend,
    blendComponents,
  };
}

// -------------------------------------------------------------
// MODULE 02: CARE LABEL SCANNER & PARSER
// -------------------------------------------------------------
export interface CareLabelDetectedSymbol {
  category: "wash" | "bleach" | "dry" | "iron" | "dryclean";
  code: string;
  name: string;
  humanMeaning: string;
}

export interface ParsedCareLabel {
  washingMethod: string;
  waterTemperature: string;
  bleachInstruction: string;
  dryingInstruction: string;
  ironingInstruction: string;
  dryCleanInstruction: string;
  detectedSymbols: CareLabelDetectedSymbol[];
  rawText: string;
  confidence: number;
}

export function parseCareLabelText(text: string): ParsedCareLabel {
  const t = text.toLowerCase();
  const symbols: CareLabelDetectedSymbol[] = [];

  // 1. Washing Method & Temp
  let washingMethod = "Machine wash";
  let waterTemperature = "30°C";

  if (t.includes("dry clean only")) {
    washingMethod = "Dry clean only";
    waterTemperature = "Do not wash in water";
    symbols.push({
      category: "dryclean",
      code: "dry_clean_only",
      name: "Dry Clean Only",
      humanMeaning: "Professional dry clean only. Do not wash at home.",
    });
  } else if (t.includes("do not wash")) {
    washingMethod = "Do not wash at home";
    waterTemperature = "Do not wash";
    symbols.push({
      category: "wash",
      code: "do_not_wash",
      name: "Do Not Wash",
      humanMeaning: "Do not wash with water. Requires professional care.",
    });
  } else if (t.includes("hand wash only") || t.includes("hand wash")) {
    washingMethod = "Hand wash only";
    waterTemperature = "Cold water (max 30°C)";
    symbols.push({
      category: "wash",
      code: "hand_wash",
      name: "Hand Wash",
      humanMeaning: "Wash gently by hand in cool water with minimal friction.",
    });
  } else if (t.includes("gentle cycle") || t.includes("delicate")) {
    washingMethod = "Gentle machine wash";
    symbols.push({
      category: "wash",
      code: "gentle_wash",
      name: "Gentle Cycle",
      humanMeaning: "Machine wash on gentle or permanent press cycle with low spin.",
    });
  }

  if (t.includes("60°c") || t.includes("hot")) {
    waterTemperature = "60°C (Hot water)";
  } else if (t.includes("40°c") || t.includes("warm")) {
    waterTemperature = "40°C (Warm water)";
  } else if (t.includes("30°c")) {
    waterTemperature = "30°C (Cool water)";
  } else if (t.includes("cold")) {
    waterTemperature = "Cold water";
  }

  // 2. Bleach
  let bleachInstruction = "Non-chlorine bleach if needed";
  if (t.includes("do not bleach") || t.includes("no bleach")) {
    bleachInstruction = "Do not bleach";
    symbols.push({
      category: "bleach",
      code: "do_not_bleach",
      name: "Do Not Bleach",
      humanMeaning: "Any bleaching agent will damage this fabric.",
    });
  } else if (t.includes("non-chlorine bleach")) {
    bleachInstruction = "Non-chlorine bleach only";
    symbols.push({
      category: "bleach",
      code: "non_chlorine_bleach",
      name: "Non-Chlorine Bleach",
      humanMeaning: "Only use oxygen-based, color-safe non-chlorine bleach.",
    });
  }

  // 3. Drying
  let dryingInstruction = "Line dry in shade";
  if (t.includes("do not tumble dry") || t.includes("no tumble dry")) {
    dryingInstruction = "Do not tumble dry";
    symbols.push({
      category: "dry",
      code: "do_not_tumble_dry",
      name: "Do Not Tumble Dry",
      humanMeaning: "Never place in clothes dryer. Air dry only.",
    });
  } else if (t.includes("dry flat") || t.includes("flat dry")) {
    dryingInstruction = "Dry flat";
    symbols.push({
      category: "dry",
      code: "dry_flat",
      name: "Dry Flat",
      humanMeaning: "Lay garment horizontally on a flat towel to dry to prevent stretching.",
    });
  } else if (t.includes("tumble dry low")) {
    dryingInstruction = "Tumble dry low";
    symbols.push({
      category: "dry",
      code: "tumble_dry_low",
      name: "Tumble Dry Low",
      humanMeaning: "Tumble dry at low temperature setting.",
    });
  } else if (t.includes("tumble dry")) {
    dryingInstruction = "Tumble dry medium";
  }

  // 4. Ironing
  let ironingInstruction = "Iron on low-medium heat";
  if (t.includes("do not iron") || t.includes("no iron")) {
    ironingInstruction = "Do not iron this garment";
    symbols.push({
      category: "iron",
      code: "do_not_iron",
      name: "Do Not Iron",
      humanMeaning: "Do not iron. Heat from soleplate will scorch, melt, or shine fabric.",
    });
  } else if (t.includes("iron low") || t.includes("cool iron") || t.includes("110°c")) {
    ironingInstruction = "Iron on low heat (110°C)";
    symbols.push({
      category: "iron",
      code: "iron_low",
      name: "Iron Low Heat",
      humanMeaning: "Iron at maximum temperature of 110°C (cool setting).",
    });
  } else if (t.includes("iron medium") || t.includes("warm iron") || t.includes("150°c")) {
    ironingInstruction = "Iron on medium heat (150°C)";
    symbols.push({
      category: "iron",
      code: "iron_medium",
      name: "Iron Medium Heat",
      humanMeaning: "Iron at maximum temperature of 150°C.",
    });
  } else if (t.includes("iron high") || t.includes("hot iron") || t.includes("200°c")) {
    ironingInstruction = "Iron on high heat (200°C)";
    symbols.push({
      category: "iron",
      code: "iron_high",
      name: "Iron High Heat",
      humanMeaning: "Iron at high temperature up to 200°C with steam permitted.",
    });
  }

  // 5. Dry Clean
  let dryCleanInstruction = "Not required";
  if (t.includes("dry clean only")) {
    dryCleanInstruction = "Dry clean only";
  } else if (t.includes("do not dry clean")) {
    dryCleanInstruction = "Do not dry clean";
    symbols.push({
      category: "dryclean",
      code: "do_not_dry_clean",
      name: "Do Not Dry Clean",
      humanMeaning: "Do not take to commercial dry cleaner; chemical solvents will damage fabric.",
    });
  }

  return {
    washingMethod,
    waterTemperature,
    bleachInstruction,
    dryingInstruction,
    ironingInstruction,
    dryCleanInstruction,
    detectedSymbols: symbols,
    rawText: text,
    confidence: symbols.length > 0 ? 92 : 75,
  };
}

export async function scanCareLabelWithVision(
  imageBase64: string,
  hintFabric?: string
): Promise<ParsedCareLabel> {
  // If OpenAI / multimodal LLM is configured, call visual analysis
  if (ENV.forgeApiKey || process.env.OPENAI_API_KEY) {
    try {
      const prompt = `You are an expert textile laundry care label OCR and symbol decoder.
Examine this clothing care label photograph. Extract all text and recognize laundry symbols:
1. Washing tub symbol (temperature, hand wash, or machine cycle).
2. Bleaching triangle (allowed, non-chlorine, or prohibited).
3. Drying square (tumble dry, dry flat, line dry, in shade).
4. Ironing symbol (dots: 1=low, 2=medium, 3=high, or prohibited).
5. Dry cleaning circle (P, F, W, or do not dry clean).
6. Fiber composition percentage (e.g., 100% Cotton, 80% Wool / 20% Nylon).

Output JSON format strictly:
{
  "rawText": "full transcript of label text",
  "washingMethod": "Machine wash / Hand wash / Dry clean only / Do not wash",
  "waterTemperature": "Cold / 30°C / 40°C / 60°C",
  "bleachInstruction": "Do not bleach / Non-chlorine bleach only / Bleaching permitted",
  "dryingInstruction": "Air dry / Line dry / Dry flat / Tumble dry low / Do not tumble dry",
  "ironingInstruction": "Do not iron this garment / Iron on low heat (110°C) / Iron on medium heat (150°C) / Iron on high heat (200°C)",
  "dryCleanInstruction": "Dry clean only / Do not dry clean / Not required",
  "fiberComposition": "e.g. 100% Linen",
  "symbols": [
    { "category": "wash", "code": "wash_30", "name": "Machine Wash 30°C", "humanMeaning": "Machine wash at max 30°C gentle cycle" }
  ]
}`;

      const response = await invokeLLM({
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: imageBase64 } },
            ],
          },
        ],
        responseFormat: { type: "json_object" },
      });

      const content = response.choices[0]?.message?.content;
      if (typeof content === "string") {
        const parsed = JSON.parse(content);
        return {
          washingMethod: parsed.washingMethod || "Machine wash",
          waterTemperature: parsed.waterTemperature || "30°C",
          bleachInstruction: parsed.bleachInstruction || "Do not bleach",
          dryingInstruction: parsed.dryingInstruction || "Line dry in shade",
          ironingInstruction: parsed.ironingInstruction || "Iron on low-medium heat",
          dryCleanInstruction: parsed.dryCleanInstruction || "Not required",
          detectedSymbols: parsed.symbols || [],
          rawText: parsed.rawText || "Visual OCR Scan Completed",
          confidence: 95,
        };
      }
    } catch (err) {
      console.warn("[CareLabelScanner] Multimodal OCR failed, falling back to rule heuristic:", err);
    }
  }

  // Deterministic fallback if API offline
  return parseCareLabelText(hintFabric || "Machine wash cold 30C gentle cycle. Do not bleach. Dry flat. Cool iron.");
}

// -------------------------------------------------------------
// MODULE 03, 04, 05, 07: SMART CARE RECOMMENDATION ENGINE
// -------------------------------------------------------------
export interface GarmentCarePlan {
  garmentId: string;
  garmentName: string;
  fabric: {
    value: string;
    source: FabricSource;
    confidence: number;
    isBlend: boolean;
    blendComponents: string[];
  };
  washing: {
    method: string;
    temperature: string;
    detergent: string;
    precautions: string[];
    isDelicate: boolean;
    isDryCleanOnly: boolean;
  };
  drying: {
    method: string;
    instructions: string;
    rationale: string;
    canTumbleDry: boolean;
  };
  ironing: {
    allowed: boolean;
    temperature: string;
    instructions: string;
  };
  maintenance: {
    storageType: "hang" | "fold";
    washFrequency: string;
    pillingRisk: "Low" | "Medium" | "High";
    shrinkageRisk: "Low" | "Medium" | "High";
    maintenanceAlert?: string;
  };
  warnings: string[];
  careLabelVerified: boolean;
}

export function generateGarmentCarePlan(
  garment: WardrobeItem,
  careProfile?: GarmentCareProfile | null,
  careLabel?: GarmentCareLabel | null
): GarmentCarePlan {
  const warnings: string[] = [];
  const rawFabric = careProfile?.fabric || garment.fabric || "Cotton";
  const { normalized, primaryKey, isBlend, blendComponents } = normalizeFabric(rawFabric);

  const baseRules = FABRIC_CARE_DATABASE[primaryKey] || FABRIC_CARE_DATABASE.cotton;

  const fabricSource: FabricSource = careProfile?.fabricSource
    ? (careProfile.fabricSource as FabricSource)
    : careLabel
    ? "label_confirmed"
    : garment.fabric
    ? "user_confirmed"
    : "ai_estimated";

  const fabricConfidence = careProfile?.fabricConfidence ?? (fabricSource === "label_confirmed" ? 98 : fabricSource === "user_confirmed" ? 90 : 75);

  let washingMethod = careProfile?.washingMethod || baseRules.defaultWashingMethod;
  let waterTemperature = careProfile?.waterTemperature || baseRules.defaultTemperature;
  let detergent = careProfile?.detergentRecommendation || baseRules.detergent;
  let dryingMethod = careProfile?.dryingMethod || baseRules.dryingMethod;
  let dryingRationale = baseRules.dryingRationale;
  let ironingAllowed = careProfile?.ironingAllowed !== undefined ? Boolean(careProfile.ironingAllowed) : baseRules.ironingAllowed;
  let ironingTemperature = careProfile?.ironingTemperature || baseRules.ironingTemperature;
  let ironingInstructions = careProfile?.ironingInstructions || baseRules.ironingInstructions;
  let precautions = [...baseRules.precautions];

  // CARE LABEL PRIORITY OVERRIDE
  // If confirmed care label exists, its instructions override generic fabric rules!
  const careLabelVerified = Boolean(careProfile?.careLabelVerified || careLabel);
  if (careLabel && careLabel.extractedInstructions) {
    try {
      const label = JSON.parse(careLabel.extractedInstructions);
      if (label.washingMethod) {
        if (label.washingMethod !== baseRules.defaultWashingMethod) {
          warnings.push(`Care label specifies "${label.washingMethod}", overriding default ${baseRules.name} recommendation.`);
        }
        washingMethod = label.washingMethod;
      }
      if (label.waterTemperature) waterTemperature = label.waterTemperature;
      if (label.dryingInstruction) dryingMethod = label.dryingInstruction;
      if (label.ironingInstruction) {
        if (/do not iron/i.test(label.ironingInstruction)) {
          ironingAllowed = false;
          ironingTemperature = "Do not iron this garment";
          ironingInstructions = "Care label strictly forbids ironing.";
        } else {
          ironingTemperature = label.ironingInstruction;
        }
      }
    } catch {}
  }

  // Garment condition-specific safety alerts
  const condition = (garment.condition || "Good").toLowerCase();
  let maintenanceAlert: string | undefined;
  if (condition.includes("repair")) {
    maintenanceAlert = "Garment is marked as needing repair. Mend seams or loose buttons before machine washing to avoid further tearing.";
    warnings.push(maintenanceAlert);
  } else if (condition.includes("washing")) {
    maintenanceAlert = "Item flagged for laundry. Clean before storage to avoid set-in sweat stains and odors.";
  }

  // Color preservation warning
  const color = (garment.primaryColor || "").toLowerCase();
  if (color.includes("black") || color.includes("navy") || color.includes("dark") || color.includes("indigo")) {
    precautions.push("Wash inside out in cold water to prevent dark pigment loss");
  } else if (color.includes("white") || color.includes("cream")) {
    precautions.push("Wash strictly with whites to avoid graying or dye bleed");
  }

  const isDelicate = /silk|wool|cashmere|chiffon|velvet|lace/i.test(primaryKey) || washingMethod.toLowerCase().includes("hand") || washingMethod.toLowerCase().includes("delicate");
  const isDryCleanOnly = washingMethod.toLowerCase().includes("dry clean only") || /leather|suede/i.test(primaryKey);
  const canTumbleDry = !dryingMethod.toLowerCase().includes("do not") && !dryingMethod.toLowerCase().includes("flat") && !dryingMethod.toLowerCase().includes("shade") && !isDelicate;

  return {
    garmentId: garment.id,
    garmentName: garment.name,
    fabric: {
      value: normalized,
      source: fabricSource,
      confidence: fabricConfidence,
      isBlend,
      blendComponents,
    },
    washing: {
      method: washingMethod,
      temperature: waterTemperature,
      detergent,
      precautions,
      isDelicate,
      isDryCleanOnly,
    },
    drying: {
      method: dryingMethod,
      instructions: careProfile?.dryingInstructions || `Follow ${dryingMethod} instructions for ${baseRules.name}.`,
      rationale: dryingRationale,
      canTumbleDry,
    },
    ironing: {
      allowed: ironingAllowed,
      temperature: ironingTemperature,
      instructions: ironingInstructions,
    },
    maintenance: {
      storageType: baseRules.storageType,
      washFrequency: baseRules.washFrequency,
      pillingRisk: baseRules.pillingRisk,
      shrinkageRisk: baseRules.shrinkageRisk,
      maintenanceAlert,
    },
    warnings,
    careLabelVerified,
  };
}

// -------------------------------------------------------------
// MODULE 06: AI STAIN REMOVAL ASSISTANT
// -------------------------------------------------------------
export interface StainRemovalGuide {
  stainType: string;
  fabricType: string;
  isDried: boolean;
  waterTemperature: "Cold only" | "Warm (max 40°C)" | "Tepid";
  initialTreatment: string;
  stepByStepInstructions: string[];
  recommendedProducts: string[];
  prohibitedActions: string[];
  requiresProfessionalCleaning: boolean;
  safetyCaution: string;
}

export const STAIN_KNOWLEDGE_BASE: Record<string, {
  name: string;
  coldWaterOnly: boolean;
  initialTreatment: string;
  steps: string[];
  safeProducts: string[];
  avoid: string[];
  professionalWarning: string;
}> = {
  oil_grease: {
    name: "Oil and Grease",
    coldWaterOnly: false,
    initialTreatment: "Blot immediately with clean paper towel to absorb excess oil without rubbing.",
    steps: [
      "Sprinkle cornstarch or talcum powder onto the oil to draw out grease for 10 minutes, then shake off.",
      "Apply concentrated liquid dish soap (grease-cutting) directly to the stain spot.",
      "Gently massage dish soap into the fibers using fingertips or soft toothbrush.",
      "Let sit for 15 minutes to break down lipid bonds.",
      "Flush thoroughly with warm water, then wash on the warmest cycle safe for the fabric.",
    ],
    safeProducts: ["Liquid dish soap (Dawn/Pril)", "Cornstarch", "Enzyme laundry liquid"],
    avoid: ["Do not tumble dry until stain is 100% gone (heat permanently bakes oil into fibers)", "Do not rub aggressively"],
    professionalWarning: "If on silk, wool, or leather, do not attempt home solvents—seek professional dry cleaning.",
  },
  blood: {
    name: "Blood",
    coldWaterOnly: true, // CRITICAL: Hot water coagulates blood proteins permanently!
    initialTreatment: "Immediately flush from reverse side with COLD running water.",
    steps: [
      "CRITICAL: Use ONLY cold water. Warm or hot water cooks protein into the fiber permanently.",
      "For fresh stains: Flush backwards under high cold water pressure.",
      "Apply hydrogen peroxide (3% dilute) on white/colorfast fabrics or salt-water paste on colored items.",
      "Let bubble for 5 minutes, then blot with clean cloth.",
      "Rinse in cold water and wash with enzyme-active detergent on cold cycle.",
    ],
    safeProducts: ["Cold water", "Hydrogen peroxide 3%", "Table salt", "Enzyme detergent"],
    avoid: ["NEVER use warm or hot water", "Never iron or heat dry an unremoved blood stain"],
    professionalWarning: "On dry-clean-only silks or delicate woolens, take immediately to dry cleaner and point out stain.",
  },
  coffee_tea: {
    name: "Coffee & Tea",
    coldWaterOnly: false,
    initialTreatment: "Flush immediately under cold water from back of fabric.",
    steps: [
      "Mix 1 tablespoon liquid dish soap, 1 tablespoon white vinegar, and 2 cups warm water.",
      "Sponge the stain with the vinegar solution using a clean white cloth.",
      "Let sit for 10 minutes to dissolve tannins.",
      "Blot until the liquid is absorbed and repeat if necessary.",
      "Wash garment with oxygen bleach or normal laundry detergent.",
    ],
    safeProducts: ["White vinegar", "Liquid detergent", "Oxygen bleach powder"],
    avoid: ["Do not use bar soap directly (soap sets tannin stains)", "Avoid chlorine bleach on colored garments"],
    professionalWarning: "Dried coffee with heavy dairy/sugar on silk requires professional spotting.",
  },
  sweat_deodorant: {
    name: "Sweat & Deodorant Marks",
    coldWaterOnly: false,
    initialTreatment: "Pre-soak in warm water with white vinegar to break down aluminum salt buildup.",
    steps: [
      "Create a paste of 4 tablespoons baking soda and 1/4 cup warm water.",
      "Rub the paste into the armpit stains using an old soft toothbrush.",
      "Allow to sit for 30 - 60 minutes for acidic mineral breakdown.",
      "Rinse thoroughly and wash in the warmest water recommended on the garment care label.",
      "For stubborn yellowing on whites, soak in oxygen bleach solution overnight.",
    ],
    safeProducts: ["Baking soda", "White vinegar", "Oxygen bleach", "Enzyme detergent"],
    avoid: ["Do not use chlorine bleach (reacts with protein in sweat causing darker yellow spots)"],
    professionalWarning: "Old crystallized yellow armpit stains on vintage silks cannot be safely home-treated.",
  },
  ink: {
    name: "Ink & Pen",
    coldWaterOnly: true,
    initialTreatment: "Place clean paper towels directly under the stained fabric.",
    steps: [
      "Apply isopropyl alcohol (rubbing alcohol) or alcohol-based hand sanitizer generously to stain.",
      "Dab with a cotton ball or cloth from the outside edges inward to prevent spreading.",
      "The paper towel underneath will absorb the dissolving ink—replace paper towel frequently.",
      "Rinse with cold water once the ink stops transferring.",
      "Pre-treat with liquid detergent and wash as normal.",
    ],
    safeProducts: ["Isopropyl rubbing alcohol 70%+", "Hand sanitizer", "Liquid detergent"],
    avoid: ["Do not wash or dry before ink is completely lifted", "Avoid water initially on ballpoint ink"],
    professionalWarning: "Permanent marker on delicate silk or acetate requires specialized solvent cleaning.",
  },
  food_sauce: {
    name: "Food Sauce / Curry / Tomato",
    coldWaterOnly: false,
    initialTreatment: "Gently scrape off excess sauce with a butter knife or spoon without spreading.",
    steps: [
      "Flush backwards with cold running water through the back of the stain.",
      "Rub grease-fighting liquid dish soap directly into the stain.",
      "For yellow turmeric/curry stains: After washing, hang the damp garment in direct natural sunlight for 2-3 hours (UV rays naturally break down curcumin molecules).",
      "Wash with an enzyme-rich detergent.",
    ],
    safeProducts: ["Liquid dish soap", "Natural sunlight (for curry/turmeric)", "Oxygen bleach"],
    avoid: ["Do not scrub with paper towel (pushes food particles deeper into weave)"],
    professionalWarning: "Oily curry on pure silk or cashmere should be taken to dry cleaners.",
  },
  wine: {
    name: "Red Wine",
    coldWaterOnly: true,
    initialTreatment: "Blot immediately with a clean dry cloth—DO NOT rub.",
    steps: [
      "Cover the entire stain generously with table salt or baking soda to soak up pigment.",
      "Let sit for 5 minutes until salt turns pink.",
      "Brush off salt, flush with club soda or cold water.",
      "Apply specialized stain remover or equal parts dish soap and hydrogen peroxide.",
      "Rinse in cold water and wash immediately.",
    ],
    safeProducts: ["Table salt", "Club soda", "Hydrogen peroxide (whites/lights)", "Enzyme stain spray"],
    avoid: ["Do not apply hot water or dry in dryer until stain is completely removed"],
    professionalWarning: "Red wine on raw silk or dry-clean fabrics must be treated by a professional.",
  },
  mud: {
    name: "Mud & Dirt",
    coldWaterOnly: false,
    initialTreatment: "Let mud dry COMPLETELY before touching it (cleaning wet mud smears it into fibers).",
    steps: [
      "Allow mud to fully dry into a crust.",
      "Brush off as much dry dirt as possible with a stiff bristled brush.",
      "Apply liquid detergent directly to residue and rub gently with warm water.",
      "Soak for 15 minutes, then wash on normal cycle.",
    ],
    safeProducts: ["Stiff brush", "Liquid detergent", "Warm water"],
    avoid: ["Never rub wet mud—you will grind particles deep into the weave"],
    professionalWarning: "Red clay soil on white garments may require professional oxalic acid treatment.",
  },
  makeup: {
    name: "Makeup & Lipstick",
    coldWaterOnly: false,
    initialTreatment: "Scrape off any solid residue with a credit card edge or blunt knife.",
    steps: [
      "Dab with micellar water or rubbing alcohol on a cotton pad to break down waxes and oils.",
      "Apply a drop of grease-cutting liquid dish soap to emulsify pigment.",
      "Rinse with lukewarm water and wash with heavy-duty detergent.",
    ],
    safeProducts: ["Micellar cleansing water", "Rubbing alcohol", "Liquid dish soap"],
    avoid: ["Avoid direct hot water which melts lipstick waxes deeper into threads"],
    professionalWarning: "Lipstick on dry-clean-only dresses requires professional dry-side spotting.",
  },
  grass: {
    name: "Grass Stains",
    coldWaterOnly: false,
    initialTreatment: "Pre-treat with enzyme-active liquid detergent or rubbing alcohol.",
    steps: [
      "Apply rubbing alcohol to grass stain to break down chlorophyll.",
      "Work liquid enzyme detergent into the fibers with fingers.",
      "Let sit for 15 minutes.",
      "Wash in the warmest water permitted on the garment care label.",
    ],
    safeProducts: ["Rubbing alcohol", "Enzyme detergent", "White vinegar"],
    avoid: ["Do not use chlorine bleach or ammonia which can set plant proteins"],
    professionalWarning: "Extensive grass stains on wool sports attire require professional wet cleaning.",
  },
};

export function getStainRemovalGuide(params: {
  stainType: string;
  fabricType: string;
  isDried?: boolean;
  garmentColor?: string;
}): StainRemovalGuide {
  const normalizedStain = params.stainType.toLowerCase().replace(/[^a-z]/g, "_");
  
  // Find closest matching stain
  let stainKey = "food_sauce";
  for (const k of Object.keys(STAIN_KNOWLEDGE_BASE)) {
    if (normalizedStain.includes(k) || k.includes(normalizedStain)) {
      stainKey = k;
      break;
    }
  }

  const base = STAIN_KNOWLEDGE_BASE[stainKey] || STAIN_KNOWLEDGE_BASE.food_sauce;
  const isDelicate = /silk|wool|cashmere|leather|suede|chiffon/i.test(params.fabricType);

  let initial = base.initialTreatment;
  if (params.isDried) {
    initial = `Dried stain: Pre-soak in cold water for 30 minutes before starting treatment. ${initial}`;
  }

  const prohibited = [...base.avoid];
  if (isDelicate) {
    prohibited.push(`Delicate fabric (${params.fabricType}): Never rub vigorously, twist, or use chlorine bleach`);
  }

  return {
    stainType: base.name,
    fabricType: params.fabricType,
    isDried: Boolean(params.isDried),
    waterTemperature: base.coldWaterOnly ? "Cold only" : "Warm (max 40°C)",
    initialTreatment: initial,
    stepByStepInstructions: base.steps,
    recommendedProducts: base.safeProducts,
    prohibitedActions: prohibited,
    requiresProfessionalCleaning: isDelicate && (stainKey === "oil_grease" || stainKey === "blood" || stainKey === "wine"),
    safetyCaution: isDelicate
      ? `Caution: ${params.fabricType} is prone to water rings and fiber damage. Test any solution on an inconspicuous inside seam first.`
      : "Always test stain removal agents on an inside hem or seam first to ensure colorfastness.",
  };
}
