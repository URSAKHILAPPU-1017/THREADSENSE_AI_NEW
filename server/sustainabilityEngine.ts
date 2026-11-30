/**
 * STAGE 10 — SUSTAINABILITY, WARDROBE ANALYTICS & FASHION LIFECYCLE ENGINE
 * 
 * Implements:
 * - Module 02: Clothing Usage Tracking & Classification
 * - Module 03: Wardrobe Utilization Analytics
 * - Module 04: Cost Per Wear (CPW) Intelligence
 * - Module 05: Financial Analytics & Expense Management
 * - Module 06: Garment Lifecycle & Valuation
 * - Module 07: Smart Wardrobe Gap Analysis ("Style More, Buy Less")
 * - Module 08: Sustainable Outfit Opportunities
 * - Module 10: Evidence-Based Environmental Impact Estimation
 * - Module 12: AI Sustainability Assistant Dispatcher
 */

import { WardrobeItem, ClothingExpense, GarmentUsageLog, GarmentDisposal, SustainabilityGoal } from "../drizzle/schema";
import { invokeLLM } from "./_core/llm";
import { ENV } from "./_core/env";

// -------------------------------------------------------------
// MODULE 02: CLOTHING USAGE CLASSIFICATION
// -------------------------------------------------------------
export type UsageCategory =
  | "Frequently Used"
  | "Occasionally Used"
  | "Rarely Used"
  | "Not Recently Used"
  | "Newly Added";

export interface GarmentUsageProfile {
  garmentId: string;
  name: string;
  wearCount: number;
  lastWornAt?: Date | null;
  usageCategory: UsageCategory;
  daysSinceLastWorn?: number | null;
  utilizationRank: "Top 10%" | "Regular Rotation" | "Underutilized" | "Dormant";
  explanation: string;
}

export function classifyGarmentUsage(item: WardrobeItem, referenceDate: Date = new Date()): GarmentUsageProfile {
  const wears = item.wearCount ?? 0;
  const created = item.createdAt ? new Date(item.createdAt) : new Date();
  const lastWorn = item.lastWornAt ? new Date(item.lastWornAt) : null;

  const daysSinceAdded = Math.max(0, Math.floor((referenceDate.getTime() - created.getTime()) / (1000 * 60 * 60 * 24)));
  const daysSinceWorn = lastWorn
    ? Math.max(0, Math.floor((referenceDate.getTime() - lastWorn.getTime()) / (1000 * 60 * 60 * 24)))
    : null;

  let category: UsageCategory;
  let rank: "Top 10%" | "Regular Rotation" | "Underutilized" | "Dormant";
  let explanation: string;

  if (wears >= 10) {
    category = "Frequently Used";
    rank = "Top 10%";
    explanation = `High rotation staple with ${wears} recorded wears. Essential core wardrobe piece.`;
  } else if (wears >= 4) {
    category = "Occasionally Used";
    rank = "Regular Rotation";
    explanation = `Steady rotation with ${wears} wears. Balanced utility.`;
  } else if (wears > 0) {
    category = "Rarely Used";
    rank = "Underutilized";
    explanation = `Only ${wears} recorded wear${wears > 1 ? "s" : ""}. Prime candidate for new styling combinations.`;
  } else if (daysSinceAdded <= 30) {
    category = "Newly Added";
    rank = "Regular Rotation";
    explanation = `Added ${daysSinceAdded} days ago with 0 recorded wears. Ready for its first outfit pairing.`;
  } else {
    category = "Not Recently Used";
    rank = "Dormant";
    explanation = `In your wardrobe for ${daysSinceAdded} days without recorded wear. Consider restyling, repairing, or passing on.`;
  }

  return {
    garmentId: item.id,
    name: item.name,
    wearCount: wears,
    lastWornAt: lastWorn,
    usageCategory: category,
    daysSinceLastWorn: daysSinceWorn,
    utilizationRank: rank,
    explanation,
  };
}

