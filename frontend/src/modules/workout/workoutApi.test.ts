import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computeEpley1Rm, workoutApi } from "./workoutApi";

describe("workoutApi & Epley 1RM calculation", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => {
        store.clear();
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("computes Epley 1RM accurately for single and multi-rep sets", () => {
    expect(computeEpley1Rm(100, 1)).toBe(100);
    expect(computeEpley1Rm(80, 5)).toBe(93.3);
    expect(computeEpley1Rm(60, 8)).toBe(76);
  });

  it("calls POST /api/v1/workouts/parse and handles PARSE_FAILED gracefully", async () => {
    localStorage.setItem("gymai_token", "test-jwt");
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          code: "OK",
          message: "Không thể tự động tách thông số sau 2 lần thử.",
          data: {
            status: "PARSE_FAILED",
            parseAttempts: 2,
            maskedText: "hom nay troi dep",
            parsedJson: null,
            sets: [],
          },
          timestamp: "2026-12-14T13:30:00+07:00",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const res = await workoutApi.parse("hom nay troi dep", "2026-12-14");
    expect(fetchSpy).toHaveBeenCalledWith(
      "/api/v1/workouts/parse",
      expect.objectContaining({ method: "POST" })
    );
    expect(res.data?.status).toBe("PARSE_FAILED");
    expect(res.data?.parseAttempts).toBe(2);
  });

  it("calls POST /api/v1/workouts to save manual or parsed sets", async () => {
    localStorage.setItem("gymai_token", "test-jwt");
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          code: "OK",
          message: "MSG-01",
          data: {
            id: 12,
            memberId: 3,
            sessionDate: "2026-12-14",
            rawText: "Squat 80kg 3 hiep 5 cai RPE 8",
            parsedJson: null,
            parseAttempts: 1,
            status: "AUTO_APPROVED",
            sets: [
              {
                id: 101,
                exercise: "SQUAT",
                setNo: 1,
                weightKg: 80,
                reps: 5,
                rpe: 8,
                estimated1Rm: 93.3,
              },
            ],
            maxEstimated1RmByExercise: { SQUAT: 93.3 },
            createdAt: "2026-12-14T13:30:00Z",
          },
          timestamp: "2026-12-14T13:30:00+07:00",
        }),
        { status: 201, headers: { "Content-Type": "application/json" } }
      )
    );

    const res = await workoutApi.create({
      sessionDate: "2026-12-14",
      rawText: "Squat 80kg 3 hiep 5 cai RPE 8",
      sets: [{ exercise: "SQUAT", setNo: 1, weightKg: 80, reps: 5, rpe: 8 }],
    });

    expect(res.data?.id).toBe(12);
    expect(res.data?.maxEstimated1RmByExercise.SQUAT).toBe(93.3);
  });
});
