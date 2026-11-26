import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const homeSource = readFileSync(
  new URL("../client/src/pages/Home.tsx", import.meta.url),
  "utf8"
);

describe("dynamic option keys", () => {
  it("uses scoped stable keys for style, fit, occasion, and weather options", () => {
    expect(homeSource).toContain("style-option-${index}-");
    expect(homeSource).toContain("fit-option-${index}-");
    expect(homeSource).toContain("occasion-${index}-");
    expect(homeSource).toContain("weather-${index}-");
    expect(homeSource).toContain("fit-choice-${index}-");
    expect(homeSource).toContain("style-choice-${index}-");
  });

  it("does not use raw option or tag labels as React keys", () => {
    expect(homeSource).not.toMatch(/key=\{option\}/);
    expect(homeSource).not.toMatch(/key=\{tag\}/);
  });
});
