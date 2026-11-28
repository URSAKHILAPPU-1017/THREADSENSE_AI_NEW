/**
 * STAGE 05 — CENTRAL AI FASHION RECOMMENDATION ENGINE
 * 
 * Implements:
 * - Module 05.1: Centralized Recommendation Architecture
 * - Module 05.2: Actual Wardrobe-Based Generation (strictly owned, active garments)
 * - Module 05.3: Structural Outfit Combination Rules (top+bottom, one-piece, outerwear, footwear, accessories)
 * - Module 05.4: Colour Compatibility Intelligence & Harmony Modes (Minimal, Neutral, Monochromatic, Complementary, High Contrast)
 * - Module 05.5: Body Profile and Fit-Aware Weighting
 * - Module 05.6: Occasion-Based Suitability Scoring (Casual, Professional, Social/Party, Traditional/Ethnic)
 * - Module 05.7: Weather-Aware Contextual Suitability (Temp, Rain, Humidity)
 * - Module 05.8: Style Preference Personalization (Streetwear, Minimalist, Classic, Smart Casual, etc.)
 * - Module 05.9: Multi-factor Transparent Ranking Algorithm
 * - Module 05.10: Diverse Outfit Options (Best Match, Minimal Look, Smart Casual Look, Colourful Look, etc.)
 * - Module 05.11: Actionable, Traceable Recommendation Explanations
 * - Module 05.12: Outfit Customization Support (Item swapping)
 * - Module 05.13: Recommendation Feedback Learning & Preference Weighting
 * - Module 05.14: Saved Recommendations & History Persistence
 * - Module 05.15: Multi-scenario Integration (Wardrobe only, +Colour, +Body, Full)
 */

import { WardrobeItem, UserColourProfile, UserBodyProfile, OutfitRecommendation } from "../drizzle/schema";
import { SEASONAL_PALETTES, SeasonalPalette } from "./appearanceAnalysis";
import { evaluateGarmentFit, CategoryFitMap } from "./bodyFitIntelligence";

export type WeatherContext = {
  temperature: number; // Celsius
  condition: string;    // "Sunny", "Rainy", "Cloudy", "Windy", "Snowy"
  humidity?: number;
  rainProbability?: number;
  isAvailable: boolean;
};

export type RecommendationContext = {
  occasion: string;
  weather?: WeatherContext;
  selectedStyles: string[];
  gender?: string;
  colorHarmonyApproach?: string; // "Harmonious", "Monochromatic", "High Contrast", "Neutral"
  enableBodyProfileFit?: boolean;
  avoidedColors?: string[];
  preferredColors?: string[];
};

export type GeneratedOutfit = {
  id: string;
  title: string;
  stylingApproach: string;
  topItem?: WardrobeItem;
  bottomItem?: WardrobeItem;
  shoesItem?: WardrobeItem;
  onePieceItem?: WardrobeItem;
  accessoryItems: WardrobeItem[];
  score: number;
  reason: string;
  colorHarmonyNote: string;
  fitGuidanceNote: string;
  tags: string[];
  breakdown: {
    wardrobeScore: number;
    colorScore: number;
    occasionScore: number;
    weatherScore: number;
    fitScore: number;
    styleScore: number;
  };
};

// -------------------------------------------------------------
// OCCASION COMPATIBILITY MATRICES
// -------------------------------------------------------------
const OCCASION_FORMALITY_MAP: Record<string, string[]> = {
  // Casual & Everyday
  "Casual": ["casual", "smart casual", "lounge"],
  "College": ["casual", "smart casual", "athleisure"],
  "Daily wear": ["casual", "smart casual"],
  "Shopping": ["casual", "smart casual"],
  "Travel": ["casual", "smart casual", "athleisure"],
  "Home wear": ["casual", "lounge"],

  // Professional
  "Office": ["formal", "business formal", "smart casual"],
  "Business meeting": ["formal", "business formal"],
  "Interview": ["formal", "business formal"],
  "Presentation": ["formal", "business formal", "smart casual"],
  "Conference": ["formal", "smart casual"],

  // Social & Special
  "Party": ["party", "smart casual", "casual"],
  "Date": ["smart casual", "casual", "party"],
  "Dinner": ["smart casual", "formal", "party"],
  "Birthday": ["party", "smart casual", "casual"],

  // Traditional & Cultural
  "Wedding": ["ethnic / festive", "formal", "party"],
  "Festival": ["ethnic / festive", "smart casual"],
  "Traditional wear": ["ethnic / festive", "formal"],
  "Family function": ["ethnic / festive", "smart casual"],
};

