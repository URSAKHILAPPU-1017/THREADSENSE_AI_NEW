export type RefinementGender = "Male" | "Female" | "Other / Prefer not to say";

export const CLOTHING_HIERARCHY = {
  "Upper Wear": [
    "T-shirts",
    "Shirts",
    "Polo shirts",
    "Tops",
    "Blouses",
    "Sweaters",
    "Hoodies",
    "Sweatshirts",
    "Jackets",
    "Blazers",
    "Coats",
    "Cardigans",
  ],
  "Lower Wear": [
    "Jeans",
    "Trousers",
    "Formal pants",
    "Casual pants",
    "Shorts",
    "Skirts",
    "Leggings",
    "Joggers",
  ],
  "One-Piece Clothing": [
    "Dresses",
    "Jumpsuits",
    "Rompers",
    "Gowns",
  ],
  "Indian and Traditional Clothing": [
    "Kurta",
    "Kurti",
    "Salwar",
    "Churidar",
    "Saree",
    "Lehenga",
    "Sherwani",
    "Dhoti",
    "Ethnic jackets",
    "Traditional sets",
  ],
  "Footwear": [
    "Sneakers",
    "Formal shoes",
    "Casual shoes",
    "Sandals",
    "Slippers",
    "Boots",
    "Heels",
    "Sports shoes",
  ],
  "Accessories": [
    "Watches",
    "Belts",
    "Bags",
    "Handbags",
    "Sunglasses",
    "Caps",
    "Hats",
    "Scarves",
    "Jewellery",
  ],
} as const;

export type MainCategory = keyof typeof CLOTHING_HIERARCHY;

export const STANDARD_COLORS = [
  { name: "Black", hex: "#181820", tone: "black" },
  { name: "White", hex: "#f8fafc", tone: "white" },
  { name: "Grey", hex: "#64748b", tone: "charcoal" },
  { name: "Red", hex: "#dc2626", tone: "oxblood" },
  { name: "Blue", hex: "#2563eb", tone: "navy" },
  { name: "Navy", hex: "#1e3a8a", tone: "navy" },
  { name: "Green", hex: "#16a34a", tone: "olive" },
  { name: "Yellow", hex: "#eab308", tone: "beige" },
  { name: "Orange", hex: "#f97316", tone: "oxblood" },
  { name: "Pink", hex: "#ec4899", tone: "rose" },
  { name: "Purple", hex: "#9333ea", tone: "rose" },
  { name: "Brown", hex: "#78350f", tone: "beige" },
  { name: "Beige", hex: "#d6c7a1", tone: "beige" },
  { name: "Cream", hex: "#fef3c7", tone: "white" },
  { name: "Maroon", hex: "#831843", tone: "oxblood" },
  { name: "Olive", hex: "#4d7c0f", tone: "olive" },
  { name: "Multicolour", hex: "#6366f1", tone: "navy" },
] as const;

export const CLOTHING_CONDITIONS = [
  "New",
  "Excellent",
  "Good",
  "Needs washing",
  "Needs ironing",
  "Needs repair",
  "Damaged",
  "Ready for donation",
  "Archived",
] as const;

export type ClothingCondition = (typeof CLOTHING_CONDITIONS)[number];

export const SEASONS = [
  "All-Season",
  "Summer",
  "Winter",
  "Monsoon",
  "Spring",
  "Autumn",
] as const;

export const FORMALITIES = [
  "Casual",
  "Smart Casual",
  "Business Casual",
  "Formal / Black Tie",
  "Traditional / Festive",
  "Athletic / Sportswear",
  "Lounge / Sleepwear",
] as const;

export type DuplicateMatch<T> = {
  item: T;
  score: number;
  reason: string;
};

