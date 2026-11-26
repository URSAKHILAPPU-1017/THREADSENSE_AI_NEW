import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

describe("ThreadView asset contract", () => {
  it("uses a real GLB asset path and does not contain the primitive createHuman renderer", () => {
    const source = readFileSync("client/src/components/ThreadView3D.tsx", "utf8");
    expect(source).toContain("GLTFLoader");
    expect(source).toContain("/manus-storage/mpfb_0b7c4989.glb");
    expect(source).not.toContain("function createHuman");
    expect(source).not.toContain("CapsuleGeometry");
  });
});