// -------------------------------------------------------------
// MODULE 03: WARDROBE UTILIZATION METRICS
// -------------------------------------------------------------
export interface WardrobeUtilizationSummary {
  totalGarments: number;
  activeGarments: number;
  wornGarmentsCount: number;
  dormantGarmentsCount: number;
  utilizationRate: number; // 0 - 100 percentage
  highUtilizationRate: number; // % worn 5+ times
  frequentlyUsed: GarmentUsageProfile[];
  underutilized: GarmentUsageProfile[];
  dormantItems: GarmentUsageProfile[];
  methodologyNote: string;
}

export function computeWardrobeUtilization(wardrobe: WardrobeItem[]): WardrobeUtilizationSummary {
  // Exclude archived, donated, recycled, discarded items
  const activeItems = wardrobe.filter(w => {
    if (w.isArchived) return false;
    const ls = (w.lifecycleStatus || "").toLowerCase();
    return !["donated", "recycled", "discarded"].includes(ls);
  });

  const profiles = activeItems.map(item => classifyGarmentUsage(item));

  const wornCount = profiles.filter(p => p.wearCount > 0).length;
  const highWornCount = profiles.filter(p => p.wearCount >= 5).length;
  const dormantCount = profiles.filter(p => p.usageCategory === "Not Recently Used").length;

  const utilizationRate = activeItems.length > 0 ? Math.round((wornCount / activeItems.length) * 100) : 0;
  const highUtilizationRate = activeItems.length > 0 ? Math.round((highWornCount / activeItems.length) * 100) : 0;

  const frequentlyUsed = profiles
    .filter(p => p.usageCategory === "Frequently Used")
    .sort((a, b) => b.wearCount - a.wearCount);

  const underutilized = profiles
    .filter(p => p.usageCategory === "Rarely Used" || p.usageCategory === "Not Recently Used")
    .sort((a, b) => a.wearCount - b.wearCount);

  const dormantItems = profiles
    .filter(p => p.usageCategory === "Not Recently Used")
    .sort((a, b) => (b.daysSinceLastWorn ?? 999) - (a.daysSinceLastWorn ?? 999));

  return {
    totalGarments: wardrobe.length,
    activeGarments: activeItems.length,
    wornGarmentsCount: wornCount,
    dormantGarmentsCount: dormantCount,
    utilizationRate,
    highUtilizationRate,
    frequentlyUsed,
    underutilized,
    dormantItems,
    methodologyNote:
      "Utilization Rate represents the percentage of active, non-disposed garments with at least one recorded wear. High Utilization reflects garments worn 5 or more times.",
  };
}

// -------------------------------------------------------------
// MODULE 04: COST PER WEAR (CPW) CALCULATOR
// -------------------------------------------------------------
export interface CostPerWearAnalysis {
  garmentId: string;
  name: string;
  purchasePrice?: number | null;
  currency: string;
  wearCount: number;
  costPerWear?: number | null;
  formattedCostPerWear: string;
  valueTier: "Exceptional Value" | "Good Value" | "Moderate Value" | "High Investment" | "Data Incomplete";
  explanation: string;
}

export function parseNumericPrice(priceStr?: string | number | null): number | null {
  if (priceStr === undefined || priceStr === null || priceStr === "") return null;
  if (typeof priceStr === "number") return isNaN(priceStr) || priceStr <= 0 ? null : priceStr;

  // Clean currency symbols (₹, $, €, £, comma)
  const cleaned = priceStr.toString().replace(/[^0-9.]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) || num <= 0 ? null : num;
}

