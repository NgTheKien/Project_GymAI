import { describe, expect, it } from "vitest";
import {
  compareDryRunVerdicts,
  evaluateKbThresholdDryRun,
  toWorkAngle,
} from "./kbDryRunHelper";

describe("kbDryRunHelper", () => {
  it("normalizes work angle for MIN_ANGLE and MAX_ANGLE", () => {
    expect(toWorkAngle("MIN_ANGLE", 90)).toBe(90);
    expect(toWorkAngle("MAX_ANGLE", 150)).toBe(30);
  });

  it("evaluates MIN_ANGLE exercise depth, ROM, and torso lean", () => {
    const thresholds = {
      repPeak: "MIN_ANGLE",
      targetAngleDeg: 90,
      minRomDeg: 60,
      torsoLeanMaxDeg: 45,
    };

    const pass = evaluateKbThresholdDryRun(thresholds, {
      measuredAngleDeg: 85,
      observedRomDeg: 70,
      torsoLeanDeg: 35,
    });
    expect(pass.passed).toBe(true);
    expect(pass.faults).toEqual([]);

    const fail = evaluateKbThresholdDryRun(thresholds, {
      measuredAngleDeg: 105,
      observedRomDeg: 50,
      torsoLeanDeg: 52,
    });
    expect(fail.passed).toBe(false);
    expect(fail.faults).toEqual(["INSUFFICIENT_ROM", "SHALLOW_DEPTH", "BACK_ROUNDING"]);
  });

  it("evaluates MAX_ANGLE exercise correctly and detects verdict changes", () => {
    const current = {
      repPeak: "MAX_ANGLE",
      targetAngleDeg: 160,
      minRomDeg: 50,
      torsoLeanMaxDeg: null,
    };
    const draft = {
      repPeak: "MAX_ANGLE",
      targetAngleDeg: 145,
      minRomDeg: 50,
      torsoLeanMaxDeg: null,
    };

    const cmp = compareDryRunVerdicts(current, draft, {
      measuredAngleDeg: 150,
      observedRomDeg: 60,
      torsoLeanDeg: null,
    });
    expect(cmp.current.passed).toBe(false);
    expect(cmp.current.faults).toEqual(["SHALLOW_DEPTH"]);
    expect(cmp.draft.passed).toBe(true);
    expect(cmp.changed).toBe(true);
  });
});
