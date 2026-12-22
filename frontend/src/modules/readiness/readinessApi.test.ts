import { afterEach, describe, expect, it, vi } from "vitest";
import { readinessApi } from "./readinessApi";

describe("readinessApi", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("saves daily readiness check-in via POST /api/v1/member/readiness", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            id: 5,
            checkDate: "2026-12-17",
            sleepHours: 7.5,
            sorenessLevel: 2,
            stressLevel: 2,
            energyLevel: 4,
            readinessScore: 84,
            statusCode: "READY",
            adviceVi: "Phục hồi tốt",
            adviceEn: "Well recovered",
            note: null,
            createdAt: "2026-12-17T07:00:00Z",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const saved = await readinessApi.upsertCheckIn({
      checkDate: "2026-12-17",
      sleepHours: 7.5,
      sorenessLevel: 2,
      stressLevel: 2,
      energyLevel: 4,
    });
    expect(saved?.readinessScore).toBe(84);
    expect(saved?.statusCode).toBe("READY");
  });

  it("loads trainer adherence radar via GET /api/v1/pt/members/radar", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            summary: { totalTracked: 1, highRisk: 1, watchCount: 0, stableCount: 0 },
            members: [
              {
                memberId: 12,
                memberName: "Nguyễn Minh Khang",
                latestReadinessScore: 44,
                lastCheckDate: "2026-12-17",
                unacknowledgedNotes: 2,
                riskLevel: "HIGH",
                reasonVi: "Chỉ số sẵn sàng thấp",
                reasonEn: "Low readiness score",
              },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const radar = await readinessApi.getTrainerRadar();
    expect(radar?.summary.highRisk).toBe(1);
    expect(radar?.members[0]?.riskLevel).toBe("HIGH");
  });
});
