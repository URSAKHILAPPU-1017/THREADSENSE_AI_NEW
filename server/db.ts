import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// -------------------------------------------------------------
// WARDROBE DATA REPOSITORY (Database with Persistent Fallback)
// -------------------------------------------------------------
import fs from "fs";
import path from "path";
import { and, desc } from "drizzle-orm";
import {
  InsertWardrobeItem,
  WardrobeItem,
  wardrobeItems,
  UserColourProfile,
  InsertUserColourProfile,
  userColourProfiles,
} from "../drizzle/schema";

const LOCAL_DATA_FILE = path.resolve(process.cwd(), ".data", "wardrobe.json");
const LOCAL_PROFILE_FILE = path.resolve(process.cwd(), ".data", "colour_profiles.json");

function readLocalWardrobe(): WardrobeItem[] {
  try {
    if (fs.existsSync(LOCAL_DATA_FILE)) {
      const data = fs.readFileSync(LOCAL_DATA_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.warn("[Database] Failed to read local wardrobe file:", err);
  }
  return [];
}

function writeLocalWardrobe(items: WardrobeItem[]) {
  try {
    const dir = path.dirname(LOCAL_DATA_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(LOCAL_DATA_FILE, JSON.stringify(items, null, 2), "utf-8");
  } catch (err) {
    console.warn("[Database] Failed to write local wardrobe file:", err);
  }
}

function readLocalProfiles(): UserColourProfile[] {
  try {
    if (fs.existsSync(LOCAL_PROFILE_FILE)) {
      const data = fs.readFileSync(LOCAL_PROFILE_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.warn("[Database] Failed to read local profile file:", err);
  }
  return [];
}

function writeLocalProfiles(profiles: UserColourProfile[]) {
  try {
    const dir = path.dirname(LOCAL_PROFILE_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(LOCAL_PROFILE_FILE, JSON.stringify(profiles, null, 2), "utf-8");
  } catch (err) {
    console.warn("[Database] Failed to write local profile file:", err);
  }
}

export async function getUserWardrobe(userId: string, includeArchived = false): Promise<WardrobeItem[]> {
  const db = await getDb();
  if (db) {
    try {
      const query = includeArchived
        ? db.select().from(wardrobeItems).where(eq(wardrobeItems.userId, userId))
        : db.select().from(wardrobeItems).where(and(eq(wardrobeItems.userId, userId), eq(wardrobeItems.isArchived, 0)));
      return await query;
    } catch (err) {
      console.warn("[Database] MySQL query failed, reading local fallback:", err);
    }
  }
  const allItems = readLocalWardrobe();
  return allItems.filter(item => item.userId === userId && (includeArchived || !item.isArchived));
}

export async function getWardrobeItem(id: string, userId: string): Promise<WardrobeItem | undefined> {
  const db = await getDb();
  if (db) {
    try {
      const results = await db
        .select()
        .from(wardrobeItems)
        .where(and(eq(wardrobeItems.id, id), eq(wardrobeItems.userId, userId)))
        .limit(1);
      return results[0];
    } catch (err) {
      console.warn("[Database] MySQL query failed, reading local fallback:", err);
    }
  }
  const allItems = readLocalWardrobe();
  return allItems.find(item => item.id === id && item.userId === userId);
}

export async function addWardrobeItem(item: InsertWardrobeItem): Promise<WardrobeItem> {
  const db = await getDb();
  const now = new Date();
  const fullItem: WardrobeItem = {
    id: item.id,
    userId: item.userId,
    name: item.name,
    category: item.category,
    subcategory: item.subcategory ?? null,
    clothingType: item.clothingType,
    brand: item.brand ?? null,
    purchasePrice: item.purchasePrice ?? null,
    primaryColor: item.primaryColor,
    secondaryColors: item.secondaryColors ?? null,
    hexColor: item.hexColor ?? null,
    pattern: item.pattern ?? "Solid",
    fabric: item.fabric ?? "Cotton",
    fabricComposition: item.fabricComposition ?? null,
    careInstructions: item.careInstructions ?? null,
    fit: item.fit ?? "Regular",
    silhouette: item.silhouette ?? null,
    sleeve: item.sleeve ?? null,
    neckType: item.neckType ?? null,
    length: item.length ?? null,
    occasion: item.occasion ?? "Casual",
    season: item.season ?? "All-Season",
    formality: item.formality ?? "Casual",
    tone: item.tone ?? "navy",
    condition: item.condition ?? "Good",
    isArchived: item.isArchived ?? 0,
    wearCount: item.wearCount ?? 0,
    lastWornAt: item.lastWornAt ?? null,
    confidence: item.confidence ?? 85,
    aiDetected: item.aiDetected ?? 1,
    userVerified: item.userVerified ?? 0,
    imageUrl: item.imageUrl,
    referenceImage: item.referenceImage ?? null,
    notes: item.notes ?? null,
    createdAt: now,
    updatedAt: now,
  };

  if (db) {
    try {
      await db.insert(wardrobeItems).values(fullItem);
    } catch (err) {
      console.warn("[Database] MySQL insert failed, storing to local fallback:", err);
    }
  }

  // Always update local disk cache for instant availability
  const allItems = readLocalWardrobe();
  const existingIdx = allItems.findIndex(i => i.id === fullItem.id);
  if (existingIdx >= 0) {
    allItems[existingIdx] = fullItem;
  } else {
    allItems.unshift(fullItem);
  }
  writeLocalWardrobe(allItems);

  return fullItem;
}

export async function updateWardrobeItem(
  id: string,
  userId: string,
  patch: Partial<InsertWardrobeItem>
): Promise<WardrobeItem | undefined> {
  const db = await getDb();
  const now = new Date();

  if (db) {
    try {
      await db
        .update(wardrobeItems)
        .set({ ...patch, updatedAt: now })
        .where(and(eq(wardrobeItems.id, id), eq(wardrobeItems.userId, userId)));
    } catch (err) {
      console.warn("[Database] MySQL update failed, updating local fallback:", err);
    }
  }

  const allItems = readLocalWardrobe();
  const idx = allItems.findIndex(item => item.id === id && item.userId === userId);
  if (idx >= 0) {
    allItems[idx] = { ...allItems[idx], ...patch, updatedAt: now } as WardrobeItem;
    writeLocalWardrobe(allItems);
    return allItems[idx];
  }
  return undefined;
}

export async function deleteWardrobeItem(id: string, userId: string): Promise<boolean> {
  const db = await getDb();
  if (db) {
    try {
      await db
        .delete(wardrobeItems)
        .where(and(eq(wardrobeItems.id, id), eq(wardrobeItems.userId, userId)));
    } catch (err) {
      console.warn("[Database] MySQL delete failed, updating local fallback:", err);
    }
  }

  const allItems = readLocalWardrobe();
  const initialLength = allItems.length;
  const filtered = allItems.filter(item => !(item.id === id && item.userId === userId));
  if (filtered.length !== initialLength) {
    writeLocalWardrobe(filtered);
    return true;
  }
  return false;
}

export async function archiveWardrobeItem(id: string, userId: string): Promise<WardrobeItem | undefined> {
  return await updateWardrobeItem(id, userId, { isArchived: 1, condition: "Archived" });
}

export async function restoreWardrobeItem(id: string, userId: string): Promise<WardrobeItem | undefined> {
  return await updateWardrobeItem(id, userId, { isArchived: 0, condition: "Good" });
}

export async function logWearItem(id: string, userId: string): Promise<WardrobeItem | undefined> {
  const item = await getWardrobeItem(id, userId);
  if (!item) return undefined;
  const currentCount = item.wearCount ?? 0;
  return await updateWardrobeItem(id, userId, {
    wearCount: currentCount + 1,
    lastWornAt: new Date(),
  });
}

export type WardrobeFilterOptions = {
  query?: string;
  category?: string;
  subcategory?: string;
  primaryColor?: string;
  pattern?: string;
  fabric?: string;
  occasion?: string;
  season?: string;
  condition?: string;
  brand?: string;
  isArchived?: boolean;
  sort?: "recent" | "name_asc" | "name_desc" | "wear_count" | "color";
};

export async function searchAndFilterWardrobe(
  userId: string,
  options: WardrobeFilterOptions = {}
): Promise<WardrobeItem[]> {
  const items = await getUserWardrobe(userId, Boolean(options.isArchived));

  return items.filter(item => {
    if (options.isArchived !== undefined) {
      if (Boolean(item.isArchived) !== options.isArchived) return false;
    }
    if (options.category && options.category !== "ALL") {
      if (item.category.toLowerCase() !== options.category.toLowerCase()) return false;
    }
    if (options.subcategory && options.subcategory !== "ALL") {
      if (!item.subcategory || item.subcategory.toLowerCase() !== options.subcategory.toLowerCase()) return false;
    }
    if (options.primaryColor && options.primaryColor !== "ALL") {
      if (item.primaryColor.toLowerCase() !== options.primaryColor.toLowerCase()) return false;
    }
    if (options.pattern && options.pattern !== "ALL") {
      if (!item.pattern || item.pattern.toLowerCase() !== options.pattern.toLowerCase()) return false;
    }
    if (options.fabric && options.fabric !== "ALL") {
      if (!item.fabric || !item.fabric.toLowerCase().includes(options.fabric.toLowerCase())) return false;
    }
    if (options.occasion && options.occasion !== "ALL") {
      if (!item.occasion || item.occasion.toLowerCase() !== options.occasion.toLowerCase()) return false;
    }
    if (options.season && options.season !== "ALL") {
      if (!item.season || item.season.toLowerCase() !== options.season.toLowerCase()) return false;
    }
    if (options.condition && options.condition !== "ALL") {
      if (!item.condition || item.condition.toLowerCase() !== options.condition.toLowerCase()) return false;
    }
    if (options.brand && options.brand !== "ALL") {
      if (!item.brand || !item.brand.toLowerCase().includes(options.brand.toLowerCase())) return false;
    }

    // Text search matching name, category, subcategory, primaryColor, pattern, fabric, occasion, brand
    if (options.query && options.query.trim()) {
      const q = options.query.trim().toLowerCase();
      const searchable = [
        item.name,
        item.category,
        item.subcategory ?? "",
        item.primaryColor,
        item.pattern ?? "",
        item.fabric ?? "",
        item.occasion ?? "",
        item.brand ?? "",
        item.tone ?? "",
      ].join(" ").toLowerCase();

      if (!searchable.includes(q)) return false;
    }

    return true;
  }).sort((a, b) => {
    if (options.sort === "name_asc") return a.name.localeCompare(b.name);
    if (options.sort === "name_desc") return b.name.localeCompare(a.name);
    if (options.sort === "wear_count") return (b.wearCount ?? 0) - (a.wearCount ?? 0);
    if (options.sort === "color") return a.primaryColor.localeCompare(b.primaryColor);
    // default recent
    const dateA = new Date(a.createdAt).getTime();
    const dateB = new Date(b.createdAt).getTime();
    return dateB - dateA;
  });
}

export type WardrobeStats = {
  total: number;
  tops: number;
  bottoms: number;
  onePiece: number;
  traditional: number;
  footwear: number;
  accessories: number;
  archived: number;
  totalItems: number;
  totalTops: number;
  totalBottoms: number;
  totalOnePiece: number;
  totalTraditional: number;
  totalFootwear: number;
  totalAccessories: number;
  totalArchived: number;
  byCategory: Record<string, number>;
  byColor: Record<string, number>;
  byPattern: Record<string, number>;
  byCondition: Record<string, number>;
  recentlyAdded: WardrobeItem[];
  frequentlyWorn: WardrobeItem[];
};

export async function getWardrobeStats(userId: string): Promise<WardrobeStats> {
  const allItems = await getUserWardrobe(userId, true);
  const activeItems = allItems.filter(item => !item.isArchived);
  const archivedItems = allItems.filter(item => item.isArchived);

  const byCategory: Record<string, number> = {};
  const byColor: Record<string, number> = {};
  const byPattern: Record<string, number> = {};
  const byCondition: Record<string, number> = {};

  let totalTops = 0;
  let totalBottoms = 0;
  let totalOnePiece = 0;
  let totalTraditional = 0;
  let totalFootwear = 0;
  let totalAccessories = 0;

  for (const item of activeItems) {
    const cat = item.category || "Uncategorized";
    byCategory[cat] = (byCategory[cat] || 0) + 1;

    const col = item.primaryColor || "Other";
    byColor[col] = (byColor[col] || 0) + 1;

    const pat = item.pattern || "Solid";
    byPattern[pat] = (byPattern[pat] || 0) + 1;

    const cond = item.condition || "Good";
    byCondition[cond] = (byCondition[cond] || 0) + 1;

    const lowerCat = cat.toLowerCase();
    if (["shirt", "t-shirt", "tee", "top", "jacket", "blazer", "sweater", "hoodie", "outerwear", "upper wear"].some(k => lowerCat.includes(k))) {
      totalTops++;
    } else if (["pant", "trouser", "jean", "short", "skirt", "bottom", "lower wear"].some(k => lowerCat.includes(k))) {
      totalBottoms++;
    } else if (["dress", "jumpsuit", "gown", "romper", "one-piece"].some(k => lowerCat.includes(k))) {
      totalOnePiece++;
    } else if (["kurta", "kurti", "saree", "sari", "salwar", "lehenga", "ethnic", "sherwani", "indian and traditional"].some(k => lowerCat.includes(k))) {
      totalTraditional++;
    } else if (["shoe", "sneaker", "boot", "loafer", "sandal", "heel", "footwear"].some(k => lowerCat.includes(k))) {
      totalFootwear++;
    } else {
      totalAccessories++;
    }
  }

  const recentlyAdded = [...activeItems]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6);

  const frequentlyWorn = [...activeItems]
    .filter(item => (item.wearCount ?? 0) > 0)
    .sort((a, b) => (b.wearCount ?? 0) - (a.wearCount ?? 0))
    .slice(0, 6);

  return {
    total: activeItems.length,
    tops: totalTops,
    bottoms: totalBottoms,
    onePiece: totalOnePiece,
    traditional: totalTraditional,
    footwear: totalFootwear,
    accessories: totalAccessories,
    archived: archivedItems.length,
    totalItems: activeItems.length,
    totalTops,
    totalBottoms,
    totalOnePiece,
    totalTraditional,
    totalFootwear,
    totalAccessories,
    totalArchived: archivedItems.length,
    byCategory,
    byColor,
    byPattern,
    byCondition,
    recentlyAdded,
    frequentlyWorn,
  };
}

// -------------------------------------------------------------
// USER COLOUR PROFILES (Stage 03)
// -------------------------------------------------------------
export async function getUserColourProfile(userId: string): Promise<UserColourProfile | undefined> {
  const db = await getDb();
  if (db) {
    try {
      const results = await db
        .select()
        .from(userColourProfiles)
        .where(eq(userColourProfiles.userId, userId))
        .limit(1);
      return results[0];
    } catch (err) {
      console.warn("[Database] MySQL query failed, reading local fallback:", err);
    }
  }
  const allProfiles = readLocalProfiles();
  return allProfiles.find(p => p.userId === userId);
}

export async function upsertUserColourProfile(profile: InsertUserColourProfile): Promise<UserColourProfile> {
  const db = await getDb();
  const now = new Date();
  const fullProfile: UserColourProfile = {
    id: profile.id,
    userId: profile.userId,
    mode: profile.mode ?? "wardrobe-only",
    skinTone: profile.skinTone ?? null,
    undertone: profile.undertone ?? "uncertain",
    contrastLevel: profile.contrastLevel ?? "medium",
    hairColour: profile.hairColour ?? null,
    eyeColour: profile.eyeColour ?? null,
    season: profile.season ?? null,
    faceImageUrl: profile.faceImageUrl ?? null,
    paletteData: profile.paletteData ?? null,
    stylePreferences: profile.stylePreferences ?? null,
    savedColours: profile.savedColours ?? null,
    confidence: profile.confidence ?? 85,
    source: profile.source ?? "manual",
    createdAt: now,
    updatedAt: now,
  };

  if (db) {
    try {
      await db
        .insert(userColourProfiles)
        .values(fullProfile)
        .onDuplicateKeyUpdate({
          set: {
            ...fullProfile,
            updatedAt: now,
          },
        });
    } catch (err) {
      console.warn("[Database] MySQL profile upsert failed, storing to local fallback:", err);
    }
  }

  const allProfiles = readLocalProfiles();
  const existingIdx = allProfiles.findIndex(p => p.userId === fullProfile.userId);
  if (existingIdx >= 0) {
    allProfiles[existingIdx] = fullProfile;
  } else {
    allProfiles.unshift(fullProfile);
  }
  writeLocalProfiles(allProfiles);

  return fullProfile;
}

export async function deleteUserColourProfile(userId: string): Promise<boolean> {
  const db = await getDb();
  if (db) {
    try {
      await db.delete(userColourProfiles).where(eq(userColourProfiles.userId, userId));
    } catch (err) {
      console.warn("[Database] MySQL profile delete failed, updating local fallback:", err);
    }
  }

  const allProfiles = readLocalProfiles();
  const filtered = allProfiles.filter(p => p.userId !== userId);
  if (filtered.length !== allProfiles.length) {
    writeLocalProfiles(filtered);
    return true;
  }
  return false;
}

export async function deleteFaceImage(userId: string): Promise<boolean> {
  const profile = await getUserColourProfile(userId);
  if (!profile) return false;

  // Clear face image URL but preserve the derived colour profile
  await upsertUserColourProfile({
    ...profile,
    faceImageUrl: null,
  });
  return true;
}


