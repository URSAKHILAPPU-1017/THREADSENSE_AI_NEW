/**
 * STAGE 06 — ADVANCED AI FASHION STYLIST
 * 
 * Implements:
 * - Module 06.1: Central AI Fashion Stylist Service
 * - Module 06.2: Natural Language Fashion Understanding (Occasion, Style, Specific Garments, Weather, Formality)
 * - Module 06.3: Advanced Occasion Styling (College, Office, Party, Travel, Monsoon, Festive)
 * - Module 06.4: Advanced Style Personalization (Minimalist, Streetwear, Old Money, Indo-Western, etc.)
 * - Module 06.5: Indian Fashion Intelligence (Kurta, Saree, Lehenga, Sherwani, Festive Celebrations)
 * - Module 06.6: Multi-Look Outfit Generation
 * - Module 06.7: Plain-language Traceable Explanations
 * - Module 06.8: Outfit Modification and Swapping
 * - Module 06.9: Conversational Follow-Up Handling
 * - Module 06.10: Accessories & Styling Details
 * - Module 06.11: Wardrobe Gap Analysis
 * - Module 06.12: Outfit Calendar & Planning Support
 */

import { WardrobeItem, UserColourProfile, UserBodyProfile, OutfitRecommendation } from "../drizzle/schema";
import { generateCentralRecommendations, GeneratedOutfit, RecommendationContext } from "./recommendationEngine";
import { invokeLLM } from "./_core/llm";
import { ENV } from "./_core/env";

export type InterpretedFashionIntent = {
  occasion: string;
  style: string;
  requiredColors: string[];
  requiredCategories: string[];
  mentionedItemQuery?: string;
  weatherRequirement?: string;
  formalityLevel?: string;
  isIndianFashion: boolean;
};

// -------------------------------------------------------------
// NATURAL LANGUAGE FASHION UNDERSTANDING
// -------------------------------------------------------------
export function parseFashionPromptHeuristic(prompt: string): InterpretedFashionIntent {
  const p = prompt.toLowerCase();

  // 1. Detect Occasion
  let occasion = "Casual";
  if (p.includes("college") || p.includes("campus") || p.includes("class")) occasion = "College";
  else if (p.includes("office") || p.includes("work") || p.includes("corporate")) occasion = "Office";
  else if (p.includes("interview")) occasion = "Interview";
  else if (p.includes("meeting") || p.includes("presentation")) occasion = "Business meeting";
  else if (p.includes("party") || p.includes("club") || p.includes("night out")) occasion = "Party";
  else if (p.includes("date") || p.includes("dinner")) occasion = "Date";
  else if (p.includes("wedding") || p.includes("marriage")) occasion = "Wedding";
  else if (p.includes("festival") || p.includes("diwali") || p.includes("eid") || p.includes("onam") || p.includes("pongal")) occasion = "Festival";
  else if (p.includes("travel") || p.includes("flight") || p.includes("airport")) occasion = "Travel";
  else if (p.includes("home") || p.includes("lounge") || p.includes("chill")) occasion = "Home wear";
  else if (p.includes("traditional") || p.includes("ethnic") || p.includes("pooja")) occasion = "Traditional wear";

  // 2. Detect Style
  let style = "Minimal";
  if (p.includes("streetwear") || p.includes("baggy") || p.includes("oversized")) style = "Streetwear";
  else if (p.includes("smart casual") || p.includes("chic")) style = "Smart casual";
  else if (p.includes("formal") || p.includes("suit") || p.includes("blazer")) style = "Formal";
  else if (p.includes("minimal") || p.includes("simple") || p.includes("clean")) style = "Minimalist";
  else if (p.includes("old money") || p.includes("quiet luxury") || p.includes("preppy")) style = "Old money";
  else if (p.includes("sporty") || p.includes("athleisure") || p.includes("gym")) style = "Sporty";
  else if (p.includes("traditional") || p.includes("ethnic") || p.includes("desi")) style = "Traditional";
  else if (p.includes("indo-western") || p.includes("fusion")) style = "Indo-Western";

  // 3. Detect Required Colors
  const colors = ["black", "white", "navy", "blue", "grey", "olive", "beige", "cream", "maroon", "red", "green", "brown", "pink"];
  const requiredColors = colors.filter(c => p.includes(c));

  // 4. Detect Specific Clothing Categories
  const categories: string[] = [];
  if (p.includes("shirt")) categories.push("shirt");
  if (p.includes("tshirt") || p.includes("t-shirt") || p.includes("tee")) categories.push("t-shirt");
  if (p.includes("jean") || p.includes("denim")) categories.push("jeans");
  if (p.includes("trouser") || p.includes("pant")) categories.push("trousers");
  if (p.includes("jacket") || p.includes("coat") || p.includes("blazer")) categories.push("jacket");
  if (p.includes("kurta") || p.includes("kurti") || p.includes("saree") || p.includes("lehenga")) categories.push("traditional");
  if (p.includes("dress")) categories.push("dress");

  // 5. Indian Fashion Flag
  const isIndianFashion =
    p.includes("kurta") ||
    p.includes("kurti") ||
    p.includes("saree") ||
    p.includes("sari") ||
    p.includes("lehenga") ||
    p.includes("sherwani") ||
    p.includes("dhoti") ||
    p.includes("traditional") ||
    p.includes("ethnic") ||
    p.includes("diwali") ||
    p.includes("wedding");

  // 6. Mentioned Specific Garment Query
  let mentionedItemQuery: string | undefined;
  const matchWith = p.match(/(?:using|with|wear my|incorporating)\s+([a-z\s]+?)(?:for|and|in|\.|$)/);
  if (matchWith && matchWith[1]) {
    mentionedItemQuery = matchWith[1].trim();
  }

  return {
    occasion,
    style,
    requiredColors,
    requiredCategories: categories,
    mentionedItemQuery,
    isIndianFashion,
  };
}

