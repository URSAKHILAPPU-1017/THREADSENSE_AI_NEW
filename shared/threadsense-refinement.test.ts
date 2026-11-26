import { describe, expect, it } from "vitest";
import { buildInventoryLooks, createLowConfidenceGarments, getModelProfile } from "./threadsense-refinement";

describe("THREADSENSE refinement helpers", () => {
  it("maps each inclusive gender choice to a distinct fashion model profile", () => {
    expect(getModelProfile("Male")).toMatchObject({ key: "male", silhouette: "natural-shoulder" });
    expect(getModelProfile("Female")).toMatchObject({ key: "female", silhouette: "soft-shoulder" });
    expect(getModelProfile("Other / Prefer not to say")).toMatchObject({ key: "neutral", silhouette: "neutral-fit" });
  });

  it("creates separate broad garment records with transparent low confidence", () => {
    const records = createLowConfidenceGarments(123);
    expect(records).toHaveLength(3);
    expect(new Set(records.map(record => record.category))).toEqual(new Set(["T-shirt", "Trousers", "Jacket"]));
    expect(records.every(record => record.id.includes("123"))).toBe(true);
    expect(records.every(record => record.confidence < 60)).toBe(true);
    expect(records.every(record => record.material === "Not enough evidence")).toBe(true);
  });

  it("builds recommendations from actual inventory records and selected context", () => {
    const looks = buildInventoryLooks([
      { id: "t1", name: "Black T-shirt", category: "T-shirt", color: "Black", fit: "Relaxed", style: "Minimal", tone: "charcoal" },
      { id: "b1", name: "Blue Jeans", category: "Jeans", color: "Blue", fit: "Straight", style: "Casual", tone: "indigo" },
      { id: "s1", name: "Black Sneakers", category: "Shoes", color: "Black", fit: "Regular", style: "Minimal", tone: "sneakers" },
    ], "Family function", "Cloudy", 24, "Relaxed", ["Minimal"], "Other / Prefer not to say");
    expect(looks).toHaveLength(8);
    expect(looks[0]).toMatchObject({ top: "Black T-shirt", bottom: "Blue Jeans", shoes: "Black Sneakers", occasion: "Family function", gender: "Other / Prefer not to say" });
    expect(looks[0]?.reason).toContain("24°C");
  });
});
