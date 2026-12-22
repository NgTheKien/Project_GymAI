import { apiRequest } from "../../shared/api/httpClient";
import type { WorkoutExerciseCode } from "../workout/workoutApi";

export type VideoReviewStatus =
  | "PENDING_REVIEW"
  | "APPROVED"
  | "REVISED"
  | "REJECTED"
  | "AUTO_APPROVED";

export type VideoErrorTypeCode =
  | "SHALLOW_DEPTH"
  | "KNEE_VALGUS"
  | "BACK_ROUNDING"
  | "ASYMMETRY";

export interface PtKeypoint {
  index: number;
  name?: string;
  x: number;
  y: number;
  visibility?: number | null;
}

export interface PtFrameDto {
  frameIndex: number;
  keypoints: PtKeypoint[];
}

export interface PtRepFaultDto {
  errorType: string;
  nameVi: string;
  measuredValue: number | null;
  thresholdValue: number | null;
  unit: string | null;
  fixVi: string | null;
}

export interface PtRepResultDto {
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
  faults?: PtRepFaultDto[];
}

export interface AssignedMemberSummary {
  memberId: number;
  fullName: string;
  email: string;
  heightCm: number | null;
  weightKg: number | null;
  gender: string | null;
  birthYear: number | null;
  totalVideoAnalyses: number;
  pendingReviewCount: number;
}

export interface PtVideoReviewItem {
  id: number;
  memberId: number;
  memberName: string;
  memberEmail: string;
  exercise: WorkoutExerciseCode;
  exerciseCode?: string | null;
  exerciseNameVi?: string | null;
  fps: number;
  frameCount: number;
  repCount: number;
  status: VideoReviewStatus;
  aiFeedback: string | null;
  finalFeedback: string | null;
  reps: PtRepResultDto[];
  frames: PtFrameDto[];
  reviewedAt: string | null;
  createdAt: string;
}

export interface MyLabelEntry {
  repIndex: number;
  errorType: VideoErrorTypeCode;
  isError: boolean;
}

export interface BlindEvalTaskDto {
  videoAnalysisId: number;
  exercise: WorkoutExerciseCode;
  fps: number;
  frameCount: number;
  repCount: number;
  frames: PtFrameDto[];
  myLabels: MyLabelEntry[];
  createdAt: string;
  interRaterAgreementPct?: number | null;
  raterCount?: number | null;
  agreementRevealed?: boolean;
}

export const ERROR_TYPE_LABELS: Record<VideoErrorTypeCode, string> = {
  SHALLOW_DEPTH: "Chưa đủ độ sâu (Shallow Depth)",
  KNEE_VALGUS: "Chụm gối vào trong (Knee Valgus)",
  BACK_ROUNDING: "Cong lưng dưới (Back Rounding)",
  ASYMMETRY: "Lệch hai bên (Asymmetry)",
};

export const ptApi = {
  async listMembers() {
    return apiRequest<AssignedMemberSummary[]>("/api/v1/pt/members");
  },
  async listReviews(status?: VideoReviewStatus) {
    const query = status ? `?status=${status}` : "";
    return apiRequest<PtVideoReviewItem[]>(`/api/v1/pt/reviews${query}`);
  },
  async submitReview(id: number, status: "APPROVED" | "REVISED" | "REJECTED", finalFeedback: string) {
    return apiRequest<PtVideoReviewItem>(`/api/v1/pt/reviews/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status, finalFeedback }),
    });
  },
  async listBlindEvalTasks() {
    return apiRequest<BlindEvalTaskDto[]>("/api/v1/eval/tasks");
  },
  async submitBlindLabels(videoAnalysisId: number, labels: MyLabelEntry[]) {
    return apiRequest<MyLabelEntry[]>("/api/v1/eval/labels", {
      method: "POST",
      body: JSON.stringify({ videoAnalysisId, labels }),
    });
  },
};
