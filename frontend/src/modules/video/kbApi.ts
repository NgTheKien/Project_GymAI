import { apiRequest, type ApiResponse } from "../../shared/api/httpClient";
import type { ExerciseType } from "./videoApi";

export type KbJoint = "KNEE" | "HIP" | "ELBOW" | "SHOULDER" | "ANKLE";
export type KbRepPeak = "MIN_ANGLE" | "MAX_ANGLE";
export type KbCameraView = "FRONT" | "SIDE";

export interface KbSource {
  code: string;
  title: string;
  publisher: string | null;
  url: string | null;
}

export interface KbExercise {
  code: string;
  nameVi: string;
  nameEn: string;
  patternCode: string;
  patternNameVi: string;
  equipment: string;
  primaryJoint: KbJoint;
  primaryJointVi: string;
  repPeak: KbRepPeak;
  targetAngleDeg: number;
  torsoLeanMaxDeg: number | null;
  checkKneeValgus: boolean;
  checkAsymmetry: boolean;
  slowRepMs: number;
  cameraView: KbCameraView;
  replayProfile: ExerciseType;
  primaryMusclesVi: string;
  cuesVi: string;
  stepsVi?: string | null;
  commonMistakesVi?: string | null;
  safetyNotesVi?: string | null;
  imgDir?: string | null;
  gifFile?: string | null;
  techniqueSource: KbSource | null;
  thresholdSource: KbSource | null;
}

export interface KbFault {
  errorType: string;
  nameVi: string;
  whyVi: string;
  fixVi: string;
  source: KbSource | null;
}

export interface KbPattern {
  code: string;
  nameVi: string;
  descriptionVi: string;
  exerciseCount: number;
  faults: KbFault[];
}

export interface KbExerciseGroup {
  patternCode: string;
  patternNameVi: string;
  items: KbExercise[];
}

export const DEFAULT_KB_EXERCISE_CODE = "BARBELL_BACK_SQUAT";

export const LEGACY_EXERCISE_CODES: Record<ExerciseType, string> = {
  SQUAT: "BARBELL_BACK_SQUAT",
  BENCH_PRESS: "BARBELL_BENCH_PRESS",
  DEADLIFT: "CONVENTIONAL_DEADLIFT",
};

/** Video mẫu dựng sẵn chỉ có chuyển động gối, hông, khuỷu nên chỉ thử được với bài dùng các khớp này. */
const SAMPLE_JOINTS: readonly KbJoint[] = ["KNEE", "HIP", "ELBOW"];

export function supportsSampleVideo(exercise: KbExercise | null | undefined): boolean {
  if (!exercise) return true;
  return SAMPLE_JOINTS.includes(exercise.primaryJoint);
}

/** Số loại lỗi Rule Engine sẽ kiểm tra cho bài này (biên độ và nhịp luôn có). */
export function countChecks(exercise: KbExercise): number {
  let count = 2;
  if (exercise.checkKneeValgus) count += 1;
  if (exercise.torsoLeanMaxDeg !== null) count += 1;
  if (exercise.checkAsymmetry) count += 1;
  return count;
}

export function groupExercisesByPattern(list: KbExercise[]): KbExerciseGroup[] {
  const groups: KbExerciseGroup[] = [];
  const index = new Map<string, KbExerciseGroup>();
  for (const item of list) {
    let group = index.get(item.patternCode);
    if (!group) {
      group = { patternCode: item.patternCode, patternNameVi: item.patternNameVi, items: [] };
      index.set(item.patternCode, group);
      groups.push(group);
    }
    group.items.push(item);
  }
  return groups;
}

export function listKbExercises(patternCode?: string): Promise<ApiResponse<KbExercise[]>> {
  const query = patternCode ? `?pattern=${encodeURIComponent(patternCode)}` : "";
  return apiRequest<KbExercise[]>(`/api/v1/kb/exercises${query}`, { method: "GET" });
}

export function listKbPatterns(): Promise<ApiResponse<KbPattern[]>> {
  return apiRequest<KbPattern[]>("/api/v1/kb/patterns", { method: "GET" });
}

export const kbApi = {
  listExercises: listKbExercises,
  listPatterns: listKbPatterns,
};
