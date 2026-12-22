import { afterEach, describe, expect, it, vi } from "vitest";
import { memberPreferenceApi } from "./memberPreferenceApi";

describe("memberPreferenceApi", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("saves preferred slots via PUT /api/v1/member/preferred-slots", async () => {
    const mockWeek = { MON: ["06:30"], TUE: [], WED: [], THU: [], FRI: [], SAT: [], SUN: [] };
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ data: mockWeek }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    const saved = await memberPreferenceApi.savePreferredSlots(mockWeek);
    expect(saved?.MON).toEqual(["06:30"]);
  });

  it("creates plan switch record via POST /api/v1/member/plan-switches", async () => {
    const record = {
      id: "switch-1",
      oldPlanName: "Full Body",
      newPlanName: "Upper Lower",
      cancelledFutureCount: 2,
      note: "Đổi giáo án",
      switchedAt: "2026-12-17T10:00:00Z",
    };
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ data: record }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      })
    );

    const res = await memberPreferenceApi.createPlanSwitch({
      oldPlanName: "Full Body",
      newPlanName: "Upper Lower",
      cancelledFutureCount: 2,
      note: "Đổi giáo án",
    });
    expect(res?.newPlanName).toBe("Upper Lower");
    expect(res?.cancelledFutureCount).toBe(2);
  });
});
