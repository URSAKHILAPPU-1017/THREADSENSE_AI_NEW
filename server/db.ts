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
import { and, desc, sql } from "drizzle-orm";
import {
  InsertWardrobeItem,
  WardrobeItem,
  wardrobeItems,
  UserColourProfile,
  InsertUserColourProfile,
  userColourProfiles,
  userBodyProfiles,
  UserBodyProfile,
  InsertUserBodyProfile,
  outfitRecommendations,
  OutfitRecommendation,
  InsertOutfitRecommendation,
  stylistConversations,
  StylistConversation,
  InsertStylistConversation,
  outfitPlans,
  OutfitPlan,
  InsertOutfitPlan,
  userAvatarProfiles,
  UserAvatarProfile,
  InsertUserAvatarProfile,
  virtualTryOnSessions,
  VirtualTryOnSession,
  InsertVirtualTryOnSession,
  garmentCareProfiles,
  GarmentCareProfile,
  InsertGarmentCareProfile,
  garmentCareLabels,
  GarmentCareLabel,
  InsertGarmentCareLabel,
  garmentMaintenanceLogs,
  GarmentMaintenanceLog,
  InsertGarmentMaintenanceLog,
  stainTreatmentRecords,
  StainTreatmentRecord,
  InsertStainTreatmentRecord,
  laundryLoads,
  LaundryLoad,
  InsertLaundryLoad,
  laundryLoadItems,
  LaundryLoadItem,
  InsertLaundryLoadItem,
  laundryReminders,
  LaundryReminder,
  InsertLaundryReminder,
  laundryPreferences,
  LaundryPreference,
  InsertLaundryPreference,
  garmentUsageLogs,
  GarmentUsageLog,
  InsertGarmentUsageLog,
  clothingExpenses,
  ClothingExpense,
  InsertClothingExpense,
  garmentDisposals,
  GarmentDisposal,
  InsertGarmentDisposal,
  sustainabilityGoals,
  SustainabilityGoal,
  InsertSustainabilityGoal,
  userPreferences,
  UserPreference,
  InsertUserPreference,
  userPrivacySettings,
  UserPrivacySetting,
  InsertUserPrivacySetting,
  userOnboardings,
  UserOnboarding,
  InsertUserOnboarding,
  userNotifications,
  UserNotification,
  InsertUserNotification,
  recommendationFeedbacks,
  RecommendationFeedback,
  InsertRecommendationFeedback,
} from "../drizzle/schema";

const LOCAL_DATA_DIR = process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
  ? path.resolve(process.env.TMPDIR || "/tmp", ".data")
  : path.resolve(process.cwd(), ".data");
const LOCAL_DATA_FILE = path.join(LOCAL_DATA_DIR, "wardrobe.json");
const LOCAL_PROFILE_FILE = path.join(LOCAL_DATA_DIR, "colour_profiles.json");

function ensureDataDir() {
  if (!fs.existsSync(LOCAL_DATA_DIR)) {
    fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
  }
}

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
    laundryStatus: item.laundryStatus ?? "Clean",
    lifecycleStatus: item.lifecycleStatus ?? "Active",
    purchaseDate: item.purchaseDate ? new Date(item.purchaseDate) : null,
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

// -------------------------------------------------------------
// STAGE 04: USER BODY PROFILES
// -------------------------------------------------------------
const BODY_PROFILES_FILE = path.join(LOCAL_DATA_DIR, "body_profiles.json");

