import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { progressApi } from "./progressApi";

describe("progressApi (UC-05 1RM timeline & alerts)", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
      clear: () => store.clear(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("fetches 1RM time series with optional exercise query", async () => {
    localStorage.setItem("gymai_token", "jwt-token");
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          code: "OK",
          message: null,
          data: {
            series: [
              {
                date: "2026-12-10",
                exercise: "SQUAT",
                estimated1Rm: 93.3,
                topWeightKg: 80,
                totalVolumeKg: 1200,
                avgRpe: 8,
              },
            ],
            summaryByExercise: {
              SQUAT: {
                exercise: "SQUAT",
                current1Rm: 93.3,
                start1Rm: 93.3,
                deltaKg: 0,
                deltaPct: 0,
                bestWeightKg: 80,
                sessionCount: 1,
              },
            },
            big3Total1Rm: 93.3,
          },
          timestamp: "2026-12-14T14:00:00+07:00",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const res = await progressApi.getOneRmProgress("SQUAT");
    expect(spy).toHaveBeenCalledWith(
      "/api/v1/progress/1rm?exercise=SQUAT",
      expect.any(Object)
    );
    expect(res.data?.big3Total1Rm).toBe(93.3);
  });

  it("lists alerts and marks alert as read", async () => {
    localStorage.setItem("gymai_token", "jwt-token");
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            code: "OK",
            message: null,
            data: [
              {
                id: 5,
                type: "FAST_LOAD_INCREASE",
                severity: "HIGH",
                titleVi: "Cảnh báo tăng tải nhanh",
                message: "Tăng > 10%",
                actionHintVi: "Kiểm tra form",
                isRead: false,
                createdAt: "2026-12-14T14:00:00Z",
              },
            ],
            timestamp: "2026-12-14T14:00:00+07:00",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            code: "OK",
            message: "Đã đánh dấu đã đọc.",
            data: {
              id: 5,
              type: "FAST_LOAD_INCREASE",
              severity: "HIGH",
              titleVi: "Cảnh báo tăng tải nhanh",
              message: "Tăng > 10%",
              actionHintVi: "Kiểm tra form",
              isRead: true,
              createdAt: "2026-12-14T14:00:00Z",
            },
            timestamp: "2026-12-14T14:01:00+07:00",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );

    const list = await progressApi.listAlerts();
    expect(list.data).toHaveLength(1);
    const updated = await progressApi.markAlertRead(5);
    expect(updated.data?.isRead).toBe(true);
  });
});
