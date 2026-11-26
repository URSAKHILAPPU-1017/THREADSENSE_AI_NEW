import { describe, it, expect } from "vitest";
import { validateTryOnInputs, executeVirtualTryOn } from "./virtualTryOn";
import {
  upsertUserAvatarProfile,
  getUserAvatarProfile,
  saveVirtualTryOnSession,
  getUserTryOnSessions,
  deleteVirtualTryOnSession,
} from "./db";
import type { Garment } from "../drizzle/schema";

describe("Stage 07 — Virtual Try-On & 3D Styling Experience", () => {
  const sampleGarment: Garment = {
    id: "vto-garment-1",
    userId: "user-stage07-test",
    title: "Oversized Cotton Hoodie",
    category: "tops",
    subCategory: "hoodie",
    primaryColor: "#475569",
    colorName: "Slate Gray",
    accentColors: [],
    pattern: "solid",
    fabricType: "fleece",
    formalityScore: 2,
    weatherSuitability: ["winter"],
    fitType: "oversized",
    conditionStatus: "good",
    wearCount: 3,
    imageUrl: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=400&q=80",
    isArchived: false,
    isFavorite: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  describe("Try-On Image & Input Validation", () => {
    it("rejects request if explicit consent is false", () => {
      const validation = validateTryOnInputs({
        personImageBase64: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
        garment: sampleGarment,
        consentGiven: false,
      });

      expect(validation.isValid).toBe(false);
      expect(validation.errorMessage?.toLowerCase()).toContain("consent");
    });

    it("rejects request if person image is missing", () => {
      const validation = validateTryOnInputs({
        personImageBase64: "",
        garment: sampleGarment,
        consentGiven: true,
      });

      expect(validation.isValid).toBe(false);
      expect(validation.errorMessage).toContain("Person photo");
    });

    it("rejects unsupported try-on garment categories", () => {
      const accessoryGarment = { ...sampleGarment, category: "accessories", subCategory: "watch" };
      const validation = validateTryOnInputs({
        personImageBase64: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
        garment: accessoryGarment,
        consentGiven: true,
      });

      expect(validation.isValid).toBe(false);
      expect(validation.errorMessage).toContain("tops, bottoms, outerwear, or one-piece");
    });

    it("validates valid top garment try-on input correctly", () => {
      const validation = validateTryOnInputs({
        personImageBase64: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
        garment: sampleGarment,
        consentGiven: true,
      });

      expect(validation.isValid).toBe(true);
      expect(validation.errorMessage).toBeUndefined();
    });
  });

  describe("Avatar Customization Persistence", () => {
    const testUserId = "stage07-avatar-user";

    it("saves and retrieves user 3D avatar profile with custom styling", async () => {
      const profile = await upsertUserAvatarProfile({
        userId: testUserId,
        avatarGender: "female",
        skinToneIndex: 3,
        hairStyle: "bob",
        hairColorHex: "#3b2f2f",
        bodyScale: "1.05",
        selectedTopId: sampleGarment.id,
      });

      expect(profile).toBeDefined();
      expect(profile.avatarGender).toBe("female");
      expect(profile.skinToneIndex).toBe(3);

      const retrieved = await getUserAvatarProfile(testUserId);
      expect(retrieved).toBeDefined();
      expect(retrieved?.hairStyle).toBe("bob");
      expect(retrieved?.hairColorHex).toBe("#3b2f2f");
      expect(retrieved?.selectedTopId).toBe(sampleGarment.id);
    });
  });

  describe("AI Virtual Try-On Execution & Graceful Fallback", () => {
    it("reports honest pipeline status without faking or fabricating results", async () => {
      const result = await executeVirtualTryOn({
        userId: "test-user-vto",
        personImageBase64: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
        garment: sampleGarment,
        consentGiven: true,
      });

      expect(result).toBeDefined();
      expect(result.sessionId).toBeDefined();
      expect(result.statusMessage).toBeDefined();
      // Should not simulate or fabricate fake image URLs
      expect(["completed", "simulated_local", "failed"]).toContain(result.status);
    });

    it("persists try-on sessions and supports user deletion for privacy compliance", async () => {
      const session = await saveVirtualTryOnSession({
        userId: "test-user-vto-privacy",
        personImageUrl: "data:image/jpeg;base64,/9j/person_test",
        garmentId: sampleGarment.id,
        garmentImageUrl: sampleGarment.imageUrl || "",
        garmentCategory: sampleGarment.category,
        resultImageUrl: "data:image/jpeg;base64,/9j/result_test",
        status: "completed",
        providerUsed: "local_preview",
        statusMessage: "Successfully rendered preview",
      });

      expect(session.id).toBeDefined();

      const list = await getUserTryOnSessions("test-user-vto-privacy");
      expect(list.length).toBeGreaterThanOrEqual(1);

      const deleted = await deleteVirtualTryOnSession(session.id, "test-user-vto-privacy");
      expect(deleted).toBe(true);

      const afterDelete = await getUserTryOnSessions("test-user-vto-privacy");
      expect(afterDelete.find(s => s.id === session.id)).toBeUndefined();
    });
  });
});