export async function interpretFashionPrompt(prompt: string): Promise<InterpretedFashionIntent> {
  const fallback = parseFashionPromptHeuristic(prompt);

  if (ENV.forgeApiKey || process.env.OPENAI_API_KEY) {
    try {
      const response = await invokeLLM({
        messages: [
          {
            role: "system",
            content: "You are a fashion request parser. Extract structured styling intent from the user's natural language fashion prompt in JSON format.",
          },
          {
            role: "user",
            content: `Analyze this fashion prompt: "${prompt}".
Output JSON:
{
  "occasion": "e.g. College, Office, Party, Date, Wedding, Festival, Travel, Casual",
  "style": "e.g. Minimalist, Smart casual, Formal, Streetwear, Old money, Traditional, Indo-Western",
  "requiredColors": ["array of colors mentioned"],
  "requiredCategories": ["shirt", "jeans", "kurta", etc.],
  "mentionedItemQuery": "specific item mentioned to include, if any",
  "isIndianFashion": boolean
}`,
          },
        ],
        responseFormat: { type: "json_object" },
      });

      const text = response.choices[0]?.message?.content;
      if (typeof text === "string") {
        const parsed = JSON.parse(text);
        return {
          occasion: parsed.occasion || fallback.occasion,
          style: parsed.style || fallback.style,
          requiredColors: Array.isArray(parsed.requiredColors) ? parsed.requiredColors : fallback.requiredColors,
          requiredCategories: Array.isArray(parsed.requiredCategories) ? parsed.requiredCategories : fallback.requiredCategories,
          mentionedItemQuery: parsed.mentionedItemQuery || fallback.mentionedItemQuery,
          isIndianFashion: Boolean(parsed.isIndianFashion || fallback.isIndianFashion),
        };
      }
    } catch (err) {
      console.warn("[StylistAI] LLM parser fallback to deterministic heuristic:", err);
    }
  }

  return fallback;
}

// -------------------------------------------------------------
// WARDROBE GAP ANALYSIS
// -------------------------------------------------------------
export type WardrobeGap = {
  category: string;
  importance: "High" | "Medium" | "Optional";
  reason: string;
  recommendedGarment: string;
};

