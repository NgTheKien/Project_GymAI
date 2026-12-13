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
  fps: number;
  frameCount?: number;
  frames: FrameKeypoints[];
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
}

export interface VideoAnalysisResult {
  id: number;
  memberId: number;
  exercise: ExerciseType;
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

export const videoApi = {
  analyze: analyzeVideo,
  list: listVideoAnalyses,
};
