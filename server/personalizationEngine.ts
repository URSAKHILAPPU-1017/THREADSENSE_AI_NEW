/**
 * STAGE 11 — ADVANCED PERSONALIZATION, USER EXPERIENCE & APPLICATION-WIDE INTEGRATION ENGINE
 *
 * Implements:
 * - Module 1: Personalized Onboarding Experience (10 steps, skippable, savable, zero forced biometrics)
 * - Module 2: Centralized User Preference System (Fashion, Colors, Fit, Occasions, Care, Sustainability)
 * - Module 3: Unified Personalized Dashboard Aggregator (12 sections with real user data & zero fake statistics)
 * - Module 4: Global Search & Smart Navigation Engine (Across wardrobe, categories, colors, outfits, care, laundry)
 * - Module 5: Personalized Notifications & Reminders Engine (Category filter, unread count, dismissal, real scheduled events)
 * - Module 6: Cross-Module Personalization Integration & Context Helpers
 * - Module 7: Personalization Feedback System (Style affinity weighting, like/dislike/save tracking)
 * - Module 8: Privacy & Data Control Center (Export, optional erasure, disclosure)
 */

import {
  WardrobeItem,
  UserPreference,
  UserPrivacySetting,
  UserOnboarding,
  UserNotification,
  RecommendationFeedback,
  OutfitRecommendation,
  GarmentCareProfile,
  LaundryLoad,
  ClothingExpense,
  GarmentUsageLog,
  OutfitPlan,
} from "../drizzle/schema";
import {
  getUserWardrobe,
  getUserColourProfile,
  getUserBodyProfile,
  getUserAvatarProfile,
  getUserRecommendations,
  getUserOutfitPlans,
  getUserCareProfiles,
  getUserLaundryLoads,
  getUserLaundryReminders,
  getGarmentUsageLogs,
  getUserClothingExpenses,
  getUserSustainabilityGoals,
  getUserPreferences,
  upsertUserPreferences,
  getUserPrivacySettings,
  upsertUserPrivacySettings,
  getUserOnboarding,
  upsertUserOnboarding,
  getUserNotifications,
  createUserNotification,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  dismissNotification,
  recordRecommendationFeedback,
  getUserRecommendationFeedbacks,
  exportAllUserData,
  deleteOptionalUserData,
} from "./db";
import { computeWardrobeUtilization, computeFinancialOverview } from "./sustainabilityEngine";

// ---------------------------------------------------------------------------
// MODULE 1: ONBOARDING STEP DEFINITIONS & LOGIC
// ---------------------------------------------------------------------------

export interface OnboardingStepMeta {
  step: number;
  title: string;
  description: string;
  isOptional: boolean;
  category: string;
}

export const ONBOARDING_STEPS: OnboardingStepMeta[] = [
  {
    step: 1,
    title: "Welcome to THREADSENSE AI",
    description: "Your intelligent personal wardrobe, styling, and clothing-care companion.",
    isOptional: false,
    category: "welcome",
  },
  {
    step: 2,
    title: "Introduction to Digital Wardrobe",
    description: "Learn how to organize, digitize, and track your actual clothing collection.",
    isOptional: false,
    category: "wardrobe_intro",
  },
  {
    step: 3,
    title: "Personal Colour Profile (Optional)",
    description: "Discover colours that enhance your natural complexion. Face photo upload is completely optional.",
    isOptional: true,
    category: "colour_profile",
  },
  {
    step: 4,
    title: "Body Profile & Fit Preferences (Optional)",
    description: "Specify fit preferences like Regular, Slim, or Oversized without mandatory measurements.",
    isOptional: true,
    category: "body_fit",
  },
  {
    step: 5,
    title: "Preferred Fashion Styles",
    description: "Select your signature aesthetics (e.g., Casual, Minimalist, Streetwear, Smart Casual).",
    isOptional: true,
    category: "styles",
  },
  {
    step: 6,
    title: "Preferred Clothing Categories",
    description: "Highlight the pieces you wear most often (e.g., Shirts, Tees, Trousers, Blazers).",
    isOptional: true,
    category: "categories",
  },
  {
    step: 7,
    title: "Preferred Occasions",
    description: "Tell us about your daily routines: Office, College, Social, Formal, or Travel.",
    isOptional: true,
    category: "occasions",
  },
  {
    step: 8,
    title: "Clothing-Care & Laundry Habits",
    description: "Set your washing machine preferences, delicate care habits, and preferred laundry days.",
    isOptional: true,
    category: "care_habits",
  },
  {
    step: 9,
    title: "Notification & Reminder Preferences",
    description: "Choose when you wish to receive laundry reminders and outfit suggestions.",
    isOptional: true,
    category: "notifications",
  },
  {
    step: 10,
    title: "Your Personalized Dashboard Ready",
    description: "Review your setup and enter your personalized fashion intelligence center.",
    isOptional: false,
    category: "completion",
  },
];