function readLocalBodyProfiles(): UserBodyProfile[] {
  ensureDataDir();
  if (!fs.existsSync(BODY_PROFILES_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(BODY_PROFILES_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalBodyProfiles(profiles: UserBodyProfile[]): void {
  ensureDataDir();
  fs.writeFileSync(BODY_PROFILES_FILE, JSON.stringify(profiles, null, 2), "utf-8");
}

export async function getUserBodyProfile(userId: string): Promise<UserBodyProfile | undefined> {
  const db = await getDb();
  if (db) {
    try {
      const results = await db
        .select()
        .from(userBodyProfiles)
        .where(eq(userBodyProfiles.userId, userId))
        .limit(1);
      return results[0];
    } catch (err) {
      console.warn("[Database] MySQL body profile query failed, using local fallback:", err);
    }
  }
  const profiles = readLocalBodyProfiles();
  return profiles.find(p => p.userId === userId);
}

export async function upsertUserBodyProfile(profile: InsertUserBodyProfile): Promise<UserBodyProfile> {
  const db = await getDb();
  const now = new Date();
  const fullProfile: UserBodyProfile = {
    id: profile.id,
    userId: profile.userId,
    heightCm: profile.heightCm ?? null,
    weightKg: profile.weightKg ?? null,
    preferredUnit: profile.preferredUnit ?? "metric",
    defaultFitPreference: profile.defaultFitPreference ?? "Regular",
    categoryFitPreferences: profile.categoryFitPreferences ?? null,
    measurements: profile.measurements ?? null,
    proportionNotes: profile.proportionNotes ?? null,
    sizePreferences: profile.sizePreferences ?? null,
    isEnabledForRecommendations: profile.isEnabledForRecommendations ?? 1,
    createdAt: now,
    updatedAt: now,
  };

  if (db) {
    try {
      await db
        .insert(userBodyProfiles)
        .values(fullProfile)
        .onDuplicateKeyUpdate({
          set: {
            ...fullProfile,
            updatedAt: now,
          },
        });
    } catch (err) {
      console.warn("[Database] MySQL body profile upsert failed, storing local fallback:", err);
    }
  }

  const all = readLocalBodyProfiles();
  const idx = all.findIndex(p => p.userId === fullProfile.userId);
  if (idx >= 0) {
    all[idx] = fullProfile;
  } else {
    all.unshift(fullProfile);
  }
  writeLocalBodyProfiles(all);
  return fullProfile;
}

export async function deleteUserBodyProfile(userId: string): Promise<boolean> {
  const db = await getDb();
  if (db) {
    try {
      await db.delete(userBodyProfiles).where(eq(userBodyProfiles.userId, userId));
    } catch (err) {
      console.warn("[Database] MySQL body profile delete failed:", err);
    }
  }

  const all = readLocalBodyProfiles();
  const filtered = all.filter(p => p.userId !== userId);
  if (filtered.length !== all.length) {
    writeLocalBodyProfiles(filtered);
    return true;
  }
  return false;
}

// -------------------------------------------------------------
// STAGE 05: OUTFIT RECOMMENDATIONS & FEEDBACK
// -------------------------------------------------------------
const OUTFIT_RECOMMENDATIONS_FILE = path.join(LOCAL_DATA_DIR, "recommendations.json");

function readLocalRecommendations(): OutfitRecommendation[] {
  ensureDataDir();
  if (!fs.existsSync(OUTFIT_RECOMMENDATIONS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(OUTFIT_RECOMMENDATIONS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalRecommendations(recs: OutfitRecommendation[]): void {
  ensureDataDir();
  fs.writeFileSync(OUTFIT_RECOMMENDATIONS_FILE, JSON.stringify(recs, null, 2), "utf-8");
}

export async function saveOutfitRecommendation(rec: InsertOutfitRecommendation): Promise<OutfitRecommendation> {
  const db = await getDb();
  const now = new Date();
  const fullRec: OutfitRecommendation = {
    id: rec.id,
    userId: rec.userId,
    title: rec.title,
    occasion: rec.occasion,
    weatherSummary: rec.weatherSummary ?? null,
    topGarmentId: rec.topGarmentId ?? null,
    bottomGarmentId: rec.bottomGarmentId ?? null,
    shoesGarmentId: rec.shoesGarmentId ?? null,
    onePieceGarmentId: rec.onePieceGarmentId ?? null,
    accessoryGarmentIds: rec.accessoryGarmentIds ?? null,
    score: rec.score ?? 85,
    reason: rec.reason,
    colorHarmonyNote: rec.colorHarmonyNote ?? null,
    fitGuidanceNote: rec.fitGuidanceNote ?? null,
    stylingApproach: rec.stylingApproach ?? "Best Match",
    status: rec.status ?? "active",
    feedback: rec.feedback ?? null,
    feedbackNote: rec.feedbackNote ?? null,
    createdAt: now,
    updatedAt: now,
  };

  if (db) {
    try {
      await db
        .insert(outfitRecommendations)
        .values(fullRec)
        .onDuplicateKeyUpdate({ set: { ...fullRec, updatedAt: now } });
    } catch (err) {
      console.warn("[Database] MySQL recommendation save failed, using local fallback:", err);
    }
  }

  const all = readLocalRecommendations();
  const idx = all.findIndex(r => r.id === fullRec.id);
  if (idx >= 0) all[idx] = fullRec;
  else all.unshift(fullRec);
  writeLocalRecommendations(all);
  return fullRec;
}

export async function getUserRecommendations(userId: string, status?: string): Promise<OutfitRecommendation[]> {
  const db = await getDb();
  if (db) {
    try {
      const q = status
        ? and(eq(outfitRecommendations.userId, userId), eq(outfitRecommendations.status, status))
        : eq(outfitRecommendations.userId, userId);
      return await db.select().from(outfitRecommendations).where(q).orderBy(desc(outfitRecommendations.createdAt));
    } catch (err) {
      console.warn("[Database] MySQL recommendation query failed, reading local:", err);
    }
  }

  const all = readLocalRecommendations();
  return all
    .filter(r => r.userId === userId && (!status || r.status === status))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function updateRecommendationFeedback(
  id: string,
  userId: string,
  feedback: string,
  feedbackNote?: string,
  newStatus?: string
): Promise<OutfitRecommendation | undefined> {
  const db = await getDb();
  const now = new Date();
  const patch: any = { feedback, feedbackNote: feedbackNote ?? null, updatedAt: now };
  if (newStatus) patch.status = newStatus;

  if (db) {
    try {
      await db
        .update(outfitRecommendations)
        .set(patch)
        .where(and(eq(outfitRecommendations.id, id), eq(outfitRecommendations.userId, userId)));
    } catch (err) {
      console.warn("[Database] MySQL feedback update failed:", err);
    }
  }

  const all = readLocalRecommendations();
  const idx = all.findIndex(r => r.id === id && r.userId === userId);
  if (idx >= 0) {
    all[idx] = { ...all[idx], ...patch };
    writeLocalRecommendations(all);
    return all[idx];
  }
  return undefined;
}

export async function deleteSavedRecommendation(id: string, userId: string): Promise<boolean> {
  const db = await getDb();
  if (db) {
    try {
      await db
        .delete(outfitRecommendations)
        .where(and(eq(outfitRecommendations.id, id), eq(outfitRecommendations.userId, userId)));
    } catch (err) {
      console.warn("[Database] MySQL recommendation delete failed:", err);
    }
  }

  const all = readLocalRecommendations();
  const filtered = all.filter(r => !(r.id === id && r.userId === userId));
  if (filtered.length !== all.length) {
    writeLocalRecommendations(filtered);
    return true;
  }
  return false;
}

// -------------------------------------------------------------
// STAGE 06: STYLIST CONVERSATIONS & OUTFIT PLANS
// -------------------------------------------------------------
const STYLIST_CONVERSATIONS_FILE = path.join(LOCAL_DATA_DIR, "stylist_conversations.json");
const OUTFIT_PLANS_FILE = path.join(LOCAL_DATA_DIR, "outfit_plans.json");

function readLocalStylistConversations(): StylistConversation[] {
  ensureDataDir();
  if (!fs.existsSync(STYLIST_CONVERSATIONS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(STYLIST_CONVERSATIONS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalStylistConversations(items: StylistConversation[]): void {
  ensureDataDir();
  fs.writeFileSync(STYLIST_CONVERSATIONS_FILE, JSON.stringify(items, null, 2), "utf-8");
}

export async function saveStylistConversation(conv: InsertStylistConversation): Promise<StylistConversation> {
  const db = await getDb();
  const full: StylistConversation = {
    id: conv.id,
    userId: conv.userId,
    prompt: conv.prompt,
    response: conv.response,
    interpretedIntent: conv.interpretedIntent ?? null,
    recommendedOutfitIds: conv.recommendedOutfitIds ?? null,
    createdAt: new Date(),
  };

  if (db) {
    try {
      await db.insert(stylistConversations).values(full);
    } catch (err) {
      console.warn("[Database] MySQL stylist conversation save failed:", err);
    }
  }

  const all = readLocalStylistConversations();
  all.unshift(full);
  writeLocalStylistConversations(all);
  return full;
}

export async function getUserStylistConversations(userId: string): Promise<StylistConversation[]> {
  const db = await getDb();
  if (db) {
    try {
      return await db.select().from(stylistConversations).where(eq(stylistConversations.userId, userId)).orderBy(desc(stylistConversations.createdAt));
    } catch (err) {
      console.warn("[Database] MySQL stylist conversation query failed:", err);
    }
  }
  return readLocalStylistConversations().filter(c => c.userId === userId);
}

function readLocalOutfitPlans(): OutfitPlan[] {
  ensureDataDir();
  if (!fs.existsSync(OUTFIT_PLANS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(OUTFIT_PLANS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalOutfitPlans(items: OutfitPlan[]): void {
  ensureDataDir();
  fs.writeFileSync(OUTFIT_PLANS_FILE, JSON.stringify(items, null, 2), "utf-8");
}

export async function saveOutfitPlan(plan: InsertOutfitPlan): Promise<OutfitPlan> {
  const db = await getDb();
  const now = new Date();
  const full: OutfitPlan = {
    id: plan.id || `plan-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    userId: plan.userId,
    plannedDate: plan.plannedDate,
    occasion: plan.occasion,
    title: plan.title,
    outfitId: plan.outfitId ?? null,
    topGarmentId: plan.topGarmentId ?? null,
    bottomGarmentId: plan.bottomGarmentId ?? null,
    shoesGarmentId: plan.shoesGarmentId ?? null,
    notes: plan.notes ?? null,
    createdAt: now,
    updatedAt: now,
  };

  if (db) {
    try {
      await db.insert(outfitPlans).values(full).onDuplicateKeyUpdate({ set: { ...full, updatedAt: now } });
    } catch (err) {
      console.warn("[Database] MySQL plan save failed:", err);
    }
  }

  const all = readLocalOutfitPlans();
  const idx = all.findIndex(p => p.id === full.id || (p.userId === full.userId && p.plannedDate === full.plannedDate));
  if (idx >= 0) all[idx] = full;
  else all.unshift(full);
  writeLocalOutfitPlans(all);
  return full;
}

export async function getUserOutfitPlans(userId: string): Promise<OutfitPlan[]> {
  const db = await getDb();
  if (db) {
    try {
      return await db.select().from(outfitPlans).where(eq(outfitPlans.userId, userId)).orderBy(desc(outfitPlans.plannedDate));
    } catch (err) {
      console.warn("[Database] MySQL plans query failed:", err);
    }
  }
  return readLocalOutfitPlans().filter(p => p.userId === userId);
}

export async function deleteOutfitPlan(id: string, userId: string): Promise<boolean> {
  const db = await getDb();
  if (db) {
    try {
      await db.delete(outfitPlans).where(and(eq(outfitPlans.id, id), eq(outfitPlans.userId, userId)));
    } catch (err) {
      console.warn("[Database] MySQL plan delete failed:", err);
    }
  }

  const all = readLocalOutfitPlans();
  const filtered = all.filter(p => !(p.id === id && p.userId === userId));
  if (filtered.length !== all.length) {
    writeLocalOutfitPlans(filtered);
    return true;
  }
  return false;
}

// -------------------------------------------------------------
// STAGE 07: USER AVATAR PROFILES & VIRTUAL TRY-ON SESSIONS
// -------------------------------------------------------------
const AVATAR_PROFILES_FILE = path.join(LOCAL_DATA_DIR, "avatar_profiles.json");
const TRY_ON_SESSIONS_FILE = path.join(LOCAL_DATA_DIR, "try_on_sessions.json");

function readLocalAvatarProfiles(): UserAvatarProfile[] {
  ensureDataDir();
  if (!fs.existsSync(AVATAR_PROFILES_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(AVATAR_PROFILES_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalAvatarProfiles(items: UserAvatarProfile[]): void {
  ensureDataDir();
  fs.writeFileSync(AVATAR_PROFILES_FILE, JSON.stringify(items, null, 2), "utf-8");
}

export async function getUserAvatarProfile(userId: string): Promise<UserAvatarProfile | undefined> {
  const db = await getDb();
  if (db) {
    try {
      const results = await db.select().from(userAvatarProfiles).where(eq(userAvatarProfiles.userId, userId)).limit(1);
      return results[0];
    } catch (err) {
      console.warn("[Database] MySQL avatar query failed:", err);
    }
  }
  return readLocalAvatarProfiles().find(a => a.userId === userId);
}

export async function upsertUserAvatarProfile(profile: InsertUserAvatarProfile): Promise<UserAvatarProfile> {
  const db = await getDb();
  const now = new Date();
  const full: UserAvatarProfile = {
    id: profile.id || `avatar-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    userId: profile.userId,
    avatarGender: profile.avatarGender ?? "Female",
    skinToneIndex: profile.skinToneIndex ?? 1,
    hairStyle: profile.hairStyle ?? "Classic",
    hairColorHex: profile.hairColorHex ?? "#2e1810",
    bodyScale: profile.bodyScale ?? "1.00",
    selectedTopId: profile.selectedTopId ?? null,
    selectedBottomId: profile.selectedBottomId ?? null,
    selectedShoesId: profile.selectedShoesId ?? null,
    updatedAt: now,
  };

  if (db) {
    try {
      await db.insert(userAvatarProfiles).values(full).onDuplicateKeyUpdate({ set: { ...full, updatedAt: now } });
    } catch (err) {
      console.warn("[Database] MySQL avatar upsert failed:", err);
    }
  }

  const all = readLocalAvatarProfiles();
  const idx = all.findIndex(a => a.userId === full.userId);
  if (idx >= 0) all[idx] = full;
  else all.unshift(full);
  writeLocalAvatarProfiles(all);
  return full;
}

function readLocalTryOnSessions(): VirtualTryOnSession[] {
  ensureDataDir();
  if (!fs.existsSync(TRY_ON_SESSIONS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(TRY_ON_SESSIONS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalTryOnSessions(items: VirtualTryOnSession[]): void {
  ensureDataDir();
  fs.writeFileSync(TRY_ON_SESSIONS_FILE, JSON.stringify(items, null, 2), "utf-8");
}

export async function saveVirtualTryOnSession(session: InsertVirtualTryOnSession): Promise<VirtualTryOnSession> {
  const db = await getDb();
  const full: VirtualTryOnSession = {
    id: session.id || `tryon-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    userId: session.userId,
    personImageUrl: session.personImageUrl,
    garmentId: session.garmentId,
    garmentImageUrl: session.garmentImageUrl,
    garmentCategory: session.garmentCategory,
    resultImageUrl: session.resultImageUrl ?? null,
    status: session.status ?? "pending",
    providerUsed: session.providerUsed ?? "internal-vision",
    statusMessage: session.statusMessage ?? null,
    createdAt: new Date(),
  };

  if (db) {
    try {
      await db.insert(virtualTryOnSessions).values(full);
    } catch (err) {
      console.warn("[Database] MySQL try-on save failed:", err);
    }
  }

  const all = readLocalTryOnSessions();
  all.unshift(full);
  writeLocalTryOnSessions(all);
  return full;
}

export async function getUserTryOnSessions(userId: string): Promise<VirtualTryOnSession[]> {
  const db = await getDb();
  if (db) {
    try {
      return await db.select().from(virtualTryOnSessions).where(eq(virtualTryOnSessions.userId, userId)).orderBy(desc(virtualTryOnSessions.createdAt));
    } catch (err) {
      console.warn("[Database] MySQL try-on query failed:", err);
    }
  }
  return readLocalTryOnSessions().filter(s => s.userId === userId);
}

export async function deleteVirtualTryOnSession(id: string, userId: string): Promise<boolean> {
  const db = await getDb();
  if (db) {
    try {
      await db.delete(virtualTryOnSessions).where(and(eq(virtualTryOnSessions.id, id), eq(virtualTryOnSessions.userId, userId)));
    } catch (err) {
      console.warn("[Database] MySQL try-on delete failed:", err);
    }
  }

  const all = readLocalTryOnSessions();
  const filtered = all.filter(s => !(s.id === id && s.userId === userId));
  if (filtered.length !== all.length) {
    writeLocalTryOnSessions(filtered);
    return true;
  }
  return false;
}

// -------------------------------------------------------------
// STAGE 08: INTELLIGENT CLOTHING CARE & WASHING DATA
// -------------------------------------------------------------
const LOCAL_CARE_PROFILES_FILE = path.join(LOCAL_DATA_DIR, "care_profiles.json");
const LOCAL_CARE_LABELS_FILE = path.join(LOCAL_DATA_DIR, "care_labels.json");
const LOCAL_MAINTENANCE_LOGS_FILE = path.join(LOCAL_DATA_DIR, "maintenance_logs.json");
const LOCAL_STAINS_FILE = path.join(LOCAL_DATA_DIR, "stain_treatments.json");

function readLocalCareProfiles(): GarmentCareProfile[] {
  ensureDataDir();
  if (!fs.existsSync(LOCAL_CARE_PROFILES_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOCAL_CARE_PROFILES_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalCareProfiles(items: GarmentCareProfile[]): void {
  ensureDataDir();
  fs.writeFileSync(LOCAL_CARE_PROFILES_FILE, JSON.stringify(items, null, 2), "utf-8");
}

function readLocalCareLabels(): GarmentCareLabel[] {
  ensureDataDir();
  if (!fs.existsSync(LOCAL_CARE_LABELS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOCAL_CARE_LABELS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalCareLabels(items: GarmentCareLabel[]): void {
  ensureDataDir();
  fs.writeFileSync(LOCAL_CARE_LABELS_FILE, JSON.stringify(items, null, 2), "utf-8");
}

function readLocalMaintenanceLogs(): GarmentMaintenanceLog[] {
  ensureDataDir();
  if (!fs.existsSync(LOCAL_MAINTENANCE_LOGS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOCAL_MAINTENANCE_LOGS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalMaintenanceLogs(items: GarmentMaintenanceLog[]): void {
  ensureDataDir();
  fs.writeFileSync(LOCAL_MAINTENANCE_LOGS_FILE, JSON.stringify(items, null, 2), "utf-8");
}

function readLocalStains(): StainTreatmentRecord[] {
  ensureDataDir();
  if (!fs.existsSync(LOCAL_STAINS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOCAL_STAINS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalStains(items: StainTreatmentRecord[]): void {
  ensureDataDir();
  fs.writeFileSync(LOCAL_STAINS_FILE, JSON.stringify(items, null, 2), "utf-8");
}

export async function getGarmentCareProfile(
  garmentId: string,
  userId: string
): Promise<GarmentCareProfile | undefined> {
  const db = await getDb();
  if (db) {
    try {
      const results = await db
        .select()
        .from(garmentCareProfiles)
        .where(and(eq(garmentCareProfiles.garmentId, garmentId), eq(garmentCareProfiles.userId, userId)))
        .limit(1);
      if (results.length > 0) return results[0];
    } catch (err) {
      console.warn("[Database] MySQL care profile query failed:", err);
    }
  }
  return readLocalCareProfiles().find(p => p.garmentId === garmentId && p.userId === userId);
}

export type InsertCareProfileInput = Omit<InsertGarmentCareProfile, "id"> & { id?: string };
export type InsertCareLabelInput = Omit<InsertGarmentCareLabel, "id"> & { id?: string };
export type InsertMaintenanceLogInput = Omit<InsertGarmentMaintenanceLog, "id"> & { id?: string };
export type InsertStainTreatmentInput = Omit<InsertStainTreatmentRecord, "id"> & { id?: string };

export async function upsertGarmentCareProfile(
  profile: InsertCareProfileInput
): Promise<GarmentCareProfile> {
  const db = await getDb();
  const now = new Date();
  const full: GarmentCareProfile = {
    id: profile.id || `care-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    garmentId: profile.garmentId,
    userId: profile.userId,
    fabric: profile.fabric || "Cotton",
    fabricSource: profile.fabricSource || "user_confirmed",
    fabricConfidence: profile.fabricConfidence ?? 85,
    washingMethod: profile.washingMethod || "Machine wash",
    waterTemperature: profile.waterTemperature || "30°C",
    detergentRecommendation: profile.detergentRecommendation ?? null,
    bleachingInstructions: profile.bleachingInstructions || "Do not bleach",
    dryingMethod: profile.dryingMethod || "Air dry",
    dryingInstructions: profile.dryingInstructions ?? null,
    ironingAllowed: profile.ironingAllowed !== undefined ? Number(profile.ironingAllowed) : 1,
    ironingTemperature: profile.ironingTemperature || "Medium heat (150°C)",
    ironingInstructions: profile.ironingInstructions ?? null,
    dryCleaningInstructions: profile.dryCleaningInstructions || "Not required",
    precautions: profile.precautions ?? null,
    specialCareNotes: profile.specialCareNotes ?? null,
    careLabelVerified: profile.careLabelVerified !== undefined ? Number(profile.careLabelVerified) : 0,
    lastWashedAt: profile.lastWashedAt ? new Date(profile.lastWashedAt) : null,
    lastIronedAt: profile.lastIronedAt ? new Date(profile.lastIronedAt) : null,
    lastRepairedAt: profile.lastRepairedAt ? new Date(profile.lastRepairedAt) : null,
    maintenanceNotes: profile.maintenanceNotes ?? null,
    createdAt: now,
    updatedAt: now,
  };

  if (db) {
    try {
      await db
        .insert(garmentCareProfiles)
        .values(full)
        .onDuplicateKeyUpdate({
          set: {
            ...full,
            updatedAt: now,
          },
        });
    } catch (err) {
      console.warn("[Database] MySQL care profile upsert failed:", err);
    }
  }

  const all = readLocalCareProfiles();
  const idx = all.findIndex(p => p.garmentId === full.garmentId && p.userId === full.userId);
  if (idx >= 0) {
    all[idx] = full;
  } else {
    all.unshift(full);
  }
  writeLocalCareProfiles(all);
  return full;
}

export async function getUserCareProfiles(userId: string): Promise<GarmentCareProfile[]> {
  const db = await getDb();
  if (db) {
    try {
      return await db
        .select()
        .from(garmentCareProfiles)
        .where(eq(garmentCareProfiles.userId, userId))
        .orderBy(desc(garmentCareProfiles.updatedAt));
    } catch (err) {
      console.warn("[Database] MySQL care profiles query failed:", err);
    }
  }
  return readLocalCareProfiles().filter(p => p.userId === userId);
}

export async function saveGarmentCareLabel(
  label: InsertCareLabelInput
): Promise<GarmentCareLabel> {
  const db = await getDb();
  const now = new Date();
  const full: GarmentCareLabel = {
    id: label.id || `label-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    garmentId: label.garmentId,
    userId: label.userId,
    imageUrl: label.imageUrl,
    rawOcrText: label.rawOcrText ?? null,
    detectedSymbols: label.detectedSymbols ?? null,
    extractedInstructions: label.extractedInstructions ?? null,
    userNotes: label.userNotes ?? null,
    createdAt: now,
  };

  if (db) {
    try {
      await db.insert(garmentCareLabels).values(full);
    } catch (err) {
      console.warn("[Database] MySQL care label save failed:", err);
    }
  }

  const all = readLocalCareLabels();
  all.unshift(full);
  writeLocalCareLabels(all);
  return full;
}

export async function getGarmentCareLabels(
  garmentId: string,
  userId: string
): Promise<GarmentCareLabel[]> {
  const db = await getDb();
  if (db) {
    try {
      return await db
        .select()
        .from(garmentCareLabels)
        .where(and(eq(garmentCareLabels.garmentId, garmentId), eq(garmentCareLabels.userId, userId)))
        .orderBy(desc(garmentCareLabels.createdAt));
    } catch (err) {
      console.warn("[Database] MySQL care labels query failed:", err);
    }
  }
  return readLocalCareLabels().filter(l => l.garmentId === garmentId && l.userId === userId);
}

export async function logGarmentMaintenance(
  log: InsertMaintenanceLogInput
): Promise<GarmentMaintenanceLog> {
  const db = await getDb();
  const now = new Date();
  const full: GarmentMaintenanceLog = {
    id: log.id || `maint-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    garmentId: log.garmentId,
    userId: log.userId,
    actionType: log.actionType,
    previousCondition: log.previousCondition ?? null,
    newCondition: log.newCondition ?? null,
    notes: log.notes ?? null,
    loggedAt: now,
  };

  if (db) {
    try {
      await db.insert(garmentMaintenanceLogs).values(full);
    } catch (err) {
      console.warn("[Database] MySQL maintenance log failed:", err);
    }
  }

  const all = readLocalMaintenanceLogs();
  all.unshift(full);
  writeLocalMaintenanceLogs(all);

  // If action was wash or iron, update the care profile timestamp automatically
  const existingProfile = await getGarmentCareProfile(log.garmentId, log.userId);
  if (existingProfile) {
    const updatePatch: Partial<InsertGarmentCareProfile> = {};
    if (log.actionType === "wash") updatePatch.lastWashedAt = now;
    if (log.actionType === "iron") updatePatch.lastIronedAt = now;
    if (log.actionType === "repair") updatePatch.lastRepairedAt = now;
    await upsertGarmentCareProfile({
      ...existingProfile,
      ...updatePatch,
    });
  }

  // If newCondition was supplied, also sync back to wardrobe items table
  if (log.newCondition) {
    await updateWardrobeItem(log.garmentId, log.userId, {
      condition: log.newCondition,
    });
  }

  return full;
}

export async function getGarmentMaintenanceLogs(
  garmentId: string,
  userId: string
): Promise<GarmentMaintenanceLog[]> {
  const db = await getDb();
  if (db) {
    try {
      return await db
        .select()
        .from(garmentMaintenanceLogs)
        .where(and(eq(garmentMaintenanceLogs.garmentId, garmentId), eq(garmentMaintenanceLogs.userId, userId)))
        .orderBy(desc(garmentMaintenanceLogs.loggedAt));
    } catch (err) {
      console.warn("[Database] MySQL maintenance logs query failed:", err);
    }
  }
  return readLocalMaintenanceLogs().filter(m => m.garmentId === garmentId && m.userId === userId);
}

export async function recordStainTreatment(
  record: InsertStainTreatmentInput
): Promise<StainTreatmentRecord> {
  const db = await getDb();
  const now = new Date();
  const full: StainTreatmentRecord = {
    id: record.id || `stain-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    garmentId: record.garmentId ?? null,
    userId: record.userId,
    stainType: record.stainType,
    fabricType: record.fabricType,
    isDried: record.isDried ?? 0,
    garmentColor: record.garmentColor ?? null,
    recommendedTreatment: record.recommendedTreatment,
    createdAt: now,
  };

  if (db) {
    try {
      await db.insert(stainTreatmentRecords).values(full);
    } catch (err) {
      console.warn("[Database] MySQL stain treatment save failed:", err);
    }
  }

  const all = readLocalStains();
  all.unshift(full);
  writeLocalStains(all);
  return full;
}

export async function getStainTreatmentRecords(userId: string): Promise<StainTreatmentRecord[]> {
  const db = await getDb();
  if (db) {
    try {
      return await db
        .select()
        .from(stainTreatmentRecords)
        .where(eq(stainTreatmentRecords.userId, userId))
        .orderBy(desc(stainTreatmentRecords.createdAt));
    } catch (err) {
      console.warn("[Database] MySQL stains query failed:", err);
    }
  }
  return readLocalStains().filter(s => s.userId === userId);
}

export async function getClothingCareDashboardOverview(userId: string) {
  const wardrobe = await getUserWardrobe(userId, false);
  const careProfiles = await getUserCareProfiles(userId);
  const careProfileMap = new Map(careProfiles.map(p => [p.garmentId, p]));

  let totalWithCareProfile = 0;
  let totalMissingCare = 0;
  let totalDelicate = 0;
  let totalDryCleanOnly = 0;
  let totalNeedingRepair = 0;
  let totalNeedingWash = 0;

  for (const item of wardrobe) {
    const profile = careProfileMap.get(item.id);
    const fabric = (profile?.fabric || item.fabric || "").toLowerCase();
    const condition = (item.condition || "").toLowerCase();

    if (profile) totalWithCareProfile++;
    else totalMissingCare++;

    if (/silk|wool|cashmere|velvet|chiffon|lace/i.test(fabric) || (profile?.washingMethod || "").toLowerCase().includes("hand")) {
      totalDelicate++;
    }
    if ((profile?.washingMethod || "").toLowerCase().includes("dry clean") || /leather|suede/i.test(fabric)) {
      totalDryCleanOnly++;
    }
    if (condition.includes("repair")) {
      totalNeedingRepair++;
    }
    if (condition.includes("washing") || (item.wearCount ?? 0) >= 3) {
      totalNeedingWash++;
    }
  }

  return {
    totalGarments: wardrobe.length,
    totalWithCareProfile,
    totalMissingCare,
    totalDelicate,
    totalDryCleanOnly,
    totalNeedingRepair,
    totalNeedingWash,
  };
}

// -------------------------------------------------------------
// STAGE 09 — SMART LAUNDRY PLANNER & AUTOMATED LAUNDRY PERSISTENCE
// -------------------------------------------------------------
const LOCAL_LAUNDRY_LOADS_FILE = path.join(LOCAL_DATA_DIR, "laundry_loads.json");
const LOCAL_LAUNDRY_ITEMS_FILE = path.join(LOCAL_DATA_DIR, "laundry_load_items.json");
const LOCAL_LAUNDRY_REMINDERS_FILE = path.join(LOCAL_DATA_DIR, "laundry_reminders.json");
const LOCAL_LAUNDRY_PREFERENCES_FILE = path.join(LOCAL_DATA_DIR, "laundry_preferences.json");

function readLocalLaundryLoads(): LaundryLoad[] {
  ensureDataDir();
  if (!fs.existsSync(LOCAL_LAUNDRY_LOADS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOCAL_LAUNDRY_LOADS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalLaundryLoads(items: LaundryLoad[]): void {
  ensureDataDir();
  fs.writeFileSync(LOCAL_LAUNDRY_LOADS_FILE, JSON.stringify(items, null, 2), "utf-8");
}

function readLocalLaundryItems(): LaundryLoadItem[] {
  ensureDataDir();
  if (!fs.existsSync(LOCAL_LAUNDRY_ITEMS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOCAL_LAUNDRY_ITEMS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalLaundryItems(items: LaundryLoadItem[]): void {
  ensureDataDir();
  fs.writeFileSync(LOCAL_LAUNDRY_ITEMS_FILE, JSON.stringify(items, null, 2), "utf-8");
}

function readLocalLaundryReminders(): LaundryReminder[] {
  ensureDataDir();
  if (!fs.existsSync(LOCAL_LAUNDRY_REMINDERS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOCAL_LAUNDRY_REMINDERS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalLaundryReminders(items: LaundryReminder[]): void {
  ensureDataDir();
  fs.writeFileSync(LOCAL_LAUNDRY_REMINDERS_FILE, JSON.stringify(items, null, 2), "utf-8");
}

function readLocalLaundryPreferences(): LaundryPreference[] {
  ensureDataDir();
  if (!fs.existsSync(LOCAL_LAUNDRY_PREFERENCES_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOCAL_LAUNDRY_PREFERENCES_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalLaundryPreferences(items: LaundryPreference[]): void {
  ensureDataDir();
  fs.writeFileSync(LOCAL_LAUNDRY_PREFERENCES_FILE, JSON.stringify(items, null, 2), "utf-8");
}

export type InsertLaundryLoadInput = Omit<InsertLaundryLoad, "id"> & { id?: string };
export type InsertLaundryLoadItemInput = Omit<InsertLaundryLoadItem, "id" | "loadId"> & { id?: string; loadId?: string };
export type InsertLaundryReminderInput = Omit<InsertLaundryReminder, "id"> & { id?: string };
export type InsertLaundryPreferenceInput = Omit<InsertLaundryPreference, "id"> & { id?: string };

export type LaundryLoadWithItems = LaundryLoad & {
  items: LaundryLoadItem[];
};

export async function createLaundryLoad(
  load: InsertLaundryLoadInput,
  items: InsertLaundryLoadItemInput[]
): Promise<LaundryLoadWithItems> {
  const db = await getDb();
  const now = new Date();
  const loadId = load.id || `load-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

  const fullLoad: LaundryLoad = {
    id: loadId,
    userId: load.userId,
    title: load.title,
    loadType: load.loadType,
    status: load.status || "Planned",
    washingMethod: load.washingMethod,
    temperature: load.temperature,
    recommendedCycle: load.recommendedCycle || "Normal / Daily",
    spinSpeed: load.spinSpeed || "800 RPM",
    detergentRecommendation: load.detergentRecommendation ?? null,
    fabricSoftener: load.fabricSoftener || "Safe to use",
    bleaching: load.bleaching || "Do not bleach",
    dryingMethod: load.dryingMethod || "Air dry",
    specialPrecautions: load.specialPrecautions ?? null,
    explanation: load.explanation ?? null,
    scheduledDate: load.scheduledDate ?? null,
    scheduledTime: load.scheduledTime ?? null,
    laundryFacility: load.laundryFacility || "personal_machine",
    notes: load.notes ?? null,
    startedAt: load.startedAt ? new Date(load.startedAt) : null,
    completedAt: load.completedAt ? new Date(load.completedAt) : null,
    createdAt: now,
    updatedAt: now,
  };

  const fullItems: LaundryLoadItem[] = (items || []).map(item => ({
    id: item.id || `item-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    loadId,
    garmentId: item.garmentId,
    userId: item.userId,
    garmentName: item.garmentName ?? null,
    garmentCategory: item.garmentCategory ?? null,
    fabric: item.fabric ?? null,
    primaryColor: item.primaryColor ?? null,
    imageUrl: item.imageUrl ?? null,
    itemStatus: item.itemStatus || "Planned",
    createdAt: now,
  }));

  if (db) {
    try {
      await db.insert(laundryLoads).values(fullLoad);
      if (fullItems.length > 0) {
        await db.insert(laundryLoadItems).values(fullItems);
      }
    } catch (err) {
      console.warn("[Database] MySQL laundry load save failed:", err);
    }
  }

  // Local fallback save
  const allLoads = readLocalLaundryLoads();
  allLoads.unshift(fullLoad);
  writeLocalLaundryLoads(allLoads);

  const allItems = readLocalLaundryItems();
  allItems.unshift(...fullItems);
  writeLocalLaundryItems(allItems);

  // Update included garments' laundry status to Scheduled
  for (const item of fullItems) {
    await updateGarmentLaundryStatus(item.garmentId, item.userId, "Scheduled");
  }

  return {
    ...fullLoad,
    items: fullItems,
  };
}

export async function getUserLaundryLoads(userId: string): Promise<LaundryLoadWithItems[]> {
  const db = await getDb();
  let loadsList: LaundryLoad[] = [];
  let itemsList: LaundryLoadItem[] = [];

  if (db) {
    try {
      loadsList = await db
        .select()
        .from(laundryLoads)
        .where(eq(laundryLoads.userId, userId))
        .orderBy(desc(laundryLoads.createdAt));
      itemsList = await db
        .select()
        .from(laundryLoadItems)
        .where(eq(laundryLoadItems.userId, userId));
    } catch (err) {
      console.warn("[Database] MySQL loads query failed, using local:", err);
    }
  }

  if (loadsList.length === 0) {
    loadsList = readLocalLaundryLoads().filter(l => l.userId === userId);
    itemsList = readLocalLaundryItems().filter(i => i.userId === userId);
  }

  const itemsMap = new Map<string, LaundryLoadItem[]>();
  for (const item of itemsList) {
    const arr = itemsMap.get(item.loadId) || [];
    arr.push(item);
    itemsMap.set(item.loadId, arr);
  }

  return loadsList.map(load => ({
    ...load,
    items: itemsMap.get(load.id) || [],
  }));
}

export async function getLaundryLoad(loadId: string, userId: string): Promise<LaundryLoadWithItems | undefined> {
  const all = await getUserLaundryLoads(userId);
  return all.find(l => l.id === loadId);
}

export async function updateLaundryLoadStatus(
  loadId: string,
  userId: string,
  newStatus: string
): Promise<LaundryLoadWithItems | undefined> {
  const db = await getDb();
  const now = new Date();

  const patch: Partial<LaundryLoad> = {
    status: newStatus,
    updatedAt: now,
  };

  if (newStatus === "Washing" && !patch.startedAt) {
    patch.startedAt = now;
  }
  if (newStatus === "Completed" || newStatus === "Washing Completed") {
    patch.completedAt = now;
  }

  if (db) {
    try {
      await db
        .update(laundryLoads)
        .set(patch)
        .where(and(eq(laundryLoads.id, loadId), eq(laundryLoads.userId, userId)));
    } catch (err) {
      console.warn("[Database] MySQL update laundry load failed:", err);
    }
  }

  const allLoads = readLocalLaundryLoads();
  const targetLoad = allLoads.find(l => l.id === loadId && l.userId === userId);
  if (targetLoad) {
    Object.assign(targetLoad, patch);
    writeLocalLaundryLoads(allLoads);
  }

  // Retrieve load items
  const allItems = readLocalLaundryItems();
  const loadItems = allItems.filter(i => i.loadId === loadId && i.userId === userId);

  // Map load status to garment laundry status
  let garmentStatus = "Scheduled";
  if (newStatus === "Ready") garmentStatus = "Ready for Washing";
  else if (newStatus === "Washing") garmentStatus = "Washing";
  else if (newStatus === "Washing Completed") garmentStatus = "Washing Completed";
  else if (newStatus === "Needs Drying") garmentStatus = "Needs Drying";
  else if (newStatus === "Drying") garmentStatus = "Drying";
  else if (newStatus === "Drying Completed") garmentStatus = "Drying Completed";
  else if (newStatus === "Needs Ironing") garmentStatus = "Needs Ironing";
  else if (newStatus === "Completed") garmentStatus = "Clean";

  for (const item of loadItems) {
    await updateGarmentLaundryStatus(item.garmentId, userId, garmentStatus);

    // If washing completed or completed, log Stage 08 maintenance record & reset wear count
    if (newStatus === "Washing Completed" || newStatus === "Completed") {
      await logGarmentMaintenance({
        garmentId: item.garmentId,
        userId,
        actionType: "wash",
        previousCondition: "Needs Washing",
        newCondition: "Clean",
        notes: `Washed in load "${targetLoad?.title || loadId}" at ${targetLoad?.temperature || "30°C"}`,
      });

      // Reset wear count on wardrobe item
      await updateWardrobeItem(item.garmentId, userId, {
        wearCount: 0,
        condition: "Good",
      });
    }
  }

  return await getLaundryLoad(loadId, userId);
}

export async function deleteLaundryLoad(loadId: string, userId: string): Promise<boolean> {
  const db = await getDb();
  if (db) {
    try {
      await db.delete(laundryLoadItems).where(and(eq(laundryLoadItems.loadId, loadId), eq(laundryLoadItems.userId, userId)));
      await db.delete(laundryLoads).where(and(eq(laundryLoads.id, loadId), eq(laundryLoads.userId, userId)));
    } catch (err) {
      console.warn("[Database] MySQL delete load failed:", err);
    }
  }

  const allItems = readLocalLaundryItems();
  const loadItems = allItems.filter(i => i.loadId === loadId && i.userId === userId);
  const remItems = allItems.filter(i => !(i.loadId === loadId && i.userId === userId));
  writeLocalLaundryItems(remItems);

  const allLoads = readLocalLaundryLoads();
  const remLoads = allLoads.filter(l => !(l.id === loadId && l.userId === userId));
  writeLocalLaundryLoads(remLoads);

  // Reset garment laundryStatus to Needs Washing
  for (const item of loadItems) {
    await updateGarmentLaundryStatus(item.garmentId, userId, "Needs Washing");
  }

  return true;
}

export async function updateGarmentLaundryStatus(
  garmentId: string,
  userId: string,
  laundryStatus: string
): Promise<boolean> {
  const db = await getDb();
  if (db) {
    try {
      await db
        .update(wardrobeItems)
        .set({ laundryStatus, updatedAt: new Date() })
        .where(and(eq(wardrobeItems.id, garmentId), eq(wardrobeItems.userId, userId)));
    } catch (err) {
      console.warn("[Database] MySQL update garment laundryStatus failed:", err);
    }
  }

  const wardrobe = readLocalWardrobe();
  const item = wardrobe.find(w => w.id === garmentId && w.userId === userId);
  if (item) {
    item.laundryStatus = laundryStatus;
    if (laundryStatus === "Clean" || laundryStatus === "Ready to Wear") {
      item.condition = "Good";
    } else if (laundryStatus === "Needs Washing") {
      item.condition = "Needs Washing";
    }
    writeLocalWardrobe(wardrobe);
  }

  return true;
}

export async function bulkUpdateGarmentLaundryStatus(
  garmentIds: string[],
  userId: string,
  laundryStatus: string
): Promise<number> {
  let count = 0;
  for (const id of garmentIds) {
    await updateGarmentLaundryStatus(id, userId, laundryStatus);
    count++;
  }
  return count;
}

export async function getUserLaundryReminders(userId: string): Promise<LaundryReminder[]> {
  const db = await getDb();
  if (db) {
    try {
      return await db
        .select()
        .from(laundryReminders)
        .where(and(eq(laundryReminders.userId, userId), eq(laundryReminders.isDismissed, 0)))
        .orderBy(desc(laundryReminders.createdAt));
    } catch (err) {
      console.warn("[Database] MySQL reminders query failed:", err);
    }
  }
  return readLocalLaundryReminders().filter(r => r.userId === userId && !r.isDismissed);
}

export async function createLaundryReminder(
  reminder: InsertLaundryReminderInput
): Promise<LaundryReminder> {
  const db = await getDb();
  const now = new Date();
  const full: LaundryReminder = {
    id: reminder.id || `rem-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    userId: reminder.userId,
    loadId: reminder.loadId ?? null,
    title: reminder.title,
    message: reminder.message,
    type: reminder.type || "scheduled",
    isRead: reminder.isRead || 0,
    isDismissed: reminder.isDismissed || 0,
    dueAt: reminder.dueAt ? new Date(reminder.dueAt) : null,
    createdAt: now,
  };

  if (db) {
    try {
      await db.insert(laundryReminders).values(full);
    } catch (err) {
      console.warn("[Database] MySQL reminder insert failed:", err);
    }
  }

  const all = readLocalLaundryReminders();
  all.unshift(full);
  writeLocalLaundryReminders(all);
  return full;
}

export async function dismissLaundryReminder(reminderId: string, userId: string): Promise<boolean> {
  const db = await getDb();
  if (db) {
    try {
      await db
        .update(laundryReminders)
        .set({ isDismissed: 1 })
        .where(and(eq(laundryReminders.id, reminderId), eq(laundryReminders.userId, userId)));
    } catch (err) {
      console.warn("[Database] MySQL dismiss reminder failed:", err);
    }
  }

  const all = readLocalLaundryReminders();
  const target = all.find(r => r.id === reminderId && r.userId === userId);
  if (target) {
    target.isDismissed = 1;
    writeLocalLaundryReminders(all);
  }
  return true;
}

export async function getUserLaundryPreferences(userId: string): Promise<LaundryPreference> {
  const db = await getDb();
  if (db) {
    try {
      const results = await db
        .select()
        .from(laundryPreferences)
        .where(eq(laundryPreferences.userId, userId))
        .limit(1);
      if (results.length > 0) return results[0];
    } catch (err) {
      console.warn("[Database] MySQL preferences query failed:", err);
    }
  }

  const all = readLocalLaundryPreferences();
  const existing = all.find(p => p.userId === userId);
  if (existing) return existing;

  // Default preferences
  return {
    id: `pref-${userId}`,
    userId,
    facilityType: "personal_machine",
    preferredWashDays: JSON.stringify(["Saturday", "Sunday"]),
    ecoMode: 1,
    availableCycles: JSON.stringify(["Cottons Normal", "Delicates", "Quick 30", "Synthetics"]),
    notificationsEnabled: 1,
    updatedAt: new Date(),
  };
}

export async function upsertUserLaundryPreferences(
  prefs: InsertLaundryPreferenceInput
): Promise<LaundryPreference> {
  const db = await getDb();
  const now = new Date();
  const full: LaundryPreference = {
    id: prefs.id || `pref-${prefs.userId}`,
    userId: prefs.userId,
    facilityType: prefs.facilityType || "personal_machine",
    preferredWashDays: prefs.preferredWashDays ?? JSON.stringify(["Saturday", "Sunday"]),
    ecoMode: prefs.ecoMode !== undefined ? Number(prefs.ecoMode) : 1,
    availableCycles: prefs.availableCycles ?? JSON.stringify(["Cottons Normal", "Delicates", "Quick 30"]),
    notificationsEnabled: prefs.notificationsEnabled !== undefined ? Number(prefs.notificationsEnabled) : 1,
    updatedAt: now,
  };

  if (db) {
    try {
      await db
        .insert(laundryPreferences)
        .values(full)
        .onDuplicateKeyUpdate({
          set: {
            ...full,
            updatedAt: now,
          },
        });
    } catch (err) {
      console.warn("[Database] MySQL upsert preferences failed:", err);
    }
  }

  const all = readLocalLaundryPreferences();
  const idx = all.findIndex(p => p.userId === prefs.userId);
  if (idx >= 0) all[idx] = full;
  else all.push(full);
  writeLocalLaundryPreferences(all);
  return full;
}

export async function getSmartLaundryDashboardOverview(userId: string) {
  const wardrobe = await getUserWardrobe(userId, false);
  const careProfiles = await getUserCareProfiles(userId);
  const careMap = new Map(careProfiles.map(p => [p.garmentId, p]));
  const loads = await getUserLaundryLoads(userId);
  const reminders = await getUserLaundryReminders(userId);

  let totalNeedingWash = 0;
  let totalReadyForWash = 0;
  let totalDelicate = 0;
  let totalHandWash = 0;
  let totalDryCleanOnly = 0;

  for (const item of wardrobe) {
    const care = careMap.get(item.id);
    const fabric = (care?.fabric || item.fabric || "").toLowerCase();
    const method = (care?.washingMethod || "").toLowerCase();
    const status = (item.laundryStatus || "").toLowerCase();
    const cond = (item.condition || "").toLowerCase();

    if (
      status === "needs washing" ||
      cond.includes("washing") ||
      (item.wearCount ?? 0) >= 3
    ) {
      totalNeedingWash++;
    }
    if (status === "ready for washing" || status === "scheduled") {
      totalReadyForWash++;
    }
    if (/silk|wool|cashmere|velvet|chiffon|lace/i.test(fabric) || method.includes("delicate")) {
      totalDelicate++;
    }
    if (method.includes("hand wash") || /silk|cashmere/i.test(fabric)) {
      totalHandWash++;
    }
    if (method.includes("dry clean") || /leather|suede/i.test(fabric)) {
      totalDryCleanOnly++;
    }
  }

  const activeLoads = loads.filter(l => l.status !== "Completed" && l.status !== "Cancelled");
  const scheduledLoads = loads.filter(l => l.status === "Planned" || l.status === "Ready");
  const completedLoads = loads.filter(l => l.status === "Completed");

  return {
    totalWardrobeGarments: wardrobe.length,
    totalNeedingWash,
    totalReadyForWash,
    totalDelicate,
    totalHandWash,
    totalDryCleanOnly,
    totalScheduledLoads: scheduledLoads.length,
    totalActiveLoads: activeLoads.length,
    totalCompletedLoads: completedLoads.length,
    activeLoads,
    recentCompletedLoads: completedLoads.slice(0, 5),
    reminders,
  };
}

// -------------------------------------------------------------
// STAGE 10 — SUSTAINABILITY, WARDROBE ANALYTICS & LIFECYCLE PERSISTENCE
// -------------------------------------------------------------
const LOCAL_USAGE_LOGS_FILE = path.join(LOCAL_DATA_DIR, "usage_logs.json");
const LOCAL_EXPENSES_FILE = path.join(LOCAL_DATA_DIR, "clothing_expenses.json");
const LOCAL_DISPOSALS_FILE = path.join(LOCAL_DATA_DIR, "garment_disposals.json");
const LOCAL_SUSTAINABILITY_GOALS_FILE = path.join(LOCAL_DATA_DIR, "sustainability_goals.json");

function readLocalUsageLogs(): GarmentUsageLog[] {
  ensureDataDir();
  if (!fs.existsSync(LOCAL_USAGE_LOGS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOCAL_USAGE_LOGS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalUsageLogs(items: GarmentUsageLog[]): void {
  ensureDataDir();
  fs.writeFileSync(LOCAL_USAGE_LOGS_FILE, JSON.stringify(items, null, 2), "utf-8");
}

function readLocalExpenses(): ClothingExpense[] {
  ensureDataDir();
  if (!fs.existsSync(LOCAL_EXPENSES_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOCAL_EXPENSES_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalExpenses(items: ClothingExpense[]): void {
  ensureDataDir();
  fs.writeFileSync(LOCAL_EXPENSES_FILE, JSON.stringify(items, null, 2), "utf-8");
}

function readLocalDisposals(): GarmentDisposal[] {
  ensureDataDir();
  if (!fs.existsSync(LOCAL_DISPOSALS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOCAL_DISPOSALS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalDisposals(items: GarmentDisposal[]): void {
  ensureDataDir();
  fs.writeFileSync(LOCAL_DISPOSALS_FILE, JSON.stringify(items, null, 2), "utf-8");
}

function readLocalSustainabilityGoals(): SustainabilityGoal[] {
  ensureDataDir();
  if (!fs.existsSync(LOCAL_SUSTAINABILITY_GOALS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOCAL_SUSTAINABILITY_GOALS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalSustainabilityGoals(items: SustainabilityGoal[]): void {
  ensureDataDir();
  fs.writeFileSync(LOCAL_SUSTAINABILITY_GOALS_FILE, JSON.stringify(items, null, 2), "utf-8");
}

export type InsertGarmentUsageLogInput = Omit<InsertGarmentUsageLog, "id"> & { id?: string };
export type InsertClothingExpenseInput = Omit<InsertClothingExpense, "id"> & { id?: string };
export type InsertGarmentDisposalInput = Omit<InsertGarmentDisposal, "id"> & { id?: string };
export type InsertSustainabilityGoalInput = Omit<InsertSustainabilityGoal, "id"> & { id?: string };

export async function logGarmentUsage(log: InsertGarmentUsageLogInput): Promise<GarmentUsageLog> {
  const db = await getDb();
  const now = new Date();
  const fullLog: GarmentUsageLog = {
    id: log.id || `use-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    garmentId: log.garmentId,
    userId: log.userId,
    outfitId: log.outfitId ?? null,
    wornDate: log.wornDate || now.toISOString().split("T")[0],
    occasion: log.occasion ?? null,
    notes: log.notes ?? null,
    createdAt: now,
  };

  if (db) {
    try {
      await db.insert(garmentUsageLogs).values(fullLog);
    } catch (err) {
      console.warn("[Database] MySQL insert usage log failed:", err);
    }
  }

  const allLogs = readLocalUsageLogs();
  allLogs.unshift(fullLog);
  writeLocalUsageLogs(allLogs);

  // Automatically increment wearCount on wardrobeItem and update lastWornAt
  const wardrobe = readLocalWardrobe();
  const item = wardrobe.find(w => w.id === log.garmentId && w.userId === log.userId);
  if (item) {
    const updatedWearCount = (item.wearCount ?? 0) + 1;
    item.wearCount = updatedWearCount;
    item.lastWornAt = now;
    if (updatedWearCount >= 3) {
      item.condition = "Needs Washing";
      item.laundryStatus = "Needs Washing";
    }
    writeLocalWardrobe(wardrobe);
  }

  if (db) {
    try {
      await db
        .update(wardrobeItems)
        .set({
          wearCount: sql`${wardrobeItems.wearCount} + 1`,
          lastWornAt: now,
          updatedAt: now,
        })
        .where(and(eq(wardrobeItems.id, log.garmentId), eq(wardrobeItems.userId, log.userId)));
    } catch (err) {
      console.warn("[Database] MySQL update garment wear count failed:", err);
    }
  }

  return fullLog;
}

export async function getGarmentUsageLogs(
  userId: string,
  garmentId?: string
): Promise<GarmentUsageLog[]> {
  const db = await getDb();
  if (db) {
    try {
      if (garmentId) {
        return await db
          .select()
          .from(garmentUsageLogs)
          .where(and(eq(garmentUsageLogs.garmentId, garmentId), eq(garmentUsageLogs.userId, userId)))
          .orderBy(desc(garmentUsageLogs.createdAt));
      }
      return await db
        .select()
        .from(garmentUsageLogs)
        .where(eq(garmentUsageLogs.userId, userId))
        .orderBy(desc(garmentUsageLogs.createdAt));
    } catch (err) {
      console.warn("[Database] MySQL query usage logs failed:", err);
    }
  }

  const all = readLocalUsageLogs().filter(l => l.userId === userId);
  if (garmentId) return all.filter(l => l.garmentId === garmentId);
  return all;
}

export async function addClothingExpense(
  expense: InsertClothingExpenseInput
): Promise<ClothingExpense> {
  const db = await getDb();
  const now = new Date();
  const full: ClothingExpense = {
    id: expense.id || `exp-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    userId: expense.userId,
    garmentId: expense.garmentId ?? null,
    title: expense.title,
    expenseType: expense.expenseType,
    category: expense.category,
    amount: expense.amount,
    currency: expense.currency || "INR",
    brand: expense.brand ?? null,
    expenseDate: expense.expenseDate || now.toISOString().split("T")[0],
    notes: expense.notes ?? null,
    createdAt: now,
  };

  if (db) {
    try {
      await db.insert(clothingExpenses).values(full);
    } catch (err) {
      console.warn("[Database] MySQL insert expense failed:", err);
    }
  }

  const all = readLocalExpenses();
  all.unshift(full);
  writeLocalExpenses(all);

  // If linked to a garment and is a purchase, update purchasePrice on garment if unset
  if (expense.garmentId && expense.expenseType === "purchase") {
    await updateGarmentPurchasePrice(expense.garmentId, expense.userId, expense.amount);
  }

  return full;
}

export async function getUserClothingExpenses(userId: string): Promise<ClothingExpense[]> {
  const db = await getDb();
  if (db) {
    try {
      return await db
        .select()
        .from(clothingExpenses)
        .where(eq(clothingExpenses.userId, userId))
        .orderBy(desc(clothingExpenses.createdAt));
    } catch (err) {
      console.warn("[Database] MySQL query expenses failed:", err);
    }
  }
  return readLocalExpenses().filter(e => e.userId === userId);
}

export async function deleteClothingExpense(id: string, userId: string): Promise<boolean> {
  const db = await getDb();
  if (db) {
    try {
      await db
        .delete(clothingExpenses)
        .where(and(eq(clothingExpenses.id, id), eq(clothingExpenses.userId, userId)));
    } catch (err) {
      console.warn("[Database] MySQL delete expense failed:", err);
    }
  }

  const all = readLocalExpenses().filter(e => !(e.id === id && e.userId === userId));
  writeLocalExpenses(all);
  return true;
}

export async function recordGarmentDisposal(
  disposal: InsertGarmentDisposalInput
): Promise<GarmentDisposal> {
  const db = await getDb();
  const now = new Date();
  const full: GarmentDisposal = {
    id: disposal.id || `disp-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    garmentId: disposal.garmentId,
    userId: disposal.userId,
    disposalType: disposal.disposalType,
    destination: disposal.destination ?? null,
    disposalDate: disposal.disposalDate || now.toISOString().split("T")[0],
    reason: disposal.reason ?? null,
    notes: disposal.notes ?? null,
    createdAt: now,
  };

  if (db) {
    try {
      await db.insert(garmentDisposals).values(full);
    } catch (err) {
      console.warn("[Database] MySQL insert disposal failed:", err);
    }
  }

  const all = readLocalDisposals();
  all.unshift(full);
  writeLocalDisposals(all);

  // Update garment lifecycle status in wardrobe
  const statusMap: Record<string, string> = {
    donated: "Donated",
    recycled: "Recycled",
    discarded: "Discarded",
  };
  const targetStatus = statusMap[disposal.disposalType] || "Donated";
  await updateGarmentLifecycleStatus(disposal.garmentId, disposal.userId, targetStatus);

  return full;
}

export async function getUserGarmentDisposals(userId: string): Promise<GarmentDisposal[]> {
  const db = await getDb();
  if (db) {
    try {
      return await db
        .select()
        .from(garmentDisposals)
        .where(eq(garmentDisposals.userId, userId))
        .orderBy(desc(garmentDisposals.createdAt));
    } catch (err) {
      console.warn("[Database] MySQL query disposals failed:", err);
    }
  }
  return readLocalDisposals().filter(d => d.userId === userId);
}

export async function updateGarmentLifecycleStatus(
  garmentId: string,
  userId: string,
  lifecycleStatus: string
): Promise<boolean> {
  const db = await getDb();
  const now = new Date();
  const isDisposed = ["Donated", "Recycled", "Discarded"].includes(lifecycleStatus);

  if (db) {
    try {
      await db
        .update(wardrobeItems)
        .set({
          lifecycleStatus,
          isArchived: isDisposed ? 1 : 0,
          updatedAt: now,
        })
        .where(and(eq(wardrobeItems.id, garmentId), eq(wardrobeItems.userId, userId)));
    } catch (err) {
      console.warn("[Database] MySQL update garment lifecycle failed:", err);
    }
  }

  const wardrobe = readLocalWardrobe();
  const item = wardrobe.find(w => w.id === garmentId && w.userId === userId);
  if (item) {
    item.lifecycleStatus = lifecycleStatus;
    if (isDisposed) {
      item.isArchived = 1;
    }
    writeLocalWardrobe(wardrobe);
  }

  return true;
}

export async function updateGarmentPurchasePrice(
  garmentId: string,
  userId: string,
  purchasePrice: string
): Promise<boolean> {
  const db = await getDb();
  const now = new Date();

  if (db) {
    try {
      await db
        .update(wardrobeItems)
        .set({ purchasePrice, updatedAt: now })
        .where(and(eq(wardrobeItems.id, garmentId), eq(wardrobeItems.userId, userId)));
    } catch (err) {
      console.warn("[Database] MySQL update garment purchase price failed:", err);
    }
  }

  const wardrobe = readLocalWardrobe();
  const item = wardrobe.find(w => w.id === garmentId && w.userId === userId);
  if (item) {
    item.purchasePrice = purchasePrice;
    writeLocalWardrobe(wardrobe);
  }

  return true;
}

export async function getUserSustainabilityGoals(userId: string): Promise<SustainabilityGoal> {
  const db = await getDb();
  if (db) {
    try {
      const results = await db
        .select()
        .from(sustainabilityGoals)
        .where(eq(sustainabilityGoals.userId, userId))
        .limit(1);
      if (results.length > 0) return results[0];
    } catch (err) {
      console.warn("[Database] MySQL query sustainability goals failed:", err);
    }
  }

  const all = readLocalSustainabilityGoals();
  const existing = all.find(g => g.userId === userId);
  if (existing) return existing;

  // Defaults
  return {
    id: `goal-${userId}`,
    userId,
    monthlyBudget: "5000",
    currency: "INR",
    targetUtilizationRate: 70,
    noBuyChallengeActive: 0,
    noBuyTargetDays: 30,
    noBuyStartDate: null,
    notes: null,
    updatedAt: new Date(),
  };
}

export async function upsertUserSustainabilityGoals(
  goals: InsertSustainabilityGoalInput
): Promise<SustainabilityGoal> {
  const db = await getDb();
  const now = new Date();
  const full: SustainabilityGoal = {
    id: goals.id || `goal-${goals.userId}`,
    userId: goals.userId,
    monthlyBudget: goals.monthlyBudget ?? "5000",
    currency: goals.currency || "INR",
    targetUtilizationRate: goals.targetUtilizationRate ?? 70,
    noBuyChallengeActive: goals.noBuyChallengeActive ?? 0,
    noBuyTargetDays: goals.noBuyTargetDays ?? 30,
    noBuyStartDate: goals.noBuyStartDate ?? null,
    notes: goals.notes ?? null,
    updatedAt: now,
  };

  if (db) {
    try {
      await db
        .insert(sustainabilityGoals)
        .values(full)
        .onDuplicateKeyUpdate({
          set: {
            ...full,
            updatedAt: now,
          },
        });
    } catch (err) {
      console.warn("[Database] MySQL upsert sustainability goals failed:", err);
    }
  }

  const all = readLocalSustainabilityGoals();
  const idx = all.findIndex(g => g.userId === goals.userId);
  if (idx >= 0) all[idx] = full;
  else all.push(full);
  writeLocalSustainabilityGoals(all);
  return full;
}

// -------------------------------------------------------------
// STAGE 11 — ADVANCED PERSONALIZATION, PRIVACY & NOTIFICATIONS PERSISTENCE
// -------------------------------------------------------------
const LOCAL_USER_PREFERENCES_FILE = path.join(LOCAL_DATA_DIR, "user_preferences.json");
const LOCAL_PRIVACY_SETTINGS_FILE = path.join(LOCAL_DATA_DIR, "privacy_settings.json");
const LOCAL_ONBOARDING_FILE = path.join(LOCAL_DATA_DIR, "user_onboarding.json");
const LOCAL_NOTIFICATIONS_FILE = path.join(LOCAL_DATA_DIR, "user_notifications.json");
const LOCAL_FEEDBACKS_FILE = path.join(LOCAL_DATA_DIR, "recommendation_feedbacks.json");

export type InsertUserPreferenceInput = Omit<InsertUserPreference, "id" | "createdAt" | "updatedAt"> & { id?: string };
export type InsertUserPrivacySettingInput = Omit<InsertUserPrivacySetting, "id" | "createdAt" | "updatedAt"> & { id?: string };
export type InsertUserOnboardingInput = Omit<InsertUserOnboarding, "id" | "createdAt" | "updatedAt"> & { id?: string };
export type InsertUserNotificationInput = Omit<InsertUserNotification, "id" | "createdAt"> & { id?: string };
export type InsertRecommendationFeedbackInput = Omit<InsertRecommendationFeedback, "id" | "createdAt"> & { id?: string };

function readLocalUserPreferences(): UserPreference[] {
  ensureDataDir();
  if (!fs.existsSync(LOCAL_USER_PREFERENCES_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOCAL_USER_PREFERENCES_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalUserPreferences(items: UserPreference[]): void {
  ensureDataDir();
  fs.writeFileSync(LOCAL_USER_PREFERENCES_FILE, JSON.stringify(items, null, 2), "utf-8");
}

function readLocalPrivacySettings(): UserPrivacySetting[] {
  ensureDataDir();
  if (!fs.existsSync(LOCAL_PRIVACY_SETTINGS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOCAL_PRIVACY_SETTINGS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalPrivacySettings(items: UserPrivacySetting[]): void {
  ensureDataDir();
  fs.writeFileSync(LOCAL_PRIVACY_SETTINGS_FILE, JSON.stringify(items, null, 2), "utf-8");
}

function readLocalOnboardings(): UserOnboarding[] {
  ensureDataDir();
  if (!fs.existsSync(LOCAL_ONBOARDING_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOCAL_ONBOARDING_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalOnboardings(items: UserOnboarding[]): void {
  ensureDataDir();
  fs.writeFileSync(LOCAL_ONBOARDING_FILE, JSON.stringify(items, null, 2), "utf-8");
}

function readLocalNotifications(): UserNotification[] {
  ensureDataDir();
  if (!fs.existsSync(LOCAL_NOTIFICATIONS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOCAL_NOTIFICATIONS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalNotifications(items: UserNotification[]): void {
  ensureDataDir();
  fs.writeFileSync(LOCAL_NOTIFICATIONS_FILE, JSON.stringify(items, null, 2), "utf-8");
}

function readLocalFeedbacks(): RecommendationFeedback[] {
  ensureDataDir();
  if (!fs.existsSync(LOCAL_FEEDBACKS_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(LOCAL_FEEDBACKS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalFeedbacks(items: RecommendationFeedback[]): void {
  ensureDataDir();
  fs.writeFileSync(LOCAL_FEEDBACKS_FILE, JSON.stringify(items, null, 2), "utf-8");
}

export function getDefaultUserPreferences(userId: string): UserPreference {
  const now = new Date();
  return {
    id: `pref-${userId}`,
    userId,
    fashionStyles: JSON.stringify(["Casual", "Smart casual"]),
    preferredColors: JSON.stringify(["Navy", "White", "Black", "Olive"]),
    avoidedColors: JSON.stringify([]),
    preferredFits: JSON.stringify(["Regular", "Relaxed"]),
    preferredOccasions: JSON.stringify(["Daily wear", "Office", "Casual"]),
    clothingCarePreferences: JSON.stringify({
      machineWash: true,
      handWashDelicates: true,
      dryCleaning: false,
      preferredDays: ["Sunday", "Wednesday"],
      reminders: true,
    }),
    sustainabilityPreferences: JSON.stringify({
      reducePurchases: true,
      reuseClothing: true,
      repairClothing: true,
      trackExpenses: true,
      targetUtilization: 70,
    }),
    currency: "INR",
    measurementUnit: "metric",
    timezone: "Asia/Kolkata",
    personalizationEnabled: 1,
    createdAt: now,
    updatedAt: now,
  };
}

export async function getUserPreferences(userId: string): Promise<UserPreference> {
  const db = await getDb();
  if (db) {
    try {
      const res = await db.select().from(userPreferences).where(eq(userPreferences.userId, userId)).limit(1);
      if (res.length > 0) return res[0];
    } catch (err) {
      console.warn("[Database] MySQL get preferences failed:", err);
    }
  }

  const all = readLocalUserPreferences();
  const existing = all.find(p => p.userId === userId);
  if (existing) return existing;

  return getDefaultUserPreferences(userId);
}

export async function upsertUserPreferences(input: InsertUserPreferenceInput): Promise<UserPreference> {
  const db = await getDb();
  const now = new Date();
  const full: UserPreference = {
    id: input.id || `pref-${input.userId}`,
    userId: input.userId,
    fashionStyles: input.fashionStyles ?? JSON.stringify(["Casual", "Smart casual"]),
    preferredColors: input.preferredColors ?? JSON.stringify([]),
    avoidedColors: input.avoidedColors ?? JSON.stringify([]),
    preferredFits: input.preferredFits ?? JSON.stringify(["Regular"]),
    preferredOccasions: input.preferredOccasions ?? JSON.stringify(["Daily wear"]),
    clothingCarePreferences: input.clothingCarePreferences ?? null,
    sustainabilityPreferences: input.sustainabilityPreferences ?? null,
    currency: input.currency || "INR",
    measurementUnit: input.measurementUnit || "metric",
    timezone: input.timezone || "Asia/Kolkata",
    personalizationEnabled: input.personalizationEnabled ?? 1,
    createdAt: now,
    updatedAt: now,
  };

  if (db) {
    try {
      await db
        .insert(userPreferences)
        .values(full)
        .onDuplicateKeyUpdate({
          set: {
            ...full,
            updatedAt: now,
          },
        });
    } catch (err) {
      console.warn("[Database] MySQL upsert preferences failed:", err);
    }
  }

  const all = readLocalUserPreferences();
  const idx = all.findIndex(p => p.userId === input.userId);
  if (idx >= 0) all[idx] = full;
  else all.push(full);
  writeLocalUserPreferences(all);

  return full;
}

export async function resetUserPreferences(userId: string): Promise<UserPreference> {
  const defaults = getDefaultUserPreferences(userId);
  return await upsertUserPreferences(defaults);
}

export async function getUserPrivacySettings(userId: string): Promise<UserPrivacySetting> {
  const db = await getDb();
  if (db) {
    try {
      const res = await db.select().from(userPrivacySettings).where(eq(userPrivacySettings.userId, userId)).limit(1);
      if (res.length > 0) return res[0];
    } catch (err) {
      console.warn("[Database] MySQL get privacy settings failed:", err);
    }
  }

  const all = readLocalPrivacySettings();
  const existing = all.find(s => s.userId === userId);
  if (existing) return existing;

  const now = new Date();
  return {
    id: `priv-${userId}`,
    userId,
    facePhotoConsent: 0,
    bodyProfileConsent: 1,
    imageRetentionDays: 90,
    analyticsConsent: 1,
    aiProcessingConsent: 1,
    createdAt: now,
    updatedAt: now,
  };
}

export async function upsertUserPrivacySettings(input: InsertUserPrivacySettingInput): Promise<UserPrivacySetting> {
  const db = await getDb();
  const now = new Date();
  const full: UserPrivacySetting = {
    id: input.id || `priv-${input.userId}`,
    userId: input.userId,
    facePhotoConsent: input.facePhotoConsent ?? 0,
    bodyProfileConsent: input.bodyProfileConsent ?? 1,
    imageRetentionDays: input.imageRetentionDays ?? 90,
    analyticsConsent: input.analyticsConsent ?? 1,
    aiProcessingConsent: input.aiProcessingConsent ?? 1,
    createdAt: now,
    updatedAt: now,
  };

  if (db) {
    try {
      await db
        .insert(userPrivacySettings)
        .values(full)
        .onDuplicateKeyUpdate({
          set: {
            ...full,
            updatedAt: now,
          },
        });
    } catch (err) {
      console.warn("[Database] MySQL upsert privacy settings failed:", err);
    }
  }

  const all = readLocalPrivacySettings();
  const idx = all.findIndex(s => s.userId === input.userId);
  if (idx >= 0) all[idx] = full;
  else all.push(full);
  writeLocalPrivacySettings(all);

  return full;
}

export async function getUserOnboarding(userId: string): Promise<UserOnboarding> {
  const db = await getDb();
  if (db) {
    try {
      const res = await db.select().from(userOnboardings).where(eq(userOnboardings.userId, userId)).limit(1);
      if (res.length > 0) return res[0];
    } catch (err) {
      console.warn("[Database] MySQL get onboarding failed:", err);
    }
  }

  const all = readLocalOnboardings();
  const existing = all.find(o => o.userId === userId);
  if (existing) return existing;

  const now = new Date();
  return {
    id: `onb-${userId}`,
    userId,
    isCompleted: 0,
    currentStep: 1,
    skippedSteps: JSON.stringify([]),
    completedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

export async function upsertUserOnboarding(input: InsertUserOnboardingInput): Promise<UserOnboarding> {
  const db = await getDb();
  const now = new Date();
  const full: UserOnboarding = {
    id: input.id || `onb-${input.userId}`,
    userId: input.userId,
    isCompleted: input.isCompleted ?? 0,
    currentStep: input.currentStep ?? 1,
    skippedSteps: input.skippedSteps ?? JSON.stringify([]),
    completedAt: input.completedAt ?? (input.isCompleted ? now : null),
    createdAt: now,
    updatedAt: now,
  };

  if (db) {
    try {
      await db
        .insert(userOnboardings)
        .values(full)
        .onDuplicateKeyUpdate({
          set: {
            ...full,
            updatedAt: now,
          },
        });
    } catch (err) {
      console.warn("[Database] MySQL upsert onboarding failed:", err);
    }
  }

  const all = readLocalOnboardings();
  const idx = all.findIndex(o => o.userId === input.userId);
  if (idx >= 0) all[idx] = full;
  else all.push(full);
  writeLocalOnboardings(all);

  return full;
}

export async function getUserNotifications(
  userId: string,
  category?: string,
  unreadOnly?: boolean
): Promise<UserNotification[]> {
  const db = await getDb();
  if (db) {
    try {
      const conditions = [eq(userNotifications.userId, userId), eq(userNotifications.isDismissed, 0)];
      if (category && category !== "all") conditions.push(eq(userNotifications.category, category));
      if (unreadOnly) conditions.push(eq(userNotifications.isRead, 0));

      return await db
        .select()
        .from(userNotifications)
        .where(and(...conditions))
        .orderBy(desc(userNotifications.createdAt));
    } catch (err) {
      console.warn("[Database] MySQL get notifications failed:", err);
    }
  }

  let list = readLocalNotifications().filter(n => n.userId === userId && n.isDismissed === 0);
  if (category && category !== "all") list = list.filter(n => n.category === category);
  if (unreadOnly) list = list.filter(n => n.isRead === 0);
  return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function createUserNotification(input: InsertUserNotificationInput): Promise<UserNotification> {
  const db = await getDb();
  const now = new Date();
  const full: UserNotification = {
    id: input.id || `notif-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    userId: input.userId,
    category: input.category,
    title: input.title,
    message: input.message,
    actionRoute: input.actionRoute ?? null,
    isRead: input.isRead ?? 0,
    isDismissed: input.isDismissed ?? 0,
    priority: input.priority || "normal",
    createdAt: now,
  };

  if (db) {
    try {
      await db.insert(userNotifications).values(full);
    } catch (err) {
      console.warn("[Database] MySQL create notification failed:", err);
    }
  }

  const all = readLocalNotifications();
  all.unshift(full);
  writeLocalNotifications(all);

  return full;
}

export async function markNotificationAsRead(id: string, userId: string): Promise<boolean> {
  const db = await getDb();
  if (db) {
    try {
      await db
        .update(userNotifications)
        .set({ isRead: 1 })
        .where(and(eq(userNotifications.id, id), eq(userNotifications.userId, userId)));
    } catch (err) {
      console.warn("[Database] MySQL mark notification read failed:", err);
    }
  }

  const all = readLocalNotifications();
  const n = all.find(item => item.id === id && item.userId === userId);
  if (n) {
    n.isRead = 1;
    writeLocalNotifications(all);
  }
  return true;
}

export async function markAllNotificationsAsRead(userId: string): Promise<boolean> {
  const db = await getDb();
  if (db) {
    try {
      await db
        .update(userNotifications)
        .set({ isRead: 1 })
        .where(eq(userNotifications.userId, userId));
    } catch (err) {
      console.warn("[Database] MySQL mark all notifications read failed:", err);
    }
  }

  const all = readLocalNotifications();
  all.forEach(item => {
    if (item.userId === userId) item.isRead = 1;
  });
  writeLocalNotifications(all);
  return true;
}

export async function dismissNotification(id: string, userId: string): Promise<boolean> {
  const db = await getDb();
  if (db) {
    try {
      await db
        .update(userNotifications)
        .set({ isDismissed: 1 })
        .where(and(eq(userNotifications.id, id), eq(userNotifications.userId, userId)));
    } catch (err) {
      console.warn("[Database] MySQL dismiss notification failed:", err);
    }
  }

  const all = readLocalNotifications();
  const n = all.find(item => item.id === id && item.userId === userId);
  if (n) {
    n.isDismissed = 1;
    writeLocalNotifications(all);
  }
  return true;
}

export async function recordRecommendationFeedback(input: InsertRecommendationFeedbackInput): Promise<RecommendationFeedback> {
  const db = await getDb();
  const now = new Date();
  const full: RecommendationFeedback = {
    id: input.id || `fb-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    userId: input.userId,
    outfitId: input.outfitId,
    feedbackType: input.feedbackType,
    styleTag: input.styleTag ?? null,
    comment: input.comment ?? null,
    createdAt: now,
  };

  if (db) {
    try {
      await db.insert(recommendationFeedbacks).values(full);
    } catch (err) {
      console.warn("[Database] MySQL record feedback failed:", err);
    }
  }

  const all = readLocalFeedbacks();
  all.unshift(full);
  writeLocalFeedbacks(all);

  // Also sync feedback to outfitRecommendations table if outfit exists
  await updateRecommendationFeedback(input.outfitId, input.userId, input.feedbackType, input.comment ?? undefined);

  return full;
}

export async function getUserRecommendationFeedbacks(userId: string): Promise<RecommendationFeedback[]> {
  const db = await getDb();
  if (db) {
    try {
      return await db
        .select()
        .from(recommendationFeedbacks)
        .where(eq(recommendationFeedbacks.userId, userId))
        .orderBy(desc(recommendationFeedbacks.createdAt));
    } catch (err) {
      console.warn("[Database] MySQL get feedbacks failed:", err);
    }
  }

  return readLocalFeedbacks().filter(f => f.userId === userId);
}

export async function exportAllUserData(userId: string) {
  const wardrobe = await getUserWardrobe(userId, true);
  const colourProfile = await getUserColourProfile(userId);
  const bodyProfile = await getUserBodyProfile(userId);
  const avatar = await getUserAvatarProfile(userId);
  const recommendations = await getUserRecommendations(userId);
  const outfitPlansList = await getUserOutfitPlans(userId);
  const careProfiles = await getUserCareProfiles(userId);
  const laundryLoadsList = await getUserLaundryLoads(userId);
  const laundryPrefs = await getUserLaundryPreferences(userId);
  const usageLogs = await getGarmentUsageLogs(userId);
  const expenses = await getUserClothingExpenses(userId);
  const disposals = await getUserGarmentDisposals(userId);
  const sustainabilityGoalsData = await getUserSustainabilityGoals(userId);
  const preferences = await getUserPreferences(userId);
  const privacy = await getUserPrivacySettings(userId);
  const onboarding = await getUserOnboarding(userId);
  const notifications = await getUserNotifications(userId, "all", false);
  const feedbacks = await getUserRecommendationFeedbacks(userId);

  return {
    exportMetadata: {
      userId,
      exportedAt: new Date().toISOString(),
      platform: "THREADSENSE AI",
      version: "1.0.0",
      complianceNote: "Privacy-first personal data export. Contains no third-party shared secrets.",
    },
    profile: {
      preferences,
      privacySettings: privacy,
      onboarding,
      colourProfile: colourProfile ? { ...colourProfile, faceImageUrl: privacy.facePhotoConsent ? colourProfile.faceImageUrl : "[REDACTED_BY_USER_CONSENT]" } : null,
      bodyProfile: privacy.bodyProfileConsent ? bodyProfile : null,
      avatarProfile: avatar,
    },
    wardrobe: {
      totalItems: wardrobe.length,
      items: wardrobe,
    },
    styling: {
      savedRecommendations: recommendations,
      outfitPlans: outfitPlansList,
      feedbacks,
    },
    clothingCare: {
      careProfiles,
      laundryLoads: laundryLoadsList,
      laundryPreferences: laundryPrefs,
    },
    sustainability: {
      usageLogs,
      expenses,
      disposals,
      sustainabilityGoals: sustainabilityGoalsData,
    },
    notifications,
  };
}

export async function deleteOptionalUserData(userId: string): Promise<{ deleted: string[]; preserved: string[] }> {
  const deleted: string[] = [];
  const preserved: string[] = [
    "User Account & Credentials",
    "Wardrobe Items & Garment Metadata",
    "Essential Purchase & Expense Records",
    "Recorded Laundry History",
  ];

  // 1. Delete optional face photo & reset colour profile face image
  await deleteFaceImage(userId);
  deleted.push("Optional Face Photo and Facial Biometrics");

  // 2. Clear body profile measurements if present
  const db = await getDb();
  if (db) {
    try {
      await db
        .update(userBodyProfiles)
        .set({
          measurements: null,
          proportionNotes: null,
          isEnabledForRecommendations: 0,
        })
        .where(eq(userBodyProfiles.userId, userId));
    } catch (err) {
      console.warn("[Database] MySQL clear body measurements failed:", err);
    }
  }
  deleted.push("Optional Body Measurements & Fit Proportions");

  // 3. Clear avatar customizations
  if (db) {
    try {
      await db.delete(userAvatarProfiles).where(eq(userAvatarProfiles.userId, userId));
    } catch (err) {
      console.warn("[Database] MySQL delete avatar failed:", err);
    }
  }
  deleted.push("Customized 3D Avatar Profile");

  // 4. Reset personalization preferences to clean defaults
  await resetUserPreferences(userId);
  deleted.push("Personal Style Affinities & Avoided Color Overrides (Reset to Defaults)");

  // 5. Clear recommendation feedbacks
  if (db) {
    try {
      await db.delete(recommendationFeedbacks).where(eq(recommendationFeedbacks.userId, userId));
    } catch (err) {
      console.warn("[Database] MySQL delete feedbacks failed:", err);
    }
  }
  const allFeedbacks = readLocalFeedbacks().filter(f => f.userId !== userId);
  writeLocalFeedbacks(allFeedbacks);
  deleted.push("Past Recommendation Feedback & Style Tuning Weights");

  return { deleted, preserved };
}





