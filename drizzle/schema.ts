import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const wardrobeItems = mysqlTable("wardrobe_items", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 128 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  category: varchar("category", { length: 64 }).notNull(),
  subcategory: varchar("subcategory", { length: 64 }),
  clothingType: varchar("clothingType", { length: 64 }).notNull(),
  brand: varchar("brand", { length: 128 }),
  purchasePrice: varchar("purchasePrice", { length: 32 }),
  primaryColor: varchar("primaryColor", { length: 64 }).notNull(),
  secondaryColors: text("secondaryColors"),
  hexColor: varchar("hexColor", { length: 16 }),
  pattern: varchar("pattern", { length: 64 }).default("Solid"),
  fabric: varchar("fabric", { length: 64 }).default("Cotton"),
  fabricComposition: varchar("fabricComposition", { length: 128 }),
  careInstructions: text("careInstructions"),
  fit: varchar("fit", { length: 64 }).default("Regular"),
  silhouette: varchar("silhouette", { length: 64 }),
  sleeve: varchar("sleeve", { length: 64 }),
  neckType: varchar("neckType", { length: 64 }),
  length: varchar("length", { length: 64 }),
  occasion: varchar("occasion", { length: 64 }).default("Casual"),
  season: varchar("season", { length: 64 }).default("All-Season"),
  formality: varchar("formality", { length: 64 }).default("Casual"),
  tone: varchar("tone", { length: 64 }).default("navy"),
  condition: varchar("condition", { length: 64 }).default("Good"),
  isArchived: int("isArchived").default(0),
  wearCount: int("wearCount").default(0),
  lastWornAt: timestamp("lastWornAt"),
  confidence: int("confidence").default(85),
  aiDetected: int("aiDetected").default(1),
  userVerified: int("userVerified").default(0),
  imageUrl: text("imageUrl").notNull(),
  referenceImage: text("referenceImage"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type WardrobeItem = typeof wardrobeItems.$inferSelect;
export type InsertWardrobeItem = typeof wardrobeItems.$inferInsert;

export const userColourProfiles = mysqlTable("user_colour_profiles", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 128 }).notNull().unique(),
  mode: varchar("mode", { length: 32 }).default("wardrobe-only").notNull(),
  skinTone: varchar("skinTone", { length: 64 }),
  undertone: varchar("undertone", { length: 32 }).default("uncertain").notNull(),
  contrastLevel: varchar("contrastLevel", { length: 32 }).default("medium").notNull(),
  hairColour: varchar("hairColour", { length: 64 }),
  eyeColour: varchar("eyeColour", { length: 64 }),
  season: varchar("season", { length: 64 }),
  faceImageUrl: text("faceImageUrl"),
  paletteData: text("paletteData"),
  stylePreferences: text("stylePreferences"),
  savedColours: text("savedColours"),
  confidence: int("confidence").default(85),
  source: varchar("source", { length: 32 }).default("manual").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserColourProfile = typeof userColourProfiles.$inferSelect;
export type InsertUserColourProfile = typeof userColourProfiles.$inferInsert;
