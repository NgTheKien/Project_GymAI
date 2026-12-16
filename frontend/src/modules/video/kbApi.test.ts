import { afterEach, describe, expect, it, vi } from "vitest";
import {
  countChecks,
  groupExercisesByPattern,
  LEGACY_EXERCISE_CODES,
  listKbExercises,
  listKbPatterns,
  supportsSampleVideo,
  type KbExercise,
} from "./kbApi";

function makeExercise(overrides: Partial<KbExercise>): KbExercise {
  return {
    code: "BARBELL_BACK_SQUAT",
    nameVi: "Squat tạ đòn sau gáy",
    nameEn: "Barbell Back Squat",
    patternCode: "SQUAT",
    patternNameVi: "Squat (gập gối và hông hai chân)",
    equipment: "BARBELL",
    primaryJoint: "KNEE",
    primaryJointVi: "Góc gối",
    repPeak: "MIN_ANGLE",
    targetAngleDeg: 100,
    torsoLeanMaxDeg: 48,
    checkKneeValgus: true,
    checkAsymmetry: true,
    slowRepMs: 3400,
    cameraView: "FRONT",
    replayProfile: "SQUAT",
    primaryMusclesVi: "Đùi trước, mông",
    cuesVi: "Hạ sâu, gối theo mũi chân.",
    techniqueSource: null,
    thresholdSource: null,
    ...overrides,
  };
}

function okResponse(data: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      success: true,
      code: "OK",
      message: "OK",
      data,
      timestamp: "2026-12-16T12:00:00+07:00",
    }),
  };
}

describe("kbApi", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("loads all exercises from GET /api/v1/kb/exercises", async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse([makeExercise({})]));
    vi.stubGlobal("fetch", fetchMock);

    const res = await listKbExercises();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/kb/exercises");
    expect(init.method).toBe("GET");
    expect(res.data?.[0].code).toBe("BARBELL_BACK_SQUAT");
  });

  it("filters exercises by movement pattern", async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse([]));
    vi.stubGlobal("fetch", fetchMock);

    await listKbExercises("VERTICAL_PULL");

    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/kb/exercises?pattern=VERTICAL_PULL");
  });

  it("loads movement patterns from GET /api/v1/kb/patterns", async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse([]));
    vi.stubGlobal("fetch", fetchMock);

    await listKbPatterns();

    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/kb/patterns");
  });

  it("groups exercises by pattern keeping server order", () => {
    const groups = groupExercisesByPattern([
      makeExercise({ code: "A", patternCode: "SQUAT" }),
      makeExercise({ code: "B", patternCode: "HINGE", patternNameVi: "Bản lề hông" }),
      makeExercise({ code: "C", patternCode: "SQUAT" }),
    ]);

    expect(groups.map((g) => g.patternCode)).toEqual(["SQUAT", "HINGE"]);
    expect(groups[0].items.map((i) => i.code)).toEqual(["A", "C"]);
    expect(groups[1].patternNameVi).toBe("Bản lề hông");
  });

  it("counts checks declared for an exercise", () => {
    expect(countChecks(makeExercise({}))).toBe(5);
    expect(
      countChecks(
        makeExercise({ checkKneeValgus: false, torsoLeanMaxDeg: null, checkAsymmetry: false })
      )
    ).toBe(2);
  });

  it("allows sample video only for joints present in the built-in samples", () => {
    expect(supportsSampleVideo(makeExercise({ primaryJoint: "ELBOW" }))).toBe(true);
    expect(supportsSampleVideo(makeExercise({ primaryJoint: "SHOULDER" }))).toBe(false);
    expect(supportsSampleVideo(makeExercise({ primaryJoint: "ANKLE" }))).toBe(false);
    expect(supportsSampleVideo(null)).toBe(true);
  });

  it("maps the 3 legacy exercises to knowledge-base codes", () => {
    expect(LEGACY_EXERCISE_CODES.SQUAT).toBe("BARBELL_BACK_SQUAT");
    expect(LEGACY_EXERCISE_CODES.BENCH_PRESS).toBe("BARBELL_BENCH_PRESS");
    expect(LEGACY_EXERCISE_CODES.DEADLIFT).toBe("CONVENTIONAL_DEADLIFT");
  });
});
