import { afterEach, describe, expect, it, vi } from "vitest";
import { poseReviewApi } from "./poseReviewApi";

describe("poseReviewApi", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("compares two pose sessions via GET /api/v1/pt/pose-reviews/compare", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            first: { id: 1, overallScore: 72, faultRatePct: 40, minAngleDeg: 95, maxAngleDeg: 170 },
            second: { id: 2, overallScore: 88, faultRatePct: 10, minAngleDeg: 85, maxAngleDeg: 175 },
            scoreDelta: 16,
            faultRateDeltaPct: -30,
            minAngleDeltaDeg: -10,
            maxAngleDeltaDeg: 5,
            summaryVi: "Kỹ thuật cải thiện rõ",
            summaryEn: "Clear form improvement",
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const res = await poseReviewApi.compare(1, 2);
    expect(res?.scoreDelta).toBe(16);
    expect(res?.faultRateDeltaPct).toBe(-30);
  });

  it("submits blind vote and returns consensus overview", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            totalVotes: 3,
            evaluatedClips: 1,
            averageAgreementPct: 66.7,
            clips: [
              {
                clipId: 10,
                exerciseName: "Barbell Squat",
                sessionDate: "2026-12-17",
                totalVotes: 3,
                majorityLabel: "KNEE_VALGUS",
                agreementPct: 66.7,
                voteBreakdown: { KNEE_VALGUS: 2, GOOD_FORM: 1 },
              },
            ],
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const overview = await poseReviewApi.submitVote({
      clipId: 10,
      labelCode: "KNEE_VALGUS",
      confidencePct: 90,
    });
    expect(overview?.averageAgreementPct).toBe(66.7);
    expect(overview?.clips[0]?.majorityLabel).toBe("KNEE_VALGUS");
  });
});