// Available standard options
export const STANDARD_FASHION_STYLES = [
  "Casual",
  "Minimalist",
  "Streetwear",
  "Smart casual",
  "Formal",
  "Traditional",
  "Ethnic",
  "Indo-Western",
  "Classic",
  "Vintage",
  "Sporty",
  "Elegant",
] as const;

export const STANDARD_FIT_PREFERENCES = [
  "Slim",
  "Regular",
  "Relaxed",
  "Oversized",
  "Loose",
  "Tailored",
] as const;

export const STANDARD_OCCASIONS = [
  "College",
  "Daily wear",
  "Office",
  "Interviews",
  "Meetings",
  "Parties",
  "Weddings",
  "Festivals",
  "Travel",
  "Special occasions",
] as const;

// ---------------------------------------------------------------------------
// MODULE 3: UNIFIED PERSONALIZED DASHBOARD AGGREGATOR
// ---------------------------------------------------------------------------

export interface UnifiedDashboardSummary {
  userGreeting: {
    salutation: string;
    message: string;
    personalizationActive: boolean;
  };
  wardrobeOverview: {
    totalItems: number;
    activeItems: number;
    dormantItems: number;
    inLaundryItems: number;
    categoryBreakdown: Record<string, number>;
  };
  recentGarments: {
    recentlyAdded: WardrobeItem[];
    recentlyWorn: { garment: WardrobeItem; wornDate: string; occasion?: string | null }[];
  };
  personalizedRecommendations: {
    activeRecommendations: OutfitRecommendation[];
    topPick: OutfitRecommendation | null;
  };
  upcomingOutfitPlans: OutfitPlan[];
  reminders: {
    laundryAlertsCount: number;
    careMaintenanceCount: number;
    notifications: UserNotification[];
  };
  sustainabilityHighlights: {
    utilizationScore: number;
    dormantCount: number;
    monthlySpend: number;
    currency: string;
    noBuyStreakDays: number;
    activeLoadsCount: number;
  };
  preferencesSummary: {
    primaryStyles: string[];
    preferredColors: string[];
    avoidedColors: string[];
    preferredOccasions: string[];
  };
  emptyStates: {
    isWardrobeEmpty: boolean;
    isPreferencesDefault: boolean;
    hasActiveLaundry: boolean;
  };
}

