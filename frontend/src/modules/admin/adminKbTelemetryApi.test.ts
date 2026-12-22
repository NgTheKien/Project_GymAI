import { describe, expect, it, vi, beforeEach } from "vitest";
import { adminKbTelemetryApi } from "./adminKbTelemetryApi";

describe("adminKbTelemetryApi", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches KB rules and AI telemetry from admin endpoints", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: { faults: [{ id: 1, patternCode: "SQUAT", errorType: "SHALLOW_DEPTH", nameVi: "Nông", nameEn: "Shallow", fixVi: "Hạ hông", fixEn: "Lower hips", sourceCode: "NSCA" }], exercises: [] },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: { totalCalls: 5, avgLatencyMs: 310, fallbackRatePct: 20, errorRatePct: 0, byFeature: [], recentLogs: [] },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );

    const rules = await adminKbTelemetryApi.listKbRules("squat");
    expect(rules.faults).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining("/api/v1/admin/kb-rules?q=squat"), expect.any(Object));

    const telemetry = await adminKbTelemetryApi.getAiTelemetry();
    expect(telemetry?.avgLatencyMs).toBe(310);
  });
});