export function calculateCostPerWear(
  item: WardrobeItem,
  defaultCurrency: string = "INR"
): CostPerWearAnalysis {
  const price = parseNumericPrice(item.purchasePrice);
  const wears = item.wearCount ?? 0;

  if (price === null) {
    return {
      garmentId: item.id,
      name: item.name,
      purchasePrice: null,
      currency: defaultCurrency,
      wearCount: wears,
      costPerWear: null,
      formattedCostPerWear: "Price not entered",
      valueTier: "Data Incomplete",
      explanation: "Add purchase price to compute Cost Per Wear for this garment.",
    };
  }

  // If wears is 0, CPW is equal to the initial purchase price
  const effectiveWears = Math.max(1, wears);
  const cpw = Math.round((price / effectiveWears) * 100) / 100;
  const symbol = defaultCurrency === "INR" ? "₹" : defaultCurrency === "USD" ? "$" : `${defaultCurrency} `;

  let tier: "Exceptional Value" | "Good Value" | "Moderate Value" | "High Investment";
  let explanation: string;

  if (wears >= 20 || cpw <= 100) {
    tier = "Exceptional Value";
    explanation = `Outstanding return on investment! Worn ${wears} times, reducing cost to ${symbol}${cpw} per wear.`;
  } else if (wears >= 8 || cpw <= 300) {
    tier = "Good Value";
    explanation = `Solid everyday utility at ${symbol}${cpw} per wear.`;
  } else if (wears >= 3) {
    tier = "Moderate Value";
    explanation = `Moderate rotation. Every additional wear reduces cost from ${symbol}${cpw}.`;
  } else {
    tier = "High Investment";
    explanation = `High current cost per wear (${symbol}${cpw}) due to only ${wears} wear${wears === 1 ? "" : "s"}. Wearing this piece more will maximize value.`;
  }

  return {
    garmentId: item.id,
    name: item.name,
    purchasePrice: price,
    currency: defaultCurrency,
    wearCount: wears,
    costPerWear: cpw,
    formattedCostPerWear: `${symbol}${cpw}/wear`,
    valueTier: tier,
    explanation,
  };
}

// -------------------------------------------------------------
// MODULE 05 & 06: FINANCIAL ANALYTICS & WARDROBE LIFECYCLE
// -------------------------------------------------------------
export interface FinancialOverviewSummary {
  totalPurchaseSpending: number;
  totalMaintenanceSpending: number;
  totalClothingSpending: number;
  averageCostPerWear: number | null;
  currency: string;
  expensesByCategory: Record<string, number>;
  expensesByType: Record<string, number>;
  recentExpenses: ClothingExpense[];
}

export function computeFinancialOverview(
  wardrobe: WardrobeItem[],
  expenses: ClothingExpense[],
  currency: string = "INR"
): FinancialOverviewSummary {
  let purchaseFromWardrobe = 0;
  let cpwSum = 0;
  let cpwCount = 0;

  for (const item of wardrobe) {
    const p = parseNumericPrice(item.purchasePrice);
    if (p !== null) {
      purchaseFromWardrobe += p;
      const cpw = calculateCostPerWear(item, currency);
      if (cpw.costPerWear !== null && cpw.costPerWear !== undefined) {
        cpwSum += cpw.costPerWear;
        cpwCount++;
      }
    }
  }

  let totalPurchaseExpenses = 0;
  let totalMaintenanceExpenses = 0;
  const byCategory: Record<string, number> = {};
  const byType: Record<string, number> = {};

  for (const exp of expenses) {
    const amount = parseNumericPrice(exp.amount) || 0;
    const cat = exp.category || "Clothing";
    const type = exp.expenseType || "purchase";

    byCategory[cat] = (byCategory[cat] || 0) + amount;
    byType[type] = (byType[type] || 0) + amount;

    if (type === "repair" || type === "alteration" || type === "dry_clean" || type === "maintenance") {
      totalMaintenanceExpenses += amount;
    } else {
      totalPurchaseExpenses += amount;
    }
  }

  // Combined purchase total: max of recorded expenses or wardrobe purchase prices to prevent double counting
  const finalPurchase = Math.max(purchaseFromWardrobe, totalPurchaseExpenses);
  const totalSpending = finalPurchase + totalMaintenanceExpenses;

  return {
    totalPurchaseSpending: Math.round(finalPurchase),
    totalMaintenanceSpending: Math.round(totalMaintenanceExpenses),
    totalClothingSpending: Math.round(totalSpending),
    averageCostPerWear: cpwCount > 0 ? Math.round((cpwSum / cpwCount) * 100) / 100 : null,
    currency,
    expensesByCategory: byCategory,
    expensesByType: byType,
    recentExpenses: expenses.slice(0, 10),
  };
}