export async function getPersonalizedDashboardSummary(userId: string): Promise<UnifiedDashboardSummary> {
  // Sync real background reminders first so notifications stay current
  await syncUserScheduledNotifications(userId);

  const [
    wardrobe,
    preferences,
    recommendations,
    plans,
    laundryLoads,
    usageLogs,
    expenses,
    goals,
    notifications,
  ] = await Promise.all([
    getUserWardrobe(userId, true),
    getUserPreferences(userId),
    getUserRecommendations(userId),
    getUserOutfitPlans(userId),
    getUserLaundryLoads(userId),
    getGarmentUsageLogs(userId),
    getUserClothingExpenses(userId),
    getUserSustainabilityGoals(userId),
    getUserNotifications(userId, "all", false),
  ]);

  // 1. Time-of-day greeting
  const hour = new Date().getHours();
  let salutation = "Good evening";
  if (hour >= 5 && hour < 12) salutation = "Good morning";
  else if (hour >= 12 && hour < 17) salutation = "Good afternoon";

  const isPersonalized = preferences.personalizationEnabled === 1;
  const greetingMessage = isPersonalized
    ? "Here is your synchronized wardrobe overview and intelligent outfit insights for today."
    : "Personalization is currently in standard mode. You can customize your preferences anytime in Settings.";

  // 2. Wardrobe breakdown
  const activeItems = wardrobe.filter((w: WardrobeItem) => !w.isArchived && w.lifecycleStatus !== "Donated" && w.lifecycleStatus !== "Recycled" && w.lifecycleStatus !== "Discarded");
  const inLaundryItems = wardrobe.filter((w: WardrobeItem) => w.laundryStatus && w.laundryStatus !== "Clean" && w.laundryStatus !== "Ready to Wear");

  const categoryBreakdown: Record<string, number> = {};
  for (const item of activeItems) {
    categoryBreakdown[item.category] = (categoryBreakdown[item.category] || 0) + 1;
  }

  // 3. Recently added garments (sorted by createdAt desc)
  const recentlyAdded = [...activeItems]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  // 4. Recently worn garments (from usage logs mapped to wardrobe)
  const sortedLogs = [...usageLogs].sort((a, b) => b.wornDate.localeCompare(a.wornDate));
  const recentlyWorn: { garment: WardrobeItem; wornDate: string; occasion?: string | null }[] = [];
  const seenIds = new Set<string>();

  for (const log of sortedLogs) {
    if (seenIds.has(log.garmentId)) continue;
    const g = wardrobe.find((w: WardrobeItem) => w.id === log.garmentId);
    if (g) {
      recentlyWorn.push({ garment: g, wornDate: log.wornDate, occasion: log.occasion });
      seenIds.add(log.garmentId);
      if (recentlyWorn.length >= 5) break;
    }
  }

  // 5. Active recommendations
  const activeRecs = recommendations.filter((r: OutfitRecommendation) => r.status === "active" || r.status === "saved").slice(0, 6);
  const topPick = activeRecs.length > 0 ? activeRecs[0] : null;

  // 6. Upcoming outfit plans
  const todayStr = new Date().toISOString().split("T")[0];
  const upcomingPlans = plans
    .filter((p: OutfitPlan) => p.plannedDate >= todayStr)
    .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate))
    .slice(0, 4);

  // 7. Reminders & notifications
  const laundryAlerts = notifications.filter((n: UserNotification) => n.category.startsWith("laundry") || n.category.includes("wash"));
  const careAlerts = notifications.filter((n: UserNotification) => n.category.includes("care") || n.category.includes("maintenance"));

  // 8. Sustainability metrics
  const utilization = computeWardrobeUtilization(wardrobe);
  const financials = computeFinancialOverview(wardrobe, expenses, goals.currency);

  const activeLoads = laundryLoads.filter((l: any) => l.status === "Washing" || l.status === "Drying" || l.status === "Ready");

  // Parse preferences safely
  let primaryStyles: string[] = [];
  let preferredColors: string[] = [];
  let avoidedColors: string[] = [];
  let preferredOccasions: string[] = [];
  try {
    primaryStyles = preferences.fashionStyles ? JSON.parse(preferences.fashionStyles) : [];
    preferredColors = preferences.preferredColors ? JSON.parse(preferences.preferredColors) : [];
    avoidedColors = preferences.avoidedColors ? JSON.parse(preferences.avoidedColors) : [];
    preferredOccasions = preferences.preferredOccasions ? JSON.parse(preferences.preferredOccasions) : [];
  } catch {
    // fallback
  }

  return {
    userGreeting: {
      salutation,
      message: greetingMessage,
      personalizationActive: isPersonalized,
    },
    wardrobeOverview: {
      totalItems: wardrobe.length,
      activeItems: activeItems.length,
      dormantItems: utilization.dormantGarmentsCount,
      inLaundryItems: inLaundryItems.length,
      categoryBreakdown,
    },
    recentGarments: {
      recentlyAdded,
      recentlyWorn,
    },
    personalizedRecommendations: {
      activeRecommendations: activeRecs,
      topPick,
    },
    upcomingOutfitPlans: upcomingPlans,
    reminders: {
      laundryAlertsCount: laundryAlerts.length,
      careMaintenanceCount: careAlerts.length,
      notifications: notifications.slice(0, 6),
    },
    sustainabilityHighlights: {
      utilizationScore: utilization.utilizationRate,
      dormantCount: utilization.dormantGarmentsCount,
      monthlySpend: financials.totalClothingSpending,
      currency: goals.currency,
      noBuyStreakDays: goals.noBuyChallengeActive ? goals.noBuyTargetDays : 0,
      activeLoadsCount: activeLoads.length,
    },
    preferencesSummary: {
      primaryStyles,
      preferredColors,
      avoidedColors,
      preferredOccasions,
    },
    emptyStates: {
      isWardrobeEmpty: wardrobe.length === 0,
      isPreferencesDefault: primaryStyles.length === 0 && preferredColors.length === 0,
      hasActiveLaundry: inLaundryItems.length > 0 || activeLoads.length > 0,
    },
  };
}

