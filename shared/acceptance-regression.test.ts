import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

describe("expanded 3D acceptance contracts", () => {
  it("keeps the human mounted and updates appearance without recreating the GLB scene", () => {
    const source = readFileSync("client/src/components/ThreadView3D.tsx", "utf8");
    expect(source).toContain("const HUMAN_GLB");
    expect(source).toContain("clothingRef");
    expect(source).toContain("skinRefs");
    expect(source).toContain("ensureGarmentVisibility");
    expect(source).not.toContain("boneBaseScales");
    expect(source).toContain("GLTFLoader");
    expect(source.match(/new GLTFLoader\(\)/g)?.length).toBe(1);
  });

  it("routes wardrobe selection to ThreadView and does not retain the old mannequin renderer", () => {
    const source = readFileSync("client/src/pages/Home.tsx", "utf8");
    expect(source).toContain("function selectGarment");
    expect(source).toContain("onSelectGarment={selectGarment}");
    expect(source).toContain("RealisticOutfitPreview");
    expect(source).not.toContain("function OutfitMannequin");
    expect(source).not.toContain("function GarmentArt");
  });
});