// -------------------------------------------------------------
// MODULE 07: SMART WARDROBE GAP ANALYSIS ("Style More, Buy Less")
// -------------------------------------------------------------
export interface WardrobeGapRecommendation {
  id: string;
  title: string;
  category: string;
  type: "gap" | "restyling_opportunity" | "maintenance_alert";
  priority: "High" | "Medium" | "Low";
  reason: string;
  existingGarmentToPair?: string;
  suggestedAction: string;
}

export function evaluateWardrobeGaps(wardrobe: WardrobeItem[]): WardrobeGapRecommendation[] {
  const active = wardrobe.filter(w => !w.isArchived && !["donated", "recycled", "discarded"].includes((w.lifecycleStatus || "").toLowerCase()));
  const recommendations: WardrobeGapRecommendation[] = [];

  const tops = active.filter(w => /shirt|t-shirt|top|tee|polo|kurta|jacket|blazer|upper wear/i.test(w.category + " " + (w.subcategory || "") + " " + w.clothingType));
  const bottoms = active.filter(w => /pant|trouser|jean|skirt|short|lower wear/i.test(w.category + " " + (w.subcategory || "") + " " + w.clothingType));
  const shoes = active.filter(w => /shoe|sneaker|boot|loafer|sandal|footwear/i.test(w.category + " " + (w.subcategory || "") + " " + w.clothingType));
  const underutilizedTops = tops.filter(t => (t.wearCount ?? 0) <= 2);

  // 1. Check for underutilized tops that can pair with versatile bottoms
  if (underutilizedTops.length > 0 && bottoms.length > 0) {
    const underTop = underutilizedTops[0];
    const versatileBottom = bottoms[0];
    recommendations.push({
      id: `restyle-${underTop.id}`,
      title: `Style Opportunity: Re-wear "${underTop.name}"`,
      category: "Restyling",
      type: "restyling_opportunity",
      priority: "Medium",
      reason: `You have only worn "${underTop.name}" ${underTop.wearCount ?? 0} time(s). Before buying new tops, explore fresh combinations.`,
      existingGarmentToPair: versatileBottom.name,
      suggestedAction: `Try pairing "${underTop.name}" with your "${versatileBottom.name}" for a casual or smart-casual look.`,
    });
  }

  // 2. Check for damaged garments that need repair
  const damagedItems = active.filter(w => (w.condition || "").toLowerCase().includes("repair") || (w.condition || "").toLowerCase().includes("damaged"));
  for (const dam of damagedItems.slice(0, 2)) {
    recommendations.push({
      id: `repair-${dam.id}`,
      title: `Repair Needed: "${dam.name}"`,
      category: "Maintenance",
      type: "maintenance_alert",
      priority: "High",
      reason: `Garment marked as damaged or needing repair. Mending it restores full usability for a fraction of new garment replacement cost.`,
      suggestedAction: "Schedule a repair or tailor alteration to bring this garment back into rotation.",
    });
  }

  // 3. Genuine structural gap checks
  if (shoes.length === 0) {
    recommendations.push({
      id: "gap-footwear",
      title: "Foundational Gap: Footwear Missing",
      category: "Footwear",
      type: "gap",
      priority: "High",
      reason: "No active footwear recorded in digital wardrobe. Adding versatile shoes unlocks full outfit completeness.",
      suggestedAction: "Register your everyday sneakers or classic formal shoes to complete outfit recommendations.",
    });
  }

  if (bottoms.length === 0 && tops.length > 0) {
    recommendations.push({
      id: "gap-bottoms",
      title: "Foundational Gap: Lower Wear Missing",
      category: "Bottoms",
      type: "gap",
      priority: "High",
      reason: "You have registered tops, but no trousers or jeans are recorded in your wardrobe.",
      suggestedAction: "Add your everyday jeans or trousers to enable two-piece outfit generation.",
    });
  }

  return recommendations;
}

