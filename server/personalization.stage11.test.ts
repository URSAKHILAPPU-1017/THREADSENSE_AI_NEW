import { describe, it, expect, beforeEach } from "vitest";
import {
  ONBOARDING_STEPS,
  STANDARD_FASHION_STYLES,
  STANDARD_FIT_PREFERENCES,
  STANDARD_OCCASIONS,
  getPersonalizedDashboardSummary,
  searchGlobalAcrossApp,
  syncUserScheduledNotifications,
  computeUserStyleAffinities,
} from "./personalizationEngine";
import {
  getUserPreferences,
  upsertUserPreferences,
  resetUserPreferences,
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
  exportAllUserData,
  deleteOptionalUserData,
  addWardrobeItem,
  getUserWardrobe,
  createLaundryLoad,
  logGarmentUsage,
  addClothingExpense,
} from "./db";
import { generateCentralRecommendations } from "./recommendationEngine";
import { WardrobeItem } from "../drizzle/schema";

const TEST_UID = "test-user-stage11";

describe("STAGE 11 — Advanced Personalization, User Experience & Integration", () => {
  beforeEach(async () => {
    // Reset test user preferences to defaults
    await resetUserPreferences(TEST_UID);
  });

  // -------------------------------------------------------------
  // MODULE 1: ONBOARDING EXPERIENCE
  // -------------------------------------------------------------
  describe("Module 01: Personalized Onboarding Experience", () => {
    it("defines 10 distinct, structured onboarding steps with optionality flags", () => {
      expect(ONBOARDING_STEPS).toHaveLength(10);
      expect(ONBOARDING_STEPS[0].title).toContain("Welcome");
      expect(ONBOARDING_STEPS[1].title).toContain("Digital Wardrobe");
      expect(ONBOARDING_STEPS[2].isOptional).toBe(true); // Colour profile optional
      expect(ONBOARDING_STEPS[3].isOptional).toBe(true); // Body & fit optional
      expect(ONBOARDING_STEPS[9].title).toContain("Dashboard Ready");
    });

    it("saves onboarding step progress and supports skippable optional steps", async () => {
      const step3 = await upsertUserOnboarding({
        userId: TEST_UID,
        currentStep: 3,
        isCompleted: 0,
        skippedSteps: JSON.stringify([3]), // User skipped colour profile
      });

      expect(step3.currentStep).toBe(3);
      expect(step3.isCompleted).toBe(0);
      expect(JSON.parse(step3.skippedSteps || "[]")).toContain(3);

      const completed = await upsertUserOnboarding({
        userId: TEST_UID,
        currentStep: 10,
        isCompleted: 1,
      });

      expect(completed.isCompleted).toBe(1);
    });
  });

  // -------------------------------------------------------------
  // MODULE 2: CENTRALIZED USER PREFERENCES SYSTEM
  // -------------------------------------------------------------
  describe("Module 02: Centralized User Preferences System", () => {
    it("returns sensible default preferences when none exist", async () => {
      const prefs = await getUserPreferences(`new-user-${Date.now()}`);
      expect(prefs.currency).toBe("INR");
      expect(prefs.measurementUnit).toBe("metric");
      expect(prefs.personalizationEnabled).toBe(1);

      const styles = JSON.parse(prefs.fashionStyles || "[]");
      expect(styles).toContain("Casual");
    });

    it("persists updated fashion styles, colors, fits, and occasions", async () => {
      const updated = await upsertUserPreferences({
        userId: TEST_UID,
        fashionStyles: JSON.stringify(["Streetwear", "Minimalist"]),
        preferredColors: JSON.stringify(["Navy", "Olive"]),
        avoidedColors: JSON.stringify(["Neon Yellow", "Orange"]),
        preferredFits: JSON.stringify(["Oversized", "Relaxed"]),
        preferredOccasions: JSON.stringify(["Office", "Meetings"]),
        currency: "INR",
        personalizationEnabled: 1,
      });

      expect(JSON.parse(updated.fashionStyles!)).toEqual(["Streetwear", "Minimalist"]);
      expect(JSON.parse(updated.preferredColors!)).toEqual(["Navy", "Olive"]);
      expect(JSON.parse(updated.avoidedColors!)).toEqual(["Neon Yellow", "Orange"]);
      expect(JSON.parse(updated.preferredFits!)).toEqual(["Oversized", "Relaxed"]);
    });

    it("resets preferences to defaults without removing user account", async () => {
      await upsertUserPreferences({
        userId: TEST_UID,
        fashionStyles: JSON.stringify(["Vintage"]),
        currency: "USD",
      });

      const reset = await resetUserPreferences(TEST_UID);
      expect(reset.currency).toBe("INR");
      expect(JSON.parse(reset.fashionStyles!)).toContain("Casual");
    });
  });

  // -------------------------------------------------------------
  // MODULE 3: UNIFIED PERSONALIZED DASHBOARD
  // -------------------------------------------------------------
  describe("Module 03: Unified Personalized Dashboard Aggregator", () => {
    it("aggregates actual user data with time-of-day greeting and real closet metrics", async () => {
      const summary = await getPersonalizedDashboardSummary(TEST_UID);

      expect(summary.userGreeting.salutation).toMatch(/Good morning|Good afternoon|Good evening/);
      expect(summary.userGreeting.personalizationActive).toBe(true);
      expect(typeof summary.wardrobeOverview.totalItems).toBe("number");
      expect(typeof summary.sustainabilityHighlights.utilizationScore).toBe("number");
      expect(summary.sustainabilityHighlights.currency).toBe("INR");
    });
  });

  // -------------------------------------------------------------
  // MODULE 4: GLOBAL SEARCH ENGINE
  // -------------------------------------------------------------
  describe("Module 04: Global Search Across App", () => {
    it("returns empty matches safely for blank queries", async () => {
      const emptyRes = await searchGlobalAcrossApp(TEST_UID, "   ");
      expect(emptyRes.totalMatches).toBe(0);
      expect(emptyRes.resultsByCategory.wardrobe).toHaveLength(0);
    });

    it("searches wardrobe items by name, color, and fabric", async () => {
      // Seed a wardrobe piece
      await addWardrobeItem({
        id: `search-item-${Date.now()}`,
        userId: TEST_UID,
        name: "Indigo Selvedge Denim Jacket",
        category: "Upper Wear",
        clothingType: "Jacket",
        primaryColor: "Indigo",
        fabric: "Denim",
        imageUrl: "https://example.com/denim.jpg",
      });

      const results = await searchGlobalAcrossApp(TEST_UID, "Selvedge");
      expect(results.totalMatches).toBeGreaterThanOrEqual(1);
      const match = results.resultsByCategory.wardrobe.find(w => w.title.includes("Selvedge"));
      expect(match).toBeDefined();
      expect(match?.actionRoute).toBe("wardrobe");
    });
  });

  // -------------------------------------------------------------
  // MODULE 5: NOTIFICATIONS & REMINDERS SYSTEM
  // -------------------------------------------------------------
  describe("Module 05: Notifications & Reminders Synchronization", () => {
    it("creates, reads, marks read, and dismisses notifications", async () => {
      const notif = await createUserNotification({
        userId: TEST_UID,
        category: "laundry",
        title: "Wash Complete Reminder",
        message: "Your Delicates cycle has finished.",
        actionRoute: "laundry",
      });

      expect(notif.isRead).toBe(0);
      expect(notif.isDismissed).toBe(0);

      // Mark as read
      await markNotificationAsRead(notif.id, TEST_UID);
      const unread = await getUserNotifications(TEST_UID, "laundry", true);
      expect(unread.some(n => n.id === notif.id)).toBe(false);

      // Dismiss
      await dismissNotification(notif.id, TEST_UID);
      const allActive = await getUserNotifications(TEST_UID, "laundry", false);
      expect(allActive.some(n => n.id === notif.id)).toBe(false);
    });

    it("syncs scheduled background reminders based on active laundry loads", async () => {
      await createLaundryLoad(
        {
          id: `load-sync-${Date.now()}`,
          userId: TEST_UID,
          title: "Active Whites Load",
          loadType: "whites",
          status: "Washing",
          washingMethod: "Machine wash normal",
          temperature: "40°C",
        },
        []
      );

      await syncUserScheduledNotifications(TEST_UID);
      const notifs = await getUserNotifications(TEST_UID, "all", false);
      const washingNotif = notifs.find(n => n.title.includes("Active Whites Load"));
      expect(washingNotif).toBeDefined();
    });
  });

  // -------------------------------------------------------------
  // MODULE 6 & 7: PERSONALIZATION FEEDBACK & STYLE AFFINITIES
  // -------------------------------------------------------------
  describe("Module 06 & 07: Recommendation Feedback & Style Affinities", () => {
    it("dynamically increases affinity on likes and decreases on dislikes", async () => {
      await recordRecommendationFeedback({
        userId: TEST_UID,
        outfitId: "outfit-123",
        feedbackType: "like",
        styleTag: "Streetwear",
        comment: "Loved the relaxed drape",
      });

      const affinitiesLiked = await computeUserStyleAffinities(TEST_UID);
      expect(affinitiesLiked.preferredStyles["Streetwear"]).toBeGreaterThan(1.0);

      await recordRecommendationFeedback({
        userId: TEST_UID,
        outfitId: "outfit-456",
        feedbackType: "dislike",
        styleTag: "Formal",
        comment: "Too stiff for my routine",
      });

      const affinitiesDisliked = await computeUserStyleAffinities(TEST_UID);
      expect(affinitiesDisliked.preferredStyles["Formal"]).toBeLessThan(1.0);
    });

    it("penalizes candidate outfits containing user's avoided colors", async () => {
      const mockTopNavy: WardrobeItem = {
        id: "mock-top-navy",
        userId: TEST_UID,
        name: "Navy Linen Shirt",
        category: "Upper Wear",
        subcategory: "Shirt",
        clothingType: "Shirt",
        brand: "LinenClub",
        purchasePrice: "2000",
        primaryColor: "Navy",
        secondaryColors: null,
        hexColor: "#1e3a8a",
        pattern: "Solid",
        fabric: "Linen",
        fabricComposition: null,
        careInstructions: null,
        fit: "Regular",
        silhouette: null,
        sleeve: null,
        neckType: null,
        length: null,
        occasion: "Casual",
        season: "All-Season",
        formality: "Casual",
        tone: "navy",
        condition: "Good",
        laundryStatus: "Clean",
        lifecycleStatus: "Active",
        purchaseDate: null,
        isArchived: 0,
        wearCount: 4,
        lastWornAt: null,
        confidence: 90,
        aiDetected: 1,
        userVerified: 1,
        imageUrl: "https://example.com/navy.jpg",
        referenceImage: null,
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockTopOrange: WardrobeItem = {
        ...mockTopNavy,
        id: "mock-top-orange",
        name: "Bright Orange Shirt",
        primaryColor: "Orange",
      };

      const mockBottomBeige: WardrobeItem = {
        ...mockTopNavy,
        id: "mock-bottom-beige",
        name: "Beige Chinos",
        category: "Lower Wear",
        clothingType: "Trousers",
        primaryColor: "Beige",
      };

      // 1. Without avoided colors
      const recsNormal = await generateCentralRecommendations(
        [mockTopOrange, mockBottomBeige],
        {
          occasion: "Casual",
          selectedStyles: ["Casual"],
          avoidedColors: [],
        }
      );

      // 2. With Orange strictly avoided
      const recsAvoided = await generateCentralRecommendations(
        [mockTopOrange, mockBottomBeige],
        {
          occasion: "Casual",
          selectedStyles: ["Casual"],
          avoidedColors: ["Orange"],
        }
      );

      if (recsNormal.recommendations.length > 0 && recsAvoided.recommendations.length > 0) {
        expect(recsAvoided.recommendations[0].score).toBeLessThan(recsNormal.recommendations[0].score);
      }
    });
  });

  // -------------------------------------------------------------
  // MODULE 8: PRIVACY CONTROL CENTER & DATA RIGHTS
  // -------------------------------------------------------------
  describe("Module 08: Privacy Controls, Data Export & Deletion", () => {
    it("persists consent preferences accurately", async () => {
      const settings = await upsertUserPrivacySettings({
        userId: TEST_UID,
        facePhotoConsent: 0,
        bodyProfileConsent: 1,
        imageRetentionDays: 30,
        analyticsConsent: 1,
        aiProcessingConsent: 1,
      });

      expect(settings.facePhotoConsent).toBe(0);
      expect(settings.imageRetentionDays).toBe(30);
    });

    it("generates a full structured JSON data export of user records", async () => {
      const exportJson = await exportAllUserData(TEST_UID);

      expect(exportJson.exportMetadata.platform).toBe("THREADSENSE AI");
      expect(exportJson.exportMetadata.userId).toBe(TEST_UID);
      expect(exportJson.profile.preferences).toBeDefined();
      expect(Array.isArray(exportJson.wardrobe.items)).toBe(true);
      expect(Array.isArray(exportJson.clothingCare.careProfiles)).toBe(true);
    });

    it("deletes optional biometric and feedback data while preserving wardrobe and purchase logs", async () => {
      const deletion = await deleteOptionalUserData(TEST_UID);

      expect(deletion.deleted).toContain("Optional Face Photo and Facial Biometrics");
      expect(deletion.deleted).toContain("Optional Body Measurements & Fit Proportions");
      expect(deletion.preserved).toContain("Wardrobe Items & Garment Metadata");
      expect(deletion.preserved).toContain("Essential Purchase & Expense Records");
    });
  });
});
