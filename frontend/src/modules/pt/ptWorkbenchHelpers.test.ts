import { describe, expect, it } from "vitest";
import { computeBmi } from "./Member360Drawer";
import type { PtVideoReviewItem } from "./ptApi";
import { buildChecklistNoteText } from "./TrainerReviewsPage";

describe("Member360Drawer computeBmi", () => {
  it("computes BMI and classifies normal, underweight, overweight, and obese", () => {
    expect(computeBmi(175, 70)).toEqual({
      bmi: 22.9,
      categoryVi: "Bình thường",
      categoryEn: "Normal",
      tone: "ok",
    });
    expect(computeBmi(175, 52)?.categoryEn).toBe("Underweight");
    expect(computeBmi(175, 82)?.categoryEn).toBe("Overweight");
    expect(computeBmi(170, 95)?.categoryEn).toBe("Obese");
  });

  it("returns null when height or weight is missing or non-positive", () => {
    expect(computeBmi(null, 70)).toBeNull();
    expect(computeBmi(175, null)).toBeNull();
    expect(computeBmi(0, 70)).toBeNull();
    expect(computeBmi(175, -5)).toBeNull();
  });
});

describe("TrainerReviewsPage buildChecklistNoteText", () => {
  const sampleItem: PtVideoReviewItem = {
    id: 42,
    memberId: 7,
    memberName: "Nguyen Van A",
    memberEmail: "a@gymai.vn",
    exercise: "SQUAT",
    fps: 10,
    frameCount: 30,
    repCount: 2,
    status: "PENDING_REVIEW",
    aiFeedback: "AI summary",
    finalFeedback: null,
    frames: [],
    reviewedAt: null,
    createdAt: "2026-12-20T00:00:00Z",
    reps: [
      {
        repIndex: 1,
        depthOk: false,
        kneeValgus: true,
        backRounding: false,
        asymmetry: false,
        durationMs: 2200,
        isSlow: false,
        aiFlagged: true,
        peakFrameIndex: 12,
        summaryVi: "Rep 1 cần chỉnh",
        faults: [
          {
            errorType: "KNEE_VALGUS",
            nameVi: "Chụm gối",
            measuredValue: 18,
            thresholdValue: 12,
            unit: "°",
            fixVi: "Mở gối theo mũi chân.",
          },
          {
            errorType: "SHALLOW_DEPTH",
            nameVi: "Chưa đủ sâu",
            measuredValue: 98,
            thresholdValue: 90,
            unit: "°",
            fixVi: null,
          },
        ],
      },
    ],
  };

  it("formats only checked faults in VI and EN", () => {
    const vi = buildChecklistNoteText(sampleItem, { "42:1:KNEE_VALGUS": true, "42:1:SHALLOW_DEPTH": false }, false);
    expect(vi).toBe("Rep #1 (Chụm gối): Mở gối theo mũi chân.");

    const en = buildChecklistNoteText(sampleItem, { "42:1:KNEE_VALGUS": false, "42:1:SHALLOW_DEPTH": true }, true);
    expect(en).toBe("Rep #1 (SHALLOW_DEPTH): Refine form and control.");

    const none = buildChecklistNoteText(sampleItem, { "42:1:KNEE_VALGUS": false, "42:1:SHALLOW_DEPTH": false }, false);
    expect(none).toBe("");
  });
});