// -------------------------------------------------------------
// MODULE 08: SUSTAINABLE OUTFIT OPPORTUNITIES
// -------------------------------------------------------------
export interface SustainableOutfitPairing {
  id: string;
  title: string;
  anchorGarment: WardrobeItem; // Underutilized item getting spotlight
  pairedGarments: WardrobeItem[]; // Familiar items to make pairing easy
  occasion: string;
  rationale: string;
  wearCountImpact: string;
}

export function generateSustainableOutfits(wardrobe: WardrobeItem[]): SustainableOutfitPairing[] {
  const active = wardrobe.filter(w => !w.isArchived && !["donated", "recycled", "discarded"].includes((w.lifecycleStatus || "").toLowerCase()));
  const underutilized = active.filter(w => (w.wearCount ?? 0) <= 2);
  const staples = active.filter(w => (w.wearCount ?? 0) >= 3);

  const pairings: SustainableOutfitPairing[] = [];

  for (const under of underutilized.slice(0, 3)) {
    const isTop = /shirt|top|tee|jacket|blazer|kurta|upper wear/i.test(under.category + " " + (under.subcategory || "") + " " + under.clothingType);
    let paired: WardrobeItem[] = [];

    if (isTop) {
      const bottom = staples.find(s => /pant|jean|trouser|skirt|lower wear/i.test(s.category + " " + (s.subcategory || "") + " " + s.clothingType)) || active.find(s => /pant|jean|trouser/i.test(s.category));
      const shoe = active.find(s => /shoe|sneaker|loafer/i.test(s.category));
      if (bottom) paired.push(bottom);
      if (shoe) paired.push(shoe);
    } else {
      const top = staples.find(s => /shirt|top|tee|jacket|blazer|upper wear/i.test(s.category + " " + (s.subcategory || "") + " " + s.clothingType)) || active.find(s => /shirt|tee|jacket/i.test(s.category));
      const shoe = active.find(s => /shoe|sneaker/i.test(s.category));
      if (top) paired.push(top);
      if (shoe) paired.push(shoe);
    }

    if (paired.length > 0) {
      pairings.push({
        id: `sust-outfit-${under.id}`,
        title: `Re-energize: ${under.name}`,
        anchorGarment: under,
        pairedGarments: paired,
        occasion: under.occasion || "Casual",
        rationale: `Pairing rarely worn "${under.name}" with reliable staple "${paired[0].name}" creates a fresh look without spending money on new clothes.`,
        wearCountImpact: `Brings "${under.name}" to ${(under.wearCount ?? 0) + 1} wears.`,
      });
    }
  }

  return pairings;
}

// -------------------------------------------------------------
// MODULE 10: EVIDENCE-BASED ENVIRONMENTAL IMPACT ESTIMATION
// -------------------------------------------------------------
export interface EnvironmentalImpactEstimation {
  hasSufficientData: boolean;
  totalGarmentsReused: number;
  totalWearsLogged: number;
  repairsCount: number;
  donationsCount: number;
  recycledCount: number;
  estimatedMetrics?: {
    co2AvoidedKg: number;
    waterSavedLiters: number;
    wasteDivertedKg: number;
  };
  assumptions: string[];
  disclaimer: string;
}

