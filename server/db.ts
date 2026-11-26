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
import { and } from "drizzle-orm";
import { InsertWardrobeItem, WardrobeItem, wardrobeItems } from "../drizzle/schema";

const LOCAL_DATA_FILE = path.resolve(process.cwd(), ".data", "wardrobe.json");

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

export async function getUserWardrobe(userId: string): Promise<WardrobeItem[]> {
  const db = await getDb();
  if (db) {
    try {
      return await db.select().from(wardrobeItems).where(eq(wardrobeItems.userId, userId));
    } catch (err) {
      console.warn("[Database] MySQL query failed, reading local fallback:", err);
    }
  }
  const allItems = readLocalWardrobe();
  return allItems.filter(item => item.userId === userId);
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
    clothingType: item.clothingType,
    primaryColor: item.primaryColor,
    secondaryColors: item.secondaryColors ?? null,
    hexColor: item.hexColor ?? null,
    pattern: item.pattern ?? "Solid",
    fabric: item.fabric ?? "Cotton",
    fit: item.fit ?? "Regular",
    sleeve: item.sleeve ?? null,
    neckType: item.neckType ?? null,
    occasion: item.occasion ?? "Casual",
    tone: item.tone ?? "navy",
    confidence: item.confidence ?? 85,
    imageUrl: item.imageUrl,
    referenceImage: item.referenceImage ?? null,
    notes: item.notes ?? null,
    createdAt: now,
    updatedAt: now,
  };

  if (db) {
    try {
      await db.insert(wardrobeItems).values(item);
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