export function findPotentialDuplicates<T extends { id?: string; name: string; category: string; subcategory?: string | null; primaryColor: string; pattern?: string | null; fabric?: string | null }>(
  newItem: { name?: string; category?: string; subcategory?: string; primaryColor?: string; pattern?: string; fabric?: string },
  existingItems: T[],
  minScore: number = 60
): DuplicateMatch<T>[] {
  const norm = (s?: string | null) => (s || "").trim().toLowerCase();
  const results: DuplicateMatch<T>[] = [];

  for (const item of existingItems) {
    let score = 0;
    const reasons: string[] = [];

    // Exact or close name match
    if (newItem.name && norm(item.name) === norm(newItem.name)) {
      score += 40;
      reasons.push("Identical garment name");
    } else if (newItem.name && (norm(item.name).includes(norm(newItem.name)) || norm(newItem.name).includes(norm(item.name)))) {
      score += 20;
      reasons.push("Similar garment name");
    }

    // Category match
    const newCat = norm(newItem.category);
    const itemCat = norm(item.category);
    if (newCat && itemCat) {
      if (newCat === itemCat || newCat.includes(itemCat) || itemCat.includes(newCat)) {
        score += 30;
        reasons.push("Same category");
      }
    }

    // Subcategory match
    const newSub = norm(newItem.subcategory);
    const itemSub = norm(item.subcategory);
    if (newSub && itemSub && newSub === itemSub) {
      score += 20;
      reasons.push("Same subcategory");
    }

    // Primary color match
    const newColor = norm(newItem.primaryColor);
    const itemColor = norm(item.primaryColor);
    if (newColor && itemColor && newColor === itemColor) {
      score += 25;
      reasons.push("Matching primary colour");
    }

    // Pattern match
    const newPat = norm(newItem.pattern);
    const itemPat = norm(item.pattern);
    if (newPat && itemPat && newPat === itemPat) {
      score += 15;
      reasons.push("Matching pattern");
    }

    // Fabric match
    const newFab = norm(newItem.fabric);
    const itemFab = norm(item.fabric);
    if (newFab && itemFab && (newFab.includes(itemFab) || itemFab.includes(newFab))) {
      score += 10;
      reasons.push("Matching fabric");
    }

    const finalScore = Math.min(100, score);
    if (finalScore >= minScore) {
      results.push({
        item,
        score: finalScore,
        reason: reasons.join(", "),
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

export type LowConfidenceGarment = {
  id: string;
  name: string;
  category: string;
  color: string;
  pattern: string;
  fit: string;
  style: string;
  tone: string;
  confidence: number;
  material: string;
  sleeve: string;
};

export type InventoryGarment = {
  id: string;
  name: string;
  category: string;
  color: string;
  fit?: string;
  style?: string;
  tone?: string;
  confidence?: number;
  imageUrl?: string;
  referenceImage?: string;
};

export type InventoryLook = {
  id: string;
  title: string;
  top: string;
  bottom: string;
  shoes: string;
  topColor: string;
  bottomColor: string;
  accent: string;
  occasion: string;
  score: number;
  reason: string;
  tags: string[];
  colorNote: string;
  gender: RefinementGender | "All";
  topImageUrl?: string;
  bottomImageUrl?: string;
  shoesImageUrl?: string;
  isOnePiece?: boolean;
};

export function getModelProfile(gender: RefinementGender) {
  if (gender === "Male") return { key: "male", label: "Male presentation", silhouette: "natural-shoulder" as const };
  if (gender === "Female") return { key: "female", label: "Female presentation", silhouette: "soft-shoulder" as const };
  return { key: "neutral", label: "Neutral presentation", silhouette: "neutral-fit" as const };
}

/**
 * Local fallback used when a real CV adapter is unavailable. It deliberately
 * creates separate broad records with low confidence so the UI can ask the
 * user to review attributes instead of silently hallucinating details.
 */
export function createLowConfidenceGarments(stamp: number): LowConfidenceGarment[] {
  return [
    { id: `upload-${stamp}-1`, name: "Detected top", category: "T-shirt", color: "Color needs review", pattern: "Broad classification", fit: "To be confirmed", style: "To be confirmed", tone: "upload", confidence: 58, material: "Not enough evidence", sleeve: "Not enough evidence" },
    { id: `upload-${stamp}-2`, name: "Detected bottom", category: "Trousers", color: "Color needs review", pattern: "Broad classification", fit: "To be confirmed", style: "To be confirmed", tone: "charcoal", confidence: 52, material: "Not enough evidence", sleeve: "Not applicable" },
    { id: `upload-${stamp}-3`, name: "Detected outer layer", category: "Jacket", color: "Color needs review", pattern: "Broad classification", fit: "To be confirmed", style: "To be confirmed", tone: "oxblood", confidence: 47, material: "Not enough evidence", sleeve: "Not enough evidence" },
  ];
}

export function buildInventoryLooks(
  garments: InventoryGarment[],
  occasion: string,
  weather: string,
  temperature: number,
  fit: string,
  styles: string[],
  gender: RefinementGender
): InventoryLook[] {
  if (!garments.length) return [];

  const tops = garments.filter(item =>
    ["shirt", "t-shirt", "tee", "top", "jacket", "outerwear", "hoodie", "overshirt", "polo", "sweater"].includes(
      item.category.toLowerCase()
    )
  );
  const bottoms = garments.filter(item =>
    ["trousers", "jeans", "shorts", "pants", "pant", "skirt", "chino", "denim"].includes(
      item.category.toLowerCase()
    )
  );
  const shoes = garments.filter(item =>
    ["shoes", "sneakers", "boots", "loafers", "sandals", "footwear"].includes(
      item.category.toLowerCase()
    )
  );
  const onePieces = garments.filter(item =>
    ["dress", "kurta", "kurti", "saree", "sari", "jumpsuit", "gown"].includes(
      item.category.toLowerCase()
    )
  );

  const selectedStyle = styles[0] ?? "Personal style";
  const getImage = (item?: InventoryGarment) => item?.imageUrl || item?.referenceImage || undefined;

  // Case 1: Standard wardrobe with tops, bottoms, and footwear
  if (tops.length && bottoms.length && shoes.length) {
    return Array.from({ length: 8 }, (_, index) => {
      const top = tops[index % tops.length];
      const bottom = bottoms[index % bottoms.length];
      const shoe = shoes[index % shoes.length];
      const topFit = top.fit ?? "Regular";
      const topStyle = top.style ?? "Minimal";
      const confidence =
        [top, bottom, shoe].reduce((sum, item) => {
          const confidenceValue = (item as InventoryGarment & { confidence?: number }).confidence;
          return sum + (typeof confidenceValue === "number" ? confidenceValue : 100);
        }, 0) / 3;
      const score = Math.round(
        Math.min(
          98,
          78 +
            confidence * 0.16 +
            (topFit.toLowerCase() === fit.toLowerCase() ? 5 : 0) +
            (topStyle.toLowerCase() === selectedStyle.toLowerCase() ? 4 : 0)
        )
      );
      return {
        id: `inventory-look-${index + 1}`,
        title: `${top.name} × ${bottom.name}`,
        top: top.name,
        bottom: bottom.name,
        shoes: shoe.name,
        topColor: top.tone ?? "navy",
        bottomColor: bottom.tone ?? "charcoal",
        accent: shoe.tone ?? "beige",
        occasion,
        score,
        reason: `Built from your ${top.name}, ${bottom.name}, and ${shoe.name} for ${occasion.toLowerCase()} in ${weather.toLowerCase()} weather at ${temperature}°C.`,
        tags: [fit, selectedStyle, "Wardrobe-first"],
        colorNote: `${top.color} and ${bottom.color} create the selected wardrobe palette; the footwear keeps the look grounded.`,
        gender,
        topImageUrl: getImage(top),
        bottomImageUrl: getImage(bottom),
        shoesImageUrl: getImage(shoe),
      };
    });
  }

  // Case 2: One-piece garments (Kurta, Saree, Dress)
  if (onePieces.length) {
    return onePieces.slice(0, 8).map((piece, index) => {
      const matchingShoe = shoes[index % (shoes.length || 1)];
      const shoeName = matchingShoe ? matchingShoe.name : "Coordinating Footwear";
      const shoeTone = matchingShoe?.tone ?? "neutral";
      return {
        id: `inventory-look-onepiece-${index + 1}`,
        title: `${piece.name} ${piece.category}`,
        top: piece.name,
        bottom: piece.category === "Kurta" ? "Pajama / Trousers" : "Single Piece",
        shoes: shoeName,
        topColor: piece.tone ?? "navy",
        bottomColor: piece.tone ?? "navy",
        accent: shoeTone,
        occasion,
        score: Math.min(96, 85 + (piece.confidence ?? 90) * 0.1),
        reason: `Featuring your authentic ${piece.name} for ${occasion.toLowerCase()} in ${weather.toLowerCase()} weather at ${temperature}°C.`,
        tags: [piece.category, selectedStyle, "Authentic Wardrobe"],
        colorNote: `${piece.color} anchors this striking ${piece.category.toLowerCase()} ensemble.`,
        gender,
        topImageUrl: getImage(piece),
        shoesImageUrl: getImage(matchingShoe),
        isOnePiece: true,
      };
    });
  }

  // Case 3: Tops and bottoms without separate shoes yet
  if (tops.length && bottoms.length) {
    return Array.from({ length: Math.min(6, tops.length * bottoms.length) }, (_, index) => {
      const top = tops[index % tops.length];
      const bottom = bottoms[index % bottoms.length];
      return {
        id: `inventory-look-duo-${index + 1}`,
        title: `${top.name} × ${bottom.name}`,
        top: top.name,
        bottom: bottom.name,
        shoes: "Pair with clean sneakers or boots",
        topColor: top.tone ?? "navy",
        bottomColor: bottom.tone ?? "charcoal",
        accent: "neutral",
        occasion,
        score: 88,
        reason: `Coordinated pairing from your ${top.name} and ${bottom.name} for ${occasion.toLowerCase()} at ${temperature}°C.`,
        tags: [fit, selectedStyle, "Wardrobe-first"],
        colorNote: `${top.color} and ${bottom.color} form a balanced duo.`,
        gender,
        topImageUrl: getImage(top),
        bottomImageUrl: getImage(bottom),
      };
    });
  }

  // Case 4: Single category available (e.g. only tops or only bottoms)
  const availableItems = tops.length ? tops : bottoms.length ? bottoms : shoes;
  return availableItems.slice(0, 4).map((item, index) => ({
    id: `inventory-look-focal-${index + 1}`,
    title: `Focal: ${item.name}`,
    top: item.name,
    bottom: "Add bottoms to complete look",
    shoes: "Add footwear to complete look",
    topColor: item.tone ?? "navy",
    bottomColor: "neutral",
    accent: item.tone ?? "navy",
    occasion,
    score: 80,
    reason: `Styling spotlight for your ${item.name}. Add complementary items to your wardrobe to generate full looks.`,
    tags: [item.category, "In Progress"],
    colorNote: `Highlights the ${item.color} ${item.name}.`,
    gender,
    topImageUrl: getImage(item),
  }));
}