export function estimateEnvironmentalImpact(
  wardrobe: WardrobeItem[],
  usageLogs: GarmentUsageLog[],
  disposals: GarmentDisposal[]
): EnvironmentalImpactEstimation {
  const totalWears = wardrobe.reduce((sum, item) => sum + (item.wearCount ?? 0), 0);
  const repairedCount = wardrobe.filter(w => (w.lifecycleStatus || "").toLowerCase() === "needs repair" || (w.condition || "").toLowerCase().includes("repair")).length;
  const donatedCount = disposals.filter(d => d.disposalType === "donated").length;
  const recycledCount = disposals.filter(d => d.disposalType === "recycled").length;

  // Strict Data Sufficiency Guard: Require at least 5 recorded wears or disposals
  if (totalWears < 5 && disposals.length === 0) {
    return {
      hasSufficientData: false,
      totalGarmentsReused: 0,
      totalWearsLogged: totalWears,
      repairsCount: repairedCount,
      donationsCount: donatedCount,
      recycledCount: recycledCount,
      assumptions: [
        "Environmental calculations require at least 5 logged clothing wears or active maintenance/disposal records.",
      ],
      disclaimer: "More recorded usage data is required to calculate this estimate accurately.",
    };
  }

  // Documented LCA Factors (Source: WRAP UK Valuing Our Clothes / Ellen MacArthur Foundation):
  // - Extending garment life through an additional 30 wears displaces ~1 new garment purchase.
  // - Production of 1 typical cotton t-shirt/shirt generates ~7.5 kg CO2e and requires ~2,700 L water.
  // - Re-wearing and repairing garments keeps textiles in circulation.
  const equivalentGarmentsDisplaced = Math.floor(totalWears / 30) + (repairedCount * 0.5) + (donatedCount * 0.3);

  const co2AvoidedKg = Math.round(equivalentGarmentsDisplaced * 7.5 * 10) / 10;
  const waterSavedLiters = Math.round(equivalentGarmentsDisplaced * 2700);
  const wasteDivertedKg = Math.round((donatedCount + recycledCount) * 0.45 * 10) / 10; // avg garment ~450g

  return {
    hasSufficientData: true,
    totalGarmentsReused: wardrobe.filter(w => (w.wearCount ?? 0) >= 10).length,
    totalWearsLogged: totalWears,
    repairsCount: repairedCount,
    donationsCount: donatedCount,
    recycledCount: recycledCount,
    estimatedMetrics: {
      co2AvoidedKg,
      waterSavedLiters,
      wasteDivertedKg,
    },
    assumptions: [
      "Calculation based on WRAP (Waste & Resources Action Programme) clothing LCA benchmarks.",
      "Assumes 30 additional wears of existing clothing displaces the demand for 1 new garment production lifecycle.",
      "Average cotton/blend garment benchmark: 7.5 kg CO2e and 2,700 liters of water per new garment.",
      "Average textile weight estimated at 0.45 kg per displaced or donated garment.",
    ],
    disclaimer:
      "These figures represent modeled environmental estimates based on empirical textile lifecycle research. They illustrate collective conservation benefits rather than precise lab measurements.",
  };
}

