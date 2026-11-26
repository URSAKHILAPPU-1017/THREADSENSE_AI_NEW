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
  clothingType: varchar("clothingType", { length: 64 }).notNull(),
  primaryColor: varchar("primaryColor", { length: 64 }).notNull(),
  secondaryColors: text("secondaryColors"),
  hexColor: varchar("hexColor", { length: 16 }),
  pattern: varchar("pattern", { length: 64 }).default("Solid"),
  fabric: varchar("fabric", { length: 64 }).default("Cotton"),
  fit: varchar("fit", { length: 64 }).default("Regular"),
  sleeve: varchar("sleeve", { length: 64 }),
  neckType: varchar("neckType", { length: 64 }),
  occasion: varchar("occasion", { length: 64 }).default("Casual"),
  tone: varchar("tone", { length: 64 }).default("navy"),
  confidence: int("confidence").default(85),
  imageUrl: text("imageUrl").notNull(),
  referenceImage: text("referenceImage"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type WardrobeItem = typeof wardrobeItems.$inferSelect;
export type InsertWardrobeItem = typeof wardrobeItems.$inferInsert;
