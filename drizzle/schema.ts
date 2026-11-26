import { decimal, int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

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

// -------------------------------------------------------------
// STAGE 04 — BODY PROFILES & FIT INTELLIGENCE
// -------------------------------------------------------------
export const userBodyProfiles = mysqlTable("user_body_profiles", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull().unique(),
  heightCm: decimal("heightCm", { precision: 5, scale: 1 }), // Stored in metric (cm)
  weightKg: decimal("weightKg", { precision: 5, scale: 1 }), // Stored in metric (kg)
  preferredUnit: varchar("preferredUnit", { length: 16 }).default("metric").notNull(), // 'metric' (cm/kg) or 'imperial' (in/lbs)
  defaultFitPreference: varchar("defaultFitPreference", { length: 32 }).default("Regular"),
  categoryFitPreferences: text("categoryFitPreferences"), // JSON: { "T-shirts": "Regular", "Shirts": "Slim", "Jeans": "Relaxed", "Jackets": "Oversized" }
  measurements: text("measurements"), // JSON: { shoulderCm, chestCm, waistCm, hipCm, inseamCm, sleeveCm }
  proportionNotes: text("proportionNotes"), // Voluntary non-judgmental silhouette reference notes
  sizePreferences: text("sizePreferences"), // JSON: Brand specific or preferred sizes: { "topSize": "M", "bottomSize": "32", "shoeSize": "9" }
  isEnabledForRecommendations: int("isEnabledForRecommendations").default(1).notNull(), // 1 = enabled, 0 = disabled
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserBodyProfile = typeof userBodyProfiles.$inferSelect;
export type InsertUserBodyProfile = typeof userBodyProfiles.$inferInsert;

// -------------------------------------------------------------
// STAGE 05 — OUTFIT RECOMMENDATIONS & FEEDBACK
// -------------------------------------------------------------
export const outfitRecommendations = mysqlTable("outfit_recommendations", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  occasion: varchar("occasion", { length: 64 }).notNull(),
  weatherSummary: text("weatherSummary"),
  topGarmentId: varchar("topGarmentId", { length: 64 }),
  bottomGarmentId: varchar("bottomGarmentId", { length: 64 }),
  shoesGarmentId: varchar("shoesGarmentId", { length: 64 }),
  onePieceGarmentId: varchar("onePieceGarmentId", { length: 64 }),
  accessoryGarmentIds: text("accessoryGarmentIds"), // JSON string array of IDs
  score: int("score").default(85).notNull(),
  reason: text("reason").notNull(),
  colorHarmonyNote: text("colorHarmonyNote"),
  fitGuidanceNote: text("fitGuidanceNote"),
  stylingApproach: varchar("stylingApproach", { length: 64 }).default("Best Match"),
  status: varchar("status", { length: 32 }).default("active"), // 'active', 'saved', 'archived'
  feedback: varchar("feedback", { length: 32 }), // 'like', 'dislike', 'favourite', 'not_my_style', etc.
  feedbackNote: text("feedbackNote"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type OutfitRecommendation = typeof outfitRecommendations.$inferSelect;
export type InsertOutfitRecommendation = typeof outfitRecommendations.$inferInsert;
