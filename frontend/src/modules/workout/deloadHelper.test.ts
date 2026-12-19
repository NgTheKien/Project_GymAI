import { describe, expect, it } from "vitest";
import { computeDeloadWeightKg } from "./deloadHelper";

describe("computeDeloadWeightKg", () => {
  it("scales weight by -12.5% rounded to nearest 2.5 kg when DELOAD", () => {
    expect(computeDeloadWeightKg(100, "DELOAD")).toBe(87.5);
    expect(computeDeloadWeightKg(80, "DELOAD")).toBe(70);
    expect(computeDeloadWeightKg(62.5, "DELOAD")).toBe(55);
    expect(computeDeloadWeightKg(2, "DELOAD")).toBe(2.5);
  });

  it("keeps original weight for READY, MODERATE, or null", () => {
    expect(computeDeloadWeightKg(100, "READY")).toBe(100);
    expect(computeDeloadWeightKg(100, "MODERATE")).toBe(100);
    expect(computeDeloadWeightKg(100, null)).toBe(100);
  });
});