// -------------------------------------------------------------
// MODULE 12: AI SUSTAINABILITY ASSISTANT DISPATCHER
// -------------------------------------------------------------
export async function consultAiSustainabilityAssistant(
  prompt: string,
  wardrobe: WardrobeItem[],
  expenses: ClothingExpense[],
  utilization: WardrobeUtilizationSummary,
  financials: FinancialOverviewSummary
): Promise<{
  replyMessage: string;
  highlightedGarments: WardrobeItem[];
  suggestedAction?: "view_underutilized" | "view_cost_per_wear" | "view_repairs" | "view_expenses";
}> {
  const p = prompt.toLowerCase();

  // 1. Rarely worn clothes
  if (p.includes("rarely wear") || p.includes("least worn") || p.includes("underutilized")) {
    const rarely = utilization.underutilized.slice(0, 4);
    if (rarely.length === 0) {
      return {
        replyMessage: "Your wardrobe is remarkably well-balanced! All of your active garments currently have regular recorded usage.",
        highlightedGarments: [],
      };
    }
    const names = rarely.map(r => `"${r.name}" (${r.wearCount} wears)`).join(", ");
    return {
      replyMessage: `You have ${utilization.underutilized.length} garments with low recorded rotation: ${names}. Re-styling these pieces with your favorite everyday staples will increase your wardrobe utilization rate (currently ${utilization.utilizationRate}%).`,
      highlightedGarments: wardrobe.filter(w => rarely.some(r => r.garmentId === w.id)),
      suggestedAction: "view_underutilized",
    };
  }

  // 2. Highest cost per wear
  if (p.includes("cost per wear") || p.includes("cpw") || p.includes("expensive per wear")) {
    const cpwList = wardrobe
      .map(w => calculateCostPerWear(w, financials.currency))
      .filter(c => c.costPerWear !== null)
      .sort((a, b) => (b.costPerWear ?? 0) - (a.costPerWear ?? 0));

    if (cpwList.length === 0) {
      return {
        replyMessage: "You haven't recorded purchase prices for your garments yet. Add prices in the Wardrobe or Cost Per Wear tab to unlock CPW tracking.",
        highlightedGarments: [],
        suggestedAction: "view_cost_per_wear",
      };
    }

    const top = cpwList.slice(0, 3);
    const topStr = top.map(t => `"${t.name}" (${t.formattedCostPerWear}, ${t.wearCount} wears)`).join(", ");
    return {
      replyMessage: `The garments with your highest Cost Per Wear are: ${topStr}. Wearing these pieces just 3–5 more times will substantially lower their per-wear expense!`,
      highlightedGarments: wardrobe.filter(w => top.some(t => t.garmentId === w.id)),
      suggestedAction: "view_cost_per_wear",
    };
  }

  // 3. Spending summary
  if (p.includes("how much did i spend") || p.includes("spending") || p.includes("expense") || p.includes("budget")) {
    return {
      replyMessage: `Your recorded clothing expenses total ${financials.currency === "INR" ? "₹" : ""}${financials.totalClothingSpending.toLocaleString()} (${financials.currency === "INR" ? "₹" : ""}${financials.totalPurchaseSpending.toLocaleString()} in purchases and ${financials.currency === "INR" ? "₹" : ""}${financials.totalMaintenanceSpending.toLocaleString()} in repairs/care). Focusing on repairing and restyling existing pieces will help protect your fashion budget.`,
      highlightedGarments: [],
      suggestedAction: "view_expenses",
    };
  }

  // 4. LLM Grounded query
  if (ENV.forgeApiKey || process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY) {
    try {
      const wardrobeContext = wardrobe.slice(0, 12).map(w => {
        const cpw = calculateCostPerWear(w, financials.currency);
        return `- ${w.name}: ${w.wearCount} wears, Price: ${w.purchasePrice || "N/A"}, CPW: ${cpw.formattedCostPerWear}, Condition: ${w.condition}`;
      }).join("\n");

      const systemPrompt = `You are the THREADSENSE AI Fashion Sustainability & Wardrobe Intelligence Assistant.
Help the user optimize their wardrobe utilization, reduce cost per wear, and avoid unnecessary clothing purchases.
- Base your answer on the user's real wardrobe data provided below.
- Keep answers concise, actionable, and encouraging (under 3-4 paragraphs).
- Philosophy: "Style More, Buy Less".

User's Real Wardrobe Sample:
Total Wardrobe: ${wardrobe.length} items
Wardrobe Utilization Rate: ${utilization.utilizationRate}%
Total Spending: ${financials.currency} ${financials.totalClothingSpending}
Garments:
${wardrobeContext}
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
          highlightedGarments: wardrobe.slice(0, 3),
        };
      }
    } catch (err) {
      console.warn("[Sustainability AI] LLM query failed, falling back to rule response:", err);
    }
  }

  return {
    replyMessage: `To boost your wardrobe sustainability, focus on wearing your ${utilization.underutilized.length} underutilized garments and keeping your current utilization rate above ${utilization.utilizationRate}%. Repairing minor flaws and washing with cold water also maximizes garment lifespan.`,
    highlightedGarments: wardrobe.slice(0, 3),
    suggestedAction: "view_underutilized",
  };
}