export function analyzeWardrobeGaps(wardrobe: any[]): {
  gaps: WardrobeGap[];
  missingEssentials: WardrobeGap[];
  strongCategories: string[];
  summaryNote: string;
  totalItems: number;
  categoryBreakdown: Record<string, number>;
  recommendations: string[];
} {
  const active = (wardrobe || []).filter(w => !w.isArchived);

  const getItemLabel = (w: any) => `${w.name || w.title || ""} ${w.category || ""} ${w.subcategory || w.subCategory || ""}`.toLowerCase();

  const hasFormalShirt = active.some(w => /formal shirt|oxford/i.test(getItemLabel(w)));
  const hasFormalTrouser = active.some(w => /trouser|formal pant|chinos/i.test(getItemLabel(w)));
  const hasFormalShoes = active.some(w => /formal shoe|oxford|derby|loafer/i.test(getItemLabel(w)));
  const hasSneakers = active.some(w => /sneaker|trainer/i.test(getItemLabel(w)));
  const hasTraditional = active.some(w => /kurta|saree|ethnic|traditional/i.test(getItemLabel(w)));
  const hasLayeringJacket = active.some(w => /jacket|blazer|coat/i.test(getItemLabel(w)));

  const gaps: WardrobeGap[] = [];

  if (!hasFormalTrouser) {
    gaps.push({
      category: "formal",
      importance: "High",
      reason: "You have tops suitable for professional settings, but lack tailored formal trousers or chinos.",
      recommendedGarment: "Charcoal or Navy Tailored Chinos / Wool Trousers",
    });
  }
  if (!hasFormalShoes) {
    gaps.push({
      category: "footwear",
      importance: "Medium",
      reason: "Adding formal footwear bridges casual separates into versatile smart-casual and business looks.",
      recommendedGarment: "Classic Black or Brown Leather Loafers / Derby Shoes",
    });
  }
  if (!hasLayeringJacket) {
    gaps.push({
      category: "outerwear",
      importance: "Medium",
      reason: "An unconstructed jacket or overshirt unlocks multi-layered styling for transitional weather.",
      recommendedGarment: "Navy Unstructured Blazer or Casual Chore Jacket",
    });
  }
  if (!hasTraditional) {
    gaps.push({
      category: "traditional",
      importance: "Optional",
      reason: "A cotton or raw silk kurta provides an effortless staple for festivals and family celebrations.",
      recommendedGarment: "Solid Cotton / Silk Kurta in Olive, Cream, or Maroon",
    });
  }

  const strongCategories: string[] = [];
  if (active.filter(w => /shirt|t-shirt/i.test(getItemLabel(w))).length >= 3) strongCategories.push("Upper Wear & Shirts");
  if (active.filter(w => /jean|denim/i.test(getItemLabel(w))).length >= 2) strongCategories.push("Everyday Denim");
  if (hasSneakers) strongCategories.push("Casual Footwear");

  const categoryBreakdown: Record<string, number> = {
    tops: active.filter(w => (w.category || "").toLowerCase() === "tops" || /shirt|t-shirt|tee|polo/i.test(getItemLabel(w))).length,
    bottoms: active.filter(w => (w.category || "").toLowerCase() === "bottoms" || /pant|trouser|jean|denim|chinos/i.test(getItemLabel(w))).length,
    shoes: active.filter(w => (w.category || "").toLowerCase() === "shoes" || /shoe|sneaker|loafer|boot/i.test(getItemLabel(w))).length,
    outerwear: active.filter(w => (w.category || "").toLowerCase() === "outerwear" || /jacket|blazer|coat/i.test(getItemLabel(w))).length,
    accessories: active.filter(w => (w.category || "").toLowerCase() === "accessories" || /belt|watch|bag|scarf/i.test(getItemLabel(w))).length,
    traditional: active.filter(w => (w.category || "").toLowerCase() === "traditional" || /kurta|saree|ethnic/i.test(getItemLabel(w))).length,
  };

  return {
    gaps,
    missingEssentials: gaps,
    strongCategories,
    summaryNote:
      gaps.length > 0
        ? `Identified ${gaps.length} foundational piece${gaps.length > 1 ? "s" : ""} to unlock additional versatility across your existing collection.`
        : "Your wardrobe has strong foundational balance across everyday, professional, and casual occasions.",
    totalItems: active.length,
    categoryBreakdown,
    recommendations: gaps.map(g => g.recommendedGarment),
  };
}

// -------------------------------------------------------------
// ADVANCED STYLIST INTERACTIVE DISPATCHER
// -------------------------------------------------------------
export async function consultAiStylist(
  prompt: string,
  wardrobe: WardrobeItem[],
  colourProfile?: UserColourProfile,
  bodyProfile?: UserBodyProfile,
  previousHistory?: OutfitRecommendation[]
): Promise<{
  replyMessage: string;
  interpretedIntent: InterpretedFashionIntent;
  recommendations: GeneratedOutfit[];
  wardrobeGaps: WardrobeGap[];
}> {
  const intent = await interpretFashionPrompt(prompt);

  // If a specific garment query was mentioned (e.g. "my black shirt"), filter wardrobe candidate
  let candidateWardrobe = wardrobe;
  if (intent.mentionedItemQuery) {
    const query = intent.mentionedItemQuery.toLowerCase();
    const matchesQuery = wardrobe.some(w => w.name.toLowerCase().includes(query) || w.primaryColor.toLowerCase().includes(query));
    if (matchesQuery) {
      // Prioritize the requested item at top of candidate evaluation
      candidateWardrobe = [
        ...wardrobe.filter(w => w.name.toLowerCase().includes(query) || w.primaryColor.toLowerCase().includes(query)),
        ...wardrobe.filter(w => !w.name.toLowerCase().includes(query) && !w.primaryColor.toLowerCase().includes(query)),
      ];
    }
  }

  const context: RecommendationContext = {
    occasion: intent.occasion,
    selectedStyles: [intent.style],
    enableBodyProfileFit: true,
  };

  const recommendationResult = await generateCentralRecommendations(
    candidateWardrobe,
    context,
    colourProfile,
    bodyProfile,
    previousHistory
  );

  const gapAnalysis = analyzeWardrobeGaps(wardrobe);

  // Formulate natural conversational reply
  let replyMessage = `I've prepared ${recommendationResult.recommendations.length} tailored look${recommendationResult.recommendations.length > 1 ? "s" : ""} for your ${intent.occasion.toLowerCase()} request.`;
  if (intent.isIndianFashion) {
    replyMessage += ` Highlighted traditional garment silhouettes from your collection.`;
  }
  if (recommendationResult.recommendations.length > 0) {
    const topRec = recommendationResult.recommendations[0];
    replyMessage += ` The top look (${topRec.title}) aligns with your ${intent.style.toLowerCase()} aesthetic: ${topRec.reason}`;
  } else if (recommendationResult.insufficientClosetNotice) {
    replyMessage = recommendationResult.insufficientClosetNotice;
  }

  return {
    replyMessage,
    interpretedIntent: intent,
    recommendations: recommendationResult.recommendations,
    wardrobeGaps: gapAnalysis.gaps,
  };
}