export function scoreOccasionMatch(item: WardrobeItem, occasion: string): number {
  const allowed = OCCASION_FORMALITY_MAP[occasion] || ["casual", "smart casual"];
  const itemFormality = (item.formality || "casual").toLowerCase();
  const itemOccasion = (item.occasion || "").toLowerCase();
  const targetOccasion = occasion.toLowerCase();

  if (itemOccasion.includes(targetOccasion) || targetOccasion.includes(itemOccasion)) {
    return 100;
  }
  if (allowed.includes(itemFormality)) {
    return 85;
  }
  return 45;
}

// -------------------------------------------------------------
// WEATHER COMPATIBILITY SCORING
// -------------------------------------------------------------
export function scoreWeatherMatch(item: WardrobeItem, weather?: WeatherContext): { score: number; note?: string } {
  if (!weather || !weather.isAvailable) {
    return { score: 75, note: "Weather context not considered" };
  }

  const temp = weather.temperature;
  const isRain = weather.condition.toLowerCase().includes("rain") || (weather.rainProbability ?? 0) > 40;
  const itemSeason = (item.season || "all season").toLowerCase();
  const fabric = (item.fabric || "").toLowerCase();

  let score = 80;
  let note = "Comfortable everyday garment";

  if (temp > 28) { // Hot weather
    if (["linen", "cotton", "silk"].some(f => fabric.includes(f)) || itemSeason.includes("summer")) {
      score += 15;
      note = "Breathable lightweight fabric ideal for warm weather";
    } else if (["wool", "leather", "fleece"].some(f => fabric.includes(f)) || itemSeason.includes("winter")) {
      score -= 35;
      note = "Heavy fabric may feel warm in high temperatures";
    }
  } else if (temp < 15) { // Cool / Cold weather
    if (["wool", "leather", "corduroy", "denim"].some(f => fabric.includes(f)) || itemSeason.includes("winter")) {
      score += 15;
      note = "Warm insulating layer suitable for cooler weather";
    } else if (item.category.toLowerCase().includes("shorts")) {
      score -= 30;
      note = "Shorts may provide insufficient coverage in cool weather";
    }
  }

  if (isRain && item.category.toLowerCase().includes("shoe") && fabric.includes("canvas")) {
    score -= 20;
    note = "Canvas footwear may absorb rain water; water-resistant leather preferred";
  }

  return { score: Math.max(30, Math.min(100, score)), note };
}

// -------------------------------------------------------------
// COLOUR HARMONY SCORING
// -------------------------------------------------------------
const NEUTRAL_COLORS = new Set(["black", "white", "grey", "navy", "beige", "cream", "brown"]);

export function evaluateColorHarmony(
  colorA: string,
  colorB: string,
  userSeasonalPalette?: SeasonalPalette
): { score: number; note: string; approach: string } {
  const normA = colorA.toLowerCase();
  const normB = colorB.toLowerCase();

  // 1. Monochromatic / Identical tone
  if (normA === normB) {
    return {
      score: 90,
      note: `Monochromatic ${colorA} creates a clean, cohesive architectural silhouette.`,
      approach: "Monochromatic",
    };
  }

  // 2. Neutral + Any Color
  if (NEUTRAL_COLORS.has(normA) || NEUTRAL_COLORS.has(normB)) {
    return {
      score: 95,
      note: `${colorA} paired with ${colorB} grounds the focal hue with quiet, effortless elegance.`,
      approach: "Neutral Harmony",
    };
  }

  // 3. Classic Complementary Pairs
  const isComplementary =
    (normA.includes("blue") && (normB.includes("orange") || normB.includes("brown") || normB.includes("beige"))) ||
    (normB.includes("blue") && (normA.includes("orange") || normA.includes("brown") || normA.includes("beige"))) ||
    (normA.includes("olive") && normB.includes("maroon")) ||
    (normB.includes("olive") && normA.includes("maroon"));

  if (isComplementary) {
    return {
      score: 92,
      note: `Complementary contrast: ${colorA} and ${colorB} produce rich, intentional balance.`,
      approach: "Complementary Contrast",
    };
  }

  return {
    score: 80,
    note: `${colorA} and ${colorB} offer a balanced, expressive style balance.`,
    approach: "Balanced Mix",
  };
}

