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
  laundryStatus: varchar("laundryStatus", { length: 64 }).default("Clean"), // 'Clean', 'Needs Washing', 'Scheduled', 'Ready for Washing', 'Washing', 'Washing Completed', 'Needs Drying', 'Drying', 'Drying Completed', 'Needs Ironing', 'Ready to Wear'
  lifecycleStatus: varchar("lifecycleStatus", { length: 64 }).default("Active"), // 'Newly Purchased', 'Active', 'Frequently Used', 'Stored', 'Needs Maintenance', 'Needs Repair', 'Donated', 'Recycled', 'Discarded'
  purchaseDate: timestamp("purchaseDate"),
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

// -------------------------------------------------------------
// STAGE 06 — ADVANCED AI FASHION STYLIST & OUTFIT PLANNING
// -------------------------------------------------------------
export const stylistConversations = mysqlTable("stylist_conversations", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull(),
  prompt: text("prompt").notNull(),
  response: text("response").notNull(),
  interpretedIntent: text("interpretedIntent"), // JSON: { occasion, style, requiredColors, requiredCategories }
  recommendedOutfitIds: text("recommendedOutfitIds"), // JSON array of outfit IDs
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type StylistConversation = typeof stylistConversations.$inferSelect;
export type InsertStylistConversation = typeof stylistConversations.$inferInsert;

export const outfitPlans = mysqlTable("outfit_plans", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull(),
  plannedDate: varchar("plannedDate", { length: 32 }).notNull(), // ISO YYYY-MM-DD or Day code (Mon, Tue...)
  occasion: varchar("occasion", { length: 64 }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  outfitId: varchar("outfitId", { length: 64 }),
  topGarmentId: varchar("topGarmentId", { length: 64 }),
  bottomGarmentId: varchar("bottomGarmentId", { length: 64 }),
  shoesGarmentId: varchar("shoesGarmentId", { length: 64 }),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type OutfitPlan = typeof outfitPlans.$inferSelect;
export type InsertOutfitPlan = typeof outfitPlans.$inferInsert;

// -------------------------------------------------------------
// STAGE 07 — 3D AVATAR CUSTOMIZATION & VIRTUAL TRY-ON
// -------------------------------------------------------------
export const userAvatarProfiles = mysqlTable("user_avatar_profiles", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull().unique(),
  avatarGender: varchar("avatarGender", { length: 32 }).default("Female").notNull(),
  skinToneIndex: int("skinToneIndex").default(1).notNull(),
  hairStyle: varchar("hairStyle", { length: 32 }).default("Classic"),
  hairColorHex: varchar("hairColorHex", { length: 16 }).default("#2e1810"),
  bodyScale: decimal("bodyScale", { precision: 4, scale: 2 }).default("1.00"),
  selectedTopId: varchar("selectedTopId", { length: 64 }),
  selectedBottomId: varchar("selectedBottomId", { length: 64 }),
  selectedShoesId: varchar("selectedShoesId", { length: 64 }),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserAvatarProfile = typeof userAvatarProfiles.$inferSelect;
export type InsertUserAvatarProfile = typeof userAvatarProfiles.$inferInsert;

export const virtualTryOnSessions = mysqlTable("virtual_try_on_sessions", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull(),
  personImageUrl: text("personImageUrl").notNull(),
  garmentId: varchar("garmentId", { length: 64 }).notNull(),
  garmentImageUrl: text("garmentImageUrl").notNull(),
  garmentCategory: varchar("garmentCategory", { length: 64 }).notNull(),
  resultImageUrl: text("resultImageUrl"),
  status: varchar("status", { length: 32 }).default("pending").notNull(), // 'pending', 'completed', 'blocked', 'failed'
  providerUsed: varchar("providerUsed", { length: 64 }).default("internal-vision"),
  statusMessage: text("statusMessage"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type VirtualTryOnSession = typeof virtualTryOnSessions.$inferSelect;
export type InsertVirtualTryOnSession = typeof virtualTryOnSessions.$inferInsert;

// -------------------------------------------------------------
// STAGE 08 — INTELLIGENT CLOTHING CARE & WASHING RECOMMENDATIONS
// -------------------------------------------------------------
export const garmentCareProfiles = mysqlTable("garment_care_profiles", {
  id: varchar("id", { length: 64 }).primaryKey(),
  garmentId: varchar("garmentId", { length: 64 }).notNull().unique(),
  userId: varchar("userId", { length: 64 }).notNull(),
  fabric: varchar("fabric", { length: 128 }).notNull().default("Cotton"),
  fabricSource: varchar("fabricSource", { length: 32 }).default("user_confirmed").notNull(), // 'label_confirmed', 'user_confirmed', 'product_info', 'ai_estimated', 'unknown'
  fabricConfidence: int("fabricConfidence").default(85),
  washingMethod: varchar("washingMethod", { length: 64 }).default("Machine wash").notNull(),
  waterTemperature: varchar("waterTemperature", { length: 32 }).default("30°C").notNull(),
  detergentRecommendation: text("detergentRecommendation"),
  bleachingInstructions: varchar("bleachingInstructions", { length: 64 }).default("Do not bleach"),
  dryingMethod: varchar("dryingMethod", { length: 64 }).default("Air dry").notNull(),
  dryingInstructions: text("dryingInstructions"),
  ironingAllowed: int("ironingAllowed").default(1).notNull(), // 1 = yes, 0 = no
  ironingTemperature: varchar("ironingTemperature", { length: 64 }).default("Medium heat (150°C)"),
  ironingInstructions: text("ironingInstructions"),
  dryCleaningInstructions: varchar("dryCleaningInstructions", { length: 64 }).default("Not required"),
  precautions: text("precautions"), // JSON array of strings: e.g. ["Turn inside out", "Wash with like colors"]
  specialCareNotes: text("specialCareNotes"),
  careLabelVerified: int("careLabelVerified").default(0).notNull(), // 1 = verified via label scan
  lastWashedAt: timestamp("lastWashedAt"),
  lastIronedAt: timestamp("lastIronedAt"),
  lastRepairedAt: timestamp("lastRepairedAt"),
  maintenanceNotes: text("maintenanceNotes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type GarmentCareProfile = typeof garmentCareProfiles.$inferSelect;
export type InsertGarmentCareProfile = typeof garmentCareProfiles.$inferInsert;

export const garmentCareLabels = mysqlTable("garment_care_labels", {
  id: varchar("id", { length: 64 }).primaryKey(),
  garmentId: varchar("garmentId", { length: 64 }).notNull(),
  userId: varchar("userId", { length: 64 }).notNull(),
  imageUrl: text("imageUrl").notNull(),
  rawOcrText: text("rawOcrText"),
  detectedSymbols: text("detectedSymbols"), // JSON array of detected symbols
  extractedInstructions: text("extractedInstructions"), // JSON of parsed instructions
  userNotes: text("userNotes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type GarmentCareLabel = typeof garmentCareLabels.$inferSelect;
export type InsertGarmentCareLabel = typeof garmentCareLabels.$inferInsert;

export const garmentMaintenanceLogs = mysqlTable("garment_maintenance_logs", {
  id: varchar("id", { length: 64 }).primaryKey(),
  garmentId: varchar("garmentId", { length: 64 }).notNull(),
  userId: varchar("userId", { length: 64 }).notNull(),
  actionType: varchar("actionType", { length: 32 }).notNull(), // 'wash', 'iron', 'repair', 'condition_update', 'dry_clean'
  previousCondition: varchar("previousCondition", { length: 32 }),
  newCondition: varchar("newCondition", { length: 32 }),
  notes: text("notes"),
  loggedAt: timestamp("loggedAt").defaultNow().notNull(),
});

export type GarmentMaintenanceLog = typeof garmentMaintenanceLogs.$inferSelect;
export type InsertGarmentMaintenanceLog = typeof garmentMaintenanceLogs.$inferInsert;

export const stainTreatmentRecords = mysqlTable("stain_treatment_records", {
  id: varchar("id", { length: 64 }).primaryKey(),
  garmentId: varchar("garmentId", { length: 64 }),
  userId: varchar("userId", { length: 64 }).notNull(),
  stainType: varchar("stainType", { length: 64 }).notNull(),
  fabricType: varchar("fabricType", { length: 64 }).notNull(),
  isDried: int("isDried").default(0).notNull(), // 0 = fresh, 1 = dried
  garmentColor: varchar("garmentColor", { length: 32 }),
  recommendedTreatment: text("recommendedTreatment").notNull(), // JSON
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type StainTreatmentRecord = typeof stainTreatmentRecords.$inferSelect;
export type InsertStainTreatmentRecord = typeof stainTreatmentRecords.$inferInsert;

// -------------------------------------------------------------
// STAGE 09 — SMART LAUNDRY PLANNER & AUTOMATED MANAGEMENT
// -------------------------------------------------------------
export const laundryLoads = mysqlTable("laundry_loads", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull(),
  title: varchar("title", { length: 128 }).notNull(),
  loadType: varchar("loadType", { length: 64 }).notNull(), // 'dark_cotton', 'light_colors', 'whites', 'delicates', 'hand_wash', 'denim_heavy', 'dry_clean_only', 'custom'
  status: varchar("status", { length: 32 }).default("Planned").notNull(), // 'Planned', 'Ready', 'Washing', 'Washing Completed', 'Needs Drying', 'Drying', 'Drying Completed', 'Needs Ironing', 'Completed', 'Cancelled'
  washingMethod: varchar("washingMethod", { length: 64 }).notNull(), // 'Machine wash normal', 'Machine wash gentle', 'Hand wash', 'Professional dry clean'
  temperature: varchar("temperature", { length: 32 }).notNull(), // 'Cold (20°C)', '30°C', '40°C', '60°C'
  recommendedCycle: varchar("recommendedCycle", { length: 64 }).default("Normal / Daily"),
  spinSpeed: varchar("spinSpeed", { length: 64 }).default("800 RPM"),
  detergentRecommendation: text("detergentRecommendation"),
  fabricSoftener: varchar("fabricSoftener", { length: 64 }).default("Safe to use"),
  bleaching: varchar("bleaching", { length: 64 }).default("Do not bleach"),
  dryingMethod: varchar("dryingMethod", { length: 64 }).default("Air dry"),
  specialPrecautions: text("specialPrecautions"), // JSON array of strings
  explanation: text("explanation"), // Detailed explanation of grouping rationale
  scheduledDate: varchar("scheduledDate", { length: 32 }), // YYYY-MM-DD or 'Today', 'Tomorrow', 'This Weekend'
  scheduledTime: varchar("scheduledTime", { length: 32 }), // e.g. "10:00 AM"
  laundryFacility: varchar("laundryFacility", { length: 64 }).default("personal_machine"), // 'personal_machine', 'shared_machine', 'hand_wash', 'external_service'
  notes: text("notes"),
  startedAt: timestamp("startedAt"),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type LaundryLoad = typeof laundryLoads.$inferSelect;
export type InsertLaundryLoad = typeof laundryLoads.$inferInsert;

export const laundryLoadItems = mysqlTable("laundry_load_items", {
  id: varchar("id", { length: 64 }).primaryKey(),
  loadId: varchar("loadId", { length: 64 }).notNull(),
  garmentId: varchar("garmentId", { length: 64 }).notNull(),
  userId: varchar("userId", { length: 64 }).notNull(),
  garmentName: varchar("garmentName", { length: 255 }),
  garmentCategory: varchar("garmentCategory", { length: 64 }),
  fabric: varchar("fabric", { length: 64 }),
  primaryColor: varchar("primaryColor", { length: 64 }),
  imageUrl: text("imageUrl"),
  itemStatus: varchar("itemStatus", { length: 64 }).default("Planned"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type LaundryLoadItem = typeof laundryLoadItems.$inferSelect;
export type InsertLaundryLoadItem = typeof laundryLoadItems.$inferInsert;

export const laundryReminders = mysqlTable("laundry_reminders", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull(),
  loadId: varchar("loadId", { length: 64 }),
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  type: varchar("type", { length: 32 }).default("scheduled").notNull(), // 'scheduled', 'waiting_wash', 'wash_completed', 'needs_drying', 'needs_ironing', 'general'
  isRead: int("isRead").default(0).notNull(),
  isDismissed: int("isDismissed").default(0).notNull(),
  dueAt: timestamp("dueAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type LaundryReminder = typeof laundryReminders.$inferSelect;
export type InsertLaundryReminder = typeof laundryReminders.$inferInsert;

export const laundryPreferences = mysqlTable("laundry_preferences", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull().unique(),
  facilityType: varchar("facilityType", { length: 64 }).default("personal_machine").notNull(),
  preferredWashDays: text("preferredWashDays"), // JSON array
  ecoMode: int("ecoMode").default(1).notNull(), // 1 = prefer cold/30°C and energy savings
  availableCycles: text("availableCycles"), // JSON array
  notificationsEnabled: int("notificationsEnabled").default(1).notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type LaundryPreference = typeof laundryPreferences.$inferSelect;
export type InsertLaundryPreference = typeof laundryPreferences.$inferInsert;

// -------------------------------------------------------------
// STAGE 10 — SUSTAINABILITY, WARDROBE ANALYTICS & LIFECYCLE
// -------------------------------------------------------------
export const garmentUsageLogs = mysqlTable("garment_usage_logs", {
  id: varchar("id", { length: 64 }).primaryKey(),
  garmentId: varchar("garmentId", { length: 64 }).notNull(),
  userId: varchar("userId", { length: 64 }).notNull(),
  outfitId: varchar("outfitId", { length: 64 }),
  wornDate: varchar("wornDate", { length: 32 }).notNull(), // YYYY-MM-DD
  occasion: varchar("occasion", { length: 64 }),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type GarmentUsageLog = typeof garmentUsageLogs.$inferSelect;
export type InsertGarmentUsageLog = typeof garmentUsageLogs.$inferInsert;

export const clothingExpenses = mysqlTable("clothing_expenses", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull(),
  garmentId: varchar("garmentId", { length: 64 }), // Optional link to wardrobe item
  title: varchar("title", { length: 255 }).notNull(),
  expenseType: varchar("expenseType", { length: 32 }).notNull(), // 'purchase', 'repair', 'alteration', 'dry_clean', 'maintenance', 'accessory'
  category: varchar("category", { length: 64 }).notNull(), // 'Clothing', 'Footwear', 'Accessories', 'Bags', 'Maintenance', 'Tailoring'
  amount: varchar("amount", { length: 32 }).notNull(), // Numeric string, e.g. "1500"
  currency: varchar("currency", { length: 16 }).default("INR").notNull(),
  brand: varchar("brand", { length: 128 }),
  expenseDate: varchar("expenseDate", { length: 32 }).notNull(), // YYYY-MM-DD
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ClothingExpense = typeof clothingExpenses.$inferSelect;
export type InsertClothingExpense = typeof clothingExpenses.$inferInsert;

export const garmentDisposals = mysqlTable("garment_disposals", {
  id: varchar("id", { length: 64 }).primaryKey(),
  garmentId: varchar("garmentId", { length: 64 }).notNull(),
  userId: varchar("userId", { length: 64 }).notNull(),
  disposalType: varchar("disposalType", { length: 32 }).notNull(), // 'donated', 'recycled', 'discarded'
  destination: varchar("destination", { length: 255 }), // e.g. "Goonj NGO", "H&M Collection", "Textile Center"
  disposalDate: varchar("disposalDate", { length: 32 }).notNull(), // YYYY-MM-DD
  reason: text("reason"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type GarmentDisposal = typeof garmentDisposals.$inferSelect;
export type InsertGarmentDisposal = typeof garmentDisposals.$inferInsert;

export const sustainabilityGoals = mysqlTable("sustainability_goals", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull().unique(),
  monthlyBudget: varchar("monthlyBudget", { length: 32 }),
  currency: varchar("currency", { length: 16 }).default("INR").notNull(),
  targetUtilizationRate: int("targetUtilizationRate").default(70).notNull(), // Target % of active garments worn regularly
  noBuyChallengeActive: int("noBuyChallengeActive").default(0).notNull(), // 1 = active no-buy challenge
  noBuyTargetDays: int("noBuyTargetDays").default(30).notNull(),
  noBuyStartDate: varchar("noBuyStartDate", { length: 32 }),
  notes: text("notes"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SustainabilityGoal = typeof sustainabilityGoals.$inferSelect;
export type InsertSustainabilityGoal = typeof sustainabilityGoals.$inferInsert;

// -------------------------------------------------------------
// STAGE 11 — ADVANCED PERSONALIZATION, PRIVACY & NOTIFICATIONS
// -------------------------------------------------------------
export const userPreferences = mysqlTable("user_preferences", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull().unique(),
  fashionStyles: text("fashionStyles"), // JSON array of preferred styles: Casual, Minimalist, etc.
  preferredColors: text("preferredColors"), // JSON array of colors
  avoidedColors: text("avoidedColors"), // JSON array of avoided colors
  preferredFits: text("preferredFits"), // JSON array: Regular, Slim, Relaxed, etc.
  preferredOccasions: text("preferredOccasions"), // JSON array
  clothingCarePreferences: text("clothingCarePreferences"), // JSON: machine/hand wash, preferred days, reminders
  sustainabilityPreferences: text("sustainabilityPreferences"), // JSON: reduce purchases, reuse, repair
  currency: varchar("currency", { length: 16 }).default("INR").notNull(),
  measurementUnit: varchar("measurementUnit", { length: 16 }).default("metric").notNull(),
  timezone: varchar("timezone", { length: 64 }).default("Asia/Kolkata").notNull(),
  personalizationEnabled: int("personalizationEnabled").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserPreference = typeof userPreferences.$inferSelect;
export type InsertUserPreference = typeof userPreferences.$inferInsert;

export const userPrivacySettings = mysqlTable("user_privacy_settings", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull().unique(),
  facePhotoConsent: int("facePhotoConsent").default(0).notNull(),
  bodyProfileConsent: int("bodyProfileConsent").default(1).notNull(),
  imageRetentionDays: int("imageRetentionDays").default(90).notNull(),
  analyticsConsent: int("analyticsConsent").default(1).notNull(),
  aiProcessingConsent: int("aiProcessingConsent").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserPrivacySetting = typeof userPrivacySettings.$inferSelect;
export type InsertUserPrivacySetting = typeof userPrivacySettings.$inferInsert;

export const userOnboardings = mysqlTable("user_onboardings", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull().unique(),
  isCompleted: int("isCompleted").default(0).notNull(),
  currentStep: int("currentStep").default(1).notNull(),
  skippedSteps: text("skippedSteps"), // JSON array of numbers or strings
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserOnboarding = typeof userOnboardings.$inferSelect;
export type InsertUserOnboarding = typeof userOnboardings.$inferInsert;

export const userNotifications = mysqlTable("user_notifications", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull(),
  category: varchar("category", { length: 64 }).notNull(), // 'laundry', 'wash_completed', 'drying', 'ironing', 'care_maintenance', 'outfit_plan', 'wardrobe_activity', 'personalization_suggestion'
  title: varchar("title", { length: 255 }).notNull(),
  message: text("message").notNull(),
  actionRoute: varchar("actionRoute", { length: 64 }), // e.g. 'laundry', 'care', 'stylelab', 'wardrobe'
  isRead: int("isRead").default(0).notNull(),
  isDismissed: int("isDismissed").default(0).notNull(),
  priority: varchar("priority", { length: 32 }).default("normal").notNull(), // 'low', 'normal', 'high'
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type UserNotification = typeof userNotifications.$inferSelect;
export type InsertUserNotification = typeof userNotifications.$inferInsert;

export const recommendationFeedbacks = mysqlTable("recommendation_feedbacks", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull(),
  outfitId: varchar("outfitId", { length: 64 }).notNull(),
  feedbackType: varchar("feedbackType", { length: 32 }).notNull(), // 'like', 'dislike', 'save', 'not_suitable'
  styleTag: varchar("styleTag", { length: 64 }),
  comment: text("comment"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RecommendationFeedback = typeof recommendationFeedbacks.$inferSelect;
export type InsertRecommendationFeedback = typeof recommendationFeedbacks.$inferInsert;



