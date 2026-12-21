import { apiRequest, type ApiResponse } from "../../shared/api/httpClient";

export type PostureViewType = "FRONT" | "SIDE";

export interface PostureKeypoint {
  index: number;
  name?: string;
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface PostureAnalyzeRequest {
  viewType: PostureViewType;
  keypoints: PostureKeypoint[];
}

export interface PostureRatios {
  shoulderToHipRatio: number;
  armToTorsoRatio: number;
  thighToShinRatio: number;
  shoulderTiltDeg: number;
  headForwardOffset: number;
  shoulderProtraction: number;
}

export interface PostureFinding {
  code: string;
  labelVi: string;
  severity: string;
  measuredValue: number;
  threshold: number;
  ruleExplanation: string;
}

export interface PostureAnalyzeResponse {
  id: number;
  viewType: PostureViewType;
  ratios: PostureRatios;
  findings: PostureFinding[];
  aiFeedback: string;
  createdAt: string;
}

export function analyzePosture(
  payload: PostureAnalyzeRequest
): Promise<ApiResponse<PostureAnalyzeResponse>> {
  return apiRequest<PostureAnalyzeResponse>("/api/v1/posture/analyze", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function listPostureAnalyses(): Promise<ApiResponse<PostureAnalyzeResponse[]>> {
  return apiRequest<PostureAnalyzeResponse[]>("/api/v1/posture/analyses", {
    method: "GET",
  });
}

export const postureApi = {
  analyze: analyzePosture,
  listHistory: listPostureAnalyses,
};