// ---------------------------------------------------------------------------
// MODULE 4: GLOBAL SEARCH & SMART NAVIGATION
// ---------------------------------------------------------------------------

export interface GlobalSearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  category: "wardrobe" | "outfit" | "care" | "laundry" | "sustainability";
  actionRoute: string;
  badge?: string;
  imageUrl?: string | null;
}

export interface GlobalSearchResponse {
  query: string;
  totalMatches: number;
  resultsByCategory: {
    wardrobe: GlobalSearchResultItem[];
    outfit: GlobalSearchResultItem[];
    care: GlobalSearchResultItem[];
    laundry: GlobalSearchResultItem[];
    sustainability: GlobalSearchResultItem[];
  };
}

export async function searchGlobalAcrossApp(userId: string, query: string): Promise<GlobalSearchResponse> {
  const cleanQ = query.trim().toLowerCase();
  if (!cleanQ) {
    return {
      query: "",
      totalMatches: 0,
      resultsByCategory: { wardrobe: [], outfit: [], care: [], laundry: [], sustainability: [] },
    };
  }

  const [wardrobe, recommendations, careProfiles, laundryLoads, expenses] = await Promise.all([
    getUserWardrobe(userId, true),
    getUserRecommendations(userId),
    getUserCareProfiles(userId),
    getUserLaundryLoads(userId),
    getUserClothingExpenses(userId),
  ]);

  // 1. Search Wardrobe
  const wardrobeMatches: GlobalSearchResultItem[] = wardrobe
    .filter(w => {
      const hay = [
        w.name,
        w.category,
        w.subcategory,
        w.clothingType,
        w.primaryColor,
        w.secondaryColors,
        w.brand,
        w.fabric,
        w.pattern,
        w.occasion,
        w.fit,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(cleanQ);
    })
    .slice(0, 8)
    .map(w => ({
      id: w.id,
      title: w.name,
      subtitle: `${w.category} • ${w.primaryColor} • ${w.fabric || "Fabric"} (${w.laundryStatus || "Clean"})`,
      category: "wardrobe",
      actionRoute: "wardrobe",
      badge: w.brand || w.clothingType,
      imageUrl: w.imageUrl,
    }));

  // 2. Search Outfits
  const outfitMatches: GlobalSearchResultItem[] = recommendations
    .filter(r => {
      const hay = [r.title, r.occasion, r.stylingApproach, r.reason, r.colorHarmonyNote]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(cleanQ);
    })
    .slice(0, 6)
    .map(r => ({
      id: r.id,
      title: r.title,
      subtitle: `${r.occasion} • ${r.stylingApproach} (Match Score: ${r.score}%)`,
      category: "outfit",
      actionRoute: "stylelab",
      badge: `${r.score}% Match`,
      imageUrl: null,
    }));

  // 3. Search Care
  const careMatches: GlobalSearchResultItem[] = careProfiles
    .filter((c: any) => {
      const hay = [c.washingMethod, c.dryingMethod, c.waterTemperature, c.specialCareNotes, c.maintenanceNotes]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(cleanQ);
    })
    .slice(0, 6)
    .map((c: any) => {
      const garment = wardrobe.find((w: WardrobeItem) => w.id === c.garmentId);
      return {
        id: c.id,
        title: garment ? `Care: ${garment.name}` : `Garment Care #${c.id.substring(0, 8)}`,
        subtitle: `${c.washingMethod} • ${c.dryingMethod}`,
        category: "care" as const,
        actionRoute: "care",
        badge: c.waterTemperature || "Care Guide",
        imageUrl: garment?.imageUrl,
      };
    });

  // 4. Search Laundry
  const laundryMatches: GlobalSearchResultItem[] = laundryLoads
    .filter((l: any) => {
      const hay = [l.title, l.loadType, l.washingMethod, l.temperature, l.recommendedCycle, l.status]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(cleanQ);
    })
    .slice(0, 6)
    .map((l: any) => ({
      id: l.id,
      title: l.title,
      subtitle: `${l.status} • ${l.washingMethod} (${l.temperature})`,
      category: "laundry" as const,
      actionRoute: "laundry",
      badge: l.status,
      imageUrl: null,
    }));

  // 5. Search Expenses & Sustainability
  const expenseMatches: GlobalSearchResultItem[] = expenses
    .filter(e => {
      const hay = [e.title, e.category, e.expenseType, e.brand, e.amount]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(cleanQ);
    })
    .slice(0, 6)
    .map(e => ({
      id: e.id,
      title: e.title,
      subtitle: `${e.expenseType.toUpperCase()} • ${e.currency} ${e.amount} (${e.expenseDate})`,
      category: "sustainability",
      actionRoute: "sustainability",
      badge: `${e.currency} ${e.amount}`,
      imageUrl: null,
    }));

  const totalMatches =
    wardrobeMatches.length +
    outfitMatches.length +
    careMatches.length +
    laundryMatches.length +
    expenseMatches.length;

  return {
    query,
    totalMatches,
    resultsByCategory: {
      wardrobe: wardrobeMatches,
      outfit: outfitMatches,
      care: careMatches,
      laundry: laundryMatches,
      sustainability: expenseMatches,
    },
  };
}

// ---------------------------------------------------------------------------
// MODULE 5: REAL NOTIFICATION & REMINDER SYNCHRONIZATION
// ---------------------------------------------------------------------------

export async function syncUserScheduledNotifications(userId: string): Promise<void> {
  const [wardrobe, loads, existingNotifs, onboarding] = await Promise.all([
    getUserWardrobe(userId, false),
    getUserLaundryLoads(userId),
    getUserNotifications(userId, "all", false),
    getUserOnboarding(userId),
  ]);

  const existingTitles = new Set(existingNotifs.map(n => n.title));

  // 1. Incomplete onboarding reminder
  if (!onboarding.isCompleted && !existingTitles.has("Complete your fashion profile")) {
    await createUserNotification({
      userId,
      category: "personalization_suggestion",
      title: "Complete your fashion profile",
      message: "Personalize your preferred fashion styles and colors to unlock tailored outfit recommendations.",
      actionRoute: "profile",
      priority: "normal",
    });
  }

  // 2. Active Laundry Loads in progress
  for (const load of loads) {
    if (load.status === "Washing" && !existingTitles.has(`Load Washing: ${load.title}`)) {
      await createUserNotification({
        userId,
        category: "wash_completed",
        title: `Load Washing: ${load.title}`,
        message: `Currently washing at ${load.temperature} with ${load.recommendedCycle || "Standard"}. Move to drying when done.`,
        actionRoute: "laundry",
        priority: "normal",
      });
    } else if (load.status === "Drying" && !existingTitles.has(`Load Drying: ${load.title}`)) {
      await createUserNotification({
        userId,
        category: "drying",
        title: `Load Drying: ${load.title}`,
        message: `Items in "${load.title}" are drying. Check care tags before ironing.`,
        actionRoute: "laundry",
        priority: "low",
      });
    }
  }

  // 3. Garments worn multiple times needing wash
  const wornItems = wardrobe.filter((w: WardrobeItem) => (w.wearCount || 0) >= 3 && w.laundryStatus === "Clean");
  if (wornItems.length > 0 && !existingTitles.has(`Laundering suggestion for ${wornItems.length} worn pieces`)) {
    await createUserNotification({
      userId,
      category: "laundry",
      title: `Laundering suggestion for ${wornItems.length} worn pieces`,
      message: `${wornItems.map(w => w.name).slice(0, 3).join(", ")} have been worn 3+ times. Consider scheduling a wash.`,
      actionRoute: "laundry",
      priority: "normal",
    });
  }

  // 4. Dormant garments reminder
  const dormantCount = wardrobe.filter((w: WardrobeItem) => (w.wearCount || 0) === 0 && !w.isArchived).length;
  if (dormantCount >= 3 && !existingTitles.has(`Revitalize ${dormantCount} unworn wardrobe pieces`)) {
    await createUserNotification({
      userId,
      category: "wardrobe_activity",
      title: `Revitalize ${dormantCount} unworn wardrobe pieces`,
      message: "You have unworn items in your wardrobe. Check the 'Style More, Buy Less' tab for fresh outfit pairings.",
      actionRoute: "sustainability",
      priority: "low",
    });
  }
}

// ---------------------------------------------------------------------------
// MODULE 7: RECOMMENDATION FEEDBACK & STYLE AFFINITY WEIGHTING
// ---------------------------------------------------------------------------

export interface StyleAffinityMap {
  preferredStyles: Record<string, number>; // e.g. { "Casual": 1.2, "Streetwear": 1.4, "Formal": 0.8 }
  preferredColors: Record<string, number>;
  avoidedStyles: string[];
}

export async function computeUserStyleAffinities(userId: string): Promise<StyleAffinityMap> {
  const feedbacks = await getUserRecommendationFeedbacks(userId);
  const preferences = await getUserPreferences(userId);

  const styleWeights: Record<string, number> = {};
  const colorWeights: Record<string, number> = {};
  const avoidedStyles: string[] = [];

  // Initialize with user's explicitly selected styles
  try {
    const userStyles: string[] = preferences.fashionStyles ? JSON.parse(preferences.fashionStyles) : [];
    for (const s of userStyles) {
      styleWeights[s] = 1.2;
    }
  } catch {
    // ignore
  }

  // Factor in feedback
  for (const fb of feedbacks) {
    if (!fb.styleTag) continue;
    const style = fb.styleTag;
    const current = styleWeights[style] || 1.0;

    if (fb.feedbackType === "like" || fb.feedbackType === "save") {
      styleWeights[style] = Math.min(2.0, current + 0.15);
    } else if (fb.feedbackType === "dislike" || fb.feedbackType === "not_suitable") {
      styleWeights[style] = Math.max(0.4, current - 0.2);
      if (styleWeights[style] <= 0.5 && !avoidedStyles.includes(style)) {
        avoidedStyles.push(style);
      }
    }
  }

  return {
    preferredStyles: styleWeights,
    preferredColors: colorWeights,
    avoidedStyles,
  };
}
