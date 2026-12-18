import { describe, expect, it } from "vitest";
import { parseQuickWorkoutSentence } from "./InlineLogChips";

describe("parseQuickWorkoutSentence", () => {
  it("parses Vietnamese and English natural workout logs into structured inline chips", () => {
    const vi = parseQuickWorkoutSentence("Hôm nay Squat 80kg 3 hiệp 5 cái RPE 8");
    expect(vi).toEqual({
      exercise: "SQUAT",
      exerciseLabel: "Squat",
      weightKg: 80,
      sets: 3,
      reps: 5,
      rpe: 8,
    });

    const en = parseQuickWorkoutSentence("Bench Press 62.5kg 4 sets 8 reps RPE 7.5");
    expect(en).toEqual({
      exercise: "BENCH_PRESS",
      exerciseLabel: "Bench Press",
      weightKg: 62.5,
      sets: 4,
      reps: 8,
      rpe: 7.5,
    });

    expect(parseQuickWorkoutSentence("chỉ khởi động nhẹ")).toBeNull();
  });
});
