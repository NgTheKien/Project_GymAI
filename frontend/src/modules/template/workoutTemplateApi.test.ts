import { afterEach, describe, expect, it, vi } from "vitest";
import { workoutTemplateApi } from "./workoutTemplateApi";

describe("workoutTemplateApi", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("evaluates progression via POST /api/v1/member/workout-templates/progression-check", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            action: "INCREASE",
            suggestedWeightKg: 62.5,
            reasonVi: "Tăng +2.5 kg",
            reasonEn: "Increase +2.5 kg",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const res = await workoutTemplateApi.checkProgression({
      currentWeightKg: 60,
      completedReps: 8,
      targetReps: 8,
      actualRpe: 7,
    });
    expect(res?.action).toBe("INCREASE");
    expect(res?.suggestedWeightKg).toBe(62.5);
  });
});