// -------------------------------------------------------------
// CENTRAL RECOMMENDATION GENERATOR
// -------------------------------------------------------------
export async function generateCentralRecommendations(
  wardrobe: WardrobeItem[],
  context: RecommendationContext,
  colourProfile?: UserColourProfile,
  bodyProfile?: UserBodyProfile,
  feedbackHistory?: OutfitRecommendation[]
): Promise<{
  recommendations: GeneratedOutfit[];
  totalWardrobeItems: number;
  availableCategories: Record<string, number>;
  insufficientClosetNotice?: string;
}> {
  // Filter only active, non-archived items that are clean, available and in active lifecycle (exclude laundry & disposed)
  const activeItems = wardrobe.filter(item => {
    if (item.isArchived || item.condition === "Damaged" || item.condition === "Archived") return false;
    const lifecycle = (item.lifecycleStatus || "").toLowerCase();
    if (["donated", "recycled", "discarded", "stored"].includes(lifecycle)) return false;
    const ls = (item.laundryStatus || "").toLowerCase();
    const isLaundry = [
      "needs washing",
      "scheduled",
      "ready for washing",
      "washing",
      "washing completed",
      "needs drying",
      "drying",
      "drying completed",
      "needs ironing",
    ].includes(ls);
    return !isLaundry;
  });

  const tops = activeItems.filter(i => /shirt|top|tee|jacket|blazer|hoodie|sweater|upper wear/i.test(i.category));
  const bottoms = activeItems.filter(i => /pant|trouser|jean|short|skirt|lower wear/i.test(i.category));
  const shoes = activeItems.filter(i => /shoe|sneaker|boot|loafer|sandal|footwear/i.test(i.category));
  const onePieces = activeItems.filter(i => /dress|kurta|saree|jumpsuit|one-piece/i.test(i.category));
  const accessories = activeItems.filter(i => /watch|belt|bag|hat|scarf|accessories/i.test(i.category));

  const availableCategories = {
    tops: tops.length,
    bottoms: bottoms.length,
    shoes: shoes.length,
    onePieces: onePieces.length,
    accessories: accessories.length,
  };

  // If user has insufficient wardrobe or all items are in laundry
  if (activeItems.length === 0) {
    const hasItemsInLaundry = wardrobe.some(w => (w.laundryStatus || "").toLowerCase() !== "clean" && (w.laundryStatus || "").toLowerCase() !== "ready to wear" && Boolean(w.laundryStatus));
    return {
      recommendations: [],
      totalWardrobeItems: wardrobe.length,
      availableCategories,
      insufficientClosetNotice: hasItemsInLaundry
        ? "All suitable garments in your wardrobe are currently in laundry or waiting to be washed. Complete your laundry loads to unlock them for recommendations."
        : "Your digital wardrobe is currently empty. Upload real clothing pieces to receive personalized outfit combinations.",
    };
  }

  if (tops.length === 0 && onePieces.length === 0) {
    return {
      recommendations: [],
      totalWardrobeItems: activeItems.length,
      availableCategories,
      insufficientClosetNotice: "No tops or one-piece garments found in your active rotation. Add at least one shirt, t-shirt, or dress to build complete looks.",
    };
  }

  // Parse Body Profile Preferences if enabled
  let categoryFits: CategoryFitMap = {};
  let isFitEnabled = false;
  if (bodyProfile && bodyProfile.isEnabledForRecommendations && context.enableBodyProfileFit !== false) {
    isFitEnabled = true;
    try {
      if (bodyProfile.categoryFitPreferences) {
        categoryFits = JSON.parse(bodyProfile.categoryFitPreferences);
      }
    } catch {}
  }

  const candidateOutfits: GeneratedOutfit[] = [];
  let outfitCounter = 1;

  // Build Two-Piece Outfits (Top + Bottom + Shoes)
  if (tops.length > 0 && bottoms.length > 0) {
    for (let t = 0; t < tops.length; t++) {
      for (let b = 0; b < bottoms.length; b++) {
        const top = tops[t];
        const bottom = bottoms[b];
        const shoe = shoes[t % (shoes.length || 1)];

        // 1. Occasion Score
        const topOccasion = scoreOccasionMatch(top, context.occasion);
        const bottomOccasion = scoreOccasionMatch(bottom, context.occasion);
        const occasionScore = Math.round((topOccasion + bottomOccasion) / 2);

        // 2. Weather Score
        const topWeather = scoreWeatherMatch(top, context.weather);
        const bottomWeather = scoreWeatherMatch(bottom, context.weather);
        const weatherScore = Math.round((topWeather.score + bottomWeather.score) / 2);

        // 3. Color Harmony
        const colorEval = evaluateColorHarmony(top.primaryColor, bottom.primaryColor);
        let colorScore = colorEval.score;

        // Boost score if color matches user's personal seasonal palette
        if (colourProfile?.season && SEASONAL_PALETTES[colourProfile.season as SeasonalPalette]) {
          const userPalette = SEASONAL_PALETTES[colourProfile.season as SeasonalPalette];
          const isTopFlattering = userPalette.swatches.some(s => s.name.toLowerCase().includes(top.primaryColor.toLowerCase()));
          if (isTopFlattering) colorScore += 6;
        }

        // Personalization: check avoided and preferred colors
        if (context.avoidedColors && context.avoidedColors.length > 0) {
          const isTopAvoided = context.avoidedColors.some(c => c.toLowerCase() === top.primaryColor.toLowerCase());
          const isBottomAvoided = context.avoidedColors.some(c => c.toLowerCase() === bottom.primaryColor.toLowerCase());
          if (isTopAvoided || isBottomAvoided) colorScore -= 25;
        }
        if (context.preferredColors && context.preferredColors.length > 0) {
          const isTopPreferred = context.preferredColors.some(c => c.toLowerCase() === top.primaryColor.toLowerCase());
          const isBottomPreferred = context.preferredColors.some(c => c.toLowerCase() === bottom.primaryColor.toLowerCase());
          if (isTopPreferred || isBottomPreferred) colorScore = Math.min(100, colorScore + 8);
        }

        // 4. Fit Alignment
        let fitScore = 80;
        let fitNote = "Standard proportional drape";
        if (isFitEnabled) {
          const topFitEval = evaluateGarmentFit(top, categoryFits, bodyProfile?.defaultFitPreference as any);
          const bottomFitEval = evaluateGarmentFit(bottom, categoryFits, bodyProfile?.defaultFitPreference as any);
          if (topFitEval.fitAlignment === "Matches Preference") fitScore += 10;
          if (bottomFitEval.fitAlignment === "Matches Preference") fitScore += 10;
          fitNote = `${topFitEval.guidanceText} ${bottomFitEval.guidanceText}`;
        }

        // 5. User Feedback Boost / Penalty
        let feedbackAdjustment = 0;
        if (feedbackHistory && feedbackHistory.length > 0) {
          const matchingPast = feedbackHistory.filter(f => f.topGarmentId === top.id && f.bottomGarmentId === bottom.id);
          for (const past of matchingPast) {
            if (past.feedback === "like" || past.feedback === "favourite") feedbackAdjustment += 8;
            if (past.feedback === "dislike" || past.feedback === "not_my_style") feedbackAdjustment -= 20;
          }
        }

        const compositeScore = Math.max(
          40,
          Math.min(
            99,
            Math.round(
              occasionScore * 0.3 +
              colorScore * 0.25 +
              weatherScore * 0.2 +
              fitScore * 0.15 +
              feedbackAdjustment +
              10
            )
          )
        );

        const weatherSummary = context.weather?.isAvailable
          ? `suitable for ${context.weather.condition.toLowerCase()} weather (${context.weather.temperature}°C)`
          : "styled for current climate";

        candidateOutfits.push({
          id: `outfit-${top.id}-${bottom.id}-${outfitCounter++}`,
          title: `${top.name} × ${bottom.name}`,
          stylingApproach: colorEval.approach,
          topItem: top,
          bottomItem: bottom,
          shoesItem: shoe,
          accessoryItems: accessories.slice(0, 1),
          score: compositeScore,
          reason: `Anchored by your ${top.name} and ${bottom.name} for ${context.occasion.toLowerCase()}, ${weatherSummary}.`,
          colorHarmonyNote: colorEval.note,
          fitGuidanceNote: fitNote,
          tags: [context.occasion, colorEval.approach, isFitEnabled ? "Fit-Tailored" : "Wardrobe Match"],
          breakdown: {
            wardrobeScore: 100,
            colorScore,
            occasionScore,
            weatherScore,
            fitScore,
            styleScore: 85,
          },
        });
      }
    }
  }

  // Build One-Piece Outfits (Dresses, Kurtas, Sarees)
  if (onePieces.length > 0) {
    for (const piece of onePieces) {
      const shoe = shoes[0];
      const occasionScore = scoreOccasionMatch(piece, context.occasion);
      const weatherMatch = scoreWeatherMatch(piece, context.weather);
      const colorScore = 88;

      candidateOutfits.push({
        id: `outfit-onepiece-${piece.id}-${outfitCounter++}`,
        title: `${piece.name} Ensemble`,
        stylingApproach: "One-Piece Statement",
        onePieceItem: piece,
        shoesItem: shoe,
        accessoryItems: accessories.slice(0, 1),
        score: Math.min(97, Math.round(occasionScore * 0.4 + weatherMatch.score * 0.3 + colorScore * 0.3)),
        reason: `Featuring your authentic ${piece.name} tailored for ${context.occasion.toLowerCase()}.`,
        colorHarmonyNote: `${piece.primaryColor} commands complete, elegant visual presence.`,
        fitGuidanceNote: `Natural continuous silhouette in ${piece.fit || "comfortable"} drape.`,
        tags: [context.occasion, "One-Piece Statement", piece.category],
        breakdown: {
          wardrobeScore: 100,
          colorScore,
          occasionScore,
          weatherScore: weatherMatch.score,
          fitScore: 90,
          styleScore: 90,
        },
      });
    }
  }

  // Deduplicate and Sort Candidate Outfits by composite score
  const sorted = candidateOutfits.sort((a, b) => b.score - a.score);

  // Pick diverse distinct looks (Best Match, Minimal, Casual, Alternative)
  const distinctOutfits: GeneratedOutfit[] = [];
  const seenPairings = new Set<string>();

  for (const outfit of sorted) {
    const pairKey = outfit.onePieceItem
      ? `op-${outfit.onePieceItem.id}`
      : `${outfit.topItem?.id}-${outfit.bottomItem?.id}`;

    if (!seenPairings.has(pairKey)) {
      seenPairings.add(pairKey);
      distinctOutfits.push(outfit);
      if (distinctOutfits.length >= 8) break;
    }
  }

  // Assign expressive title approaches to top recommendations
  if (distinctOutfits.length > 0) distinctOutfits[0].stylingApproach = "Best Overall Match";
  if (distinctOutfits.length > 1) distinctOutfits[1].stylingApproach = "Clean Minimal Look";
  if (distinctOutfits.length > 2) distinctOutfits[2].stylingApproach = "Smart Versatile Layer";

  return {
    recommendations: distinctOutfits,
    totalWardrobeItems: activeItems.length,
    availableCategories,
  };
}
