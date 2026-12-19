import { apiRequest, type ApiResponse } from "../../shared/api/httpClient";

export type ExerciseType = "SQUAT" | "BENCH_PRESS" | "DEADLIFT";

export type VideoAnalysisStatus =
  | "PENDING_REVIEW"
  | "APPROVED"
  | "REVISED"
  | "REJECTED"
  | "AUTO_APPROVED";

export interface Keypoint {
  index: number;
  name?: string;
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface FrameKeypoints {
  frameIndex: number;
  keypoints: Keypoint[];
}

export interface VideoAnalyzeRequest {
  exercise: ExerciseType;
  /** Mã bài trong kho kiến thức. Có mã thì máy chủ chấm theo ngưỡng của đúng bài đó. */
  exerciseCode?: string;
  fps: number;
  frameCount?: number;
  frames: FrameKeypoints[];
}

export interface RepFaultItem {
  errorType: string;
  nameVi: string;
  measuredValue: number | null;
  thresholdValue: number | null;
  unit: string | null;
  fixVi: string | null;
}

export interface RepResultItem {
  repIndex: number;
  depthOk: boolean;
  kneeValgus: boolean;
  backRounding: boolean;
  asymmetry: boolean;
  durationMs: number;
  isSlow: boolean;
  aiFlagged: boolean;
  peakFrameIndex: number;
  summaryVi: string;
  faults?: RepFaultItem[];
}

export interface VideoAnalysisResult {
  id: number;
  memberId: number;
  exercise: ExerciseType;
  exerciseCode?: string | null;
  exerciseNameVi?: string | null;
  fps: number;
  frameCount: number;
  repCount: number;
  status: VideoAnalysisStatus;
  aiFeedback: string;
  finalFeedback?: string | null;
  inEvalSet: boolean;
  reps: RepResultItem[];
  frames?: FrameKeypoints[];
  createdAt: string;
}

export function analyzeVideo(
  payload: VideoAnalyzeRequest
): Promise<ApiResponse<VideoAnalysisResult>> {
  return apiRequest<VideoAnalysisResult>("/api/v1/video/analyze", {
    method: "POST",
    body: JSON.stringify({
      ...payload,
      frameCount: payload.frameCount ?? payload.frames.length,
    }),
  });
}

export function listVideoAnalyses(): Promise<ApiResponse<VideoAnalysisResult[]>> {
  return apiRequest<VideoAnalysisResult[]>("/api/v1/video/analyses", {
    method: "GET",
  });
}

export interface PoseSessionSummaryItem {
  id: number;
  memberId: number;
  memberName: string;
  exerciseName: string;
  sessionDate: string;
  minAngleDeg: number;
  maxAngleDeg: number;
  repCount: number;
  faultyReps: number;
  faultRatePct: number;
  faultCodes: string | null;
  overallScore: number;
  createdAt: string;
}

export interface MemberPoseCompareResponse {
  first: PoseSessionSummaryItem;
  second: PoseSessionSummaryItem;
  scoreDelta: number;
  faultRateDelta: number;
  minAngleDelta: number;
  maxAngleDelta: number;
  summaryVi: string;
  summaryEn: string;
}

export async function getLatestPoseComparison(
  exercise?: string
): Promise<{ available: boolean; data?: MemberPoseCompareResponse }> {
  try {
    const qs = exercise ? `?exercise=${encodeURIComponent(exercise)}` : "";
    const res = await apiRequest<MemberPoseCompareResponse>(
      `/api/v1/member/pose-sessions/compare-latest${qs}`,
      { method: "GET" }
    );
    return res.data ? { available: true, data: res.data } : { available: false };
  } catch {
    return { available: false };
  }
}

export const videoApi = {
  analyze: analyzeVideo,
  list: listVideoAnalyses,
  compareLatest: getLatestPoseComparison,
};
