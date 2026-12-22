import { describe, expect, it } from "vitest";
import { computeAverageRpe, computeSetVolumeKg, filterItemsBySearch } from "./trainerWorkflowHelpers";

describe("trainerWorkflowHelpers", () => {
  it("computes total volume and average RPE accurately", () => {
    const sets = [
      { weightKg: 80, reps: 5, rpe: 8 },
      { weightKg: 60, reps: 10, rpe: 7 },
    ];
    expect(computeSetVolumeKg(sets)).toBe(1000);
    expect(computeAverageRpe(sets)).toBe(7.5);
    expect(computeAverageRpe([])).toBeNull();
  });

  it("filters items case-insensitively by name or email", () => {
    const list = [
      { fullName: "Nguyễn Minh Khang", email: "khang@gymai.vn" },
      { fullName: "Trần Gia Huy", email: "huy@gymai.vn" },
    ];
    expect(filterItemsBySearch(list, "khang").length).toBe(1);
    expect(filterItemsBySearch(list, "huy@gymai.vn").length).toBe(1);
    expect(filterItemsBySearch(list, "").length).toBe(2);
  });
});
