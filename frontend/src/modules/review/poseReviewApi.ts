import { apiRequest } from "../../shared/api/httpClient";

export type BlindLabelCode =
  | "GOOD_FORM"
  | "KNEE_VALGUS"
  | "SHALLOW_DEPTH"
  | "ROUNDED_BACK"
  | "BAR_DRIFT";

export interface PoseSessionItem {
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

export interface PoseCompareResponse {
  first: PoseSessionItem;
  second: PoseSessionItem;
  scoreDelta: number;
  faultRateDeltaPct: number;
  minAngleDeltaDeg: number;
  maxAngleDeltaDeg: number;
  summaryVi: string;
  summaryEn: string;
}

export interface ClipConsensusItem {
  clipId: number;
  exerciseName: string;
  sessionDate: string;
  totalVotes: number;
  majorityLabel: BlindLabelCode | null;
  agreementPct: number;
  voteBreakdown: Record<string, number>;
  revealed?: boolean;
  myLabel?: BlindLabelCode | null;
}

export interface ConsensusOverviewResponse {
  totalVotes: number;
  evaluatedClips: number;
  averageAgreementPct: number;
  clips: ClipConsensusItem[];
}

export const poseReviewApi = {
  async listSessions(memberId?: number): Promise<PoseSessionItem[]> {
    try {
      const qs = memberId ? `?memberId=${memberId}` : "";
      const res = await apiRequest<PoseSessionItem[]>(`/api/v1/pt/pose-reviews${qs}`);
      return Array.isArray(res.data) ? res.data : [];
    } catch {
      return [];
    }
  },

  async createSession(payload: {
    memberId: number;
    exerciseName: string;
    sessionDate: string;
    minAngleDeg: number;
    maxAngleDeg: number;
    repCount: number;
    faultyReps: number;
    faultCodes?: string;
    overallScore: number;
  }): Promise<PoseSessionItem | null> {
    const res = await apiRequest<PoseSessionItem>("/api/v1/pt/pose-reviews", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data ?? null;
  },

  async compare(firstId: number, secondId: number): Promise<PoseCompareResponse | null> {
    try {
      const res = await apiRequest<PoseCompareResponse>(
        `/api/v1/pt/pose-reviews/compare?a=${firstId}&b=${secondId}`
      );
      return res.data ?? null;
    } catch {
      return null;
    }
  },

  async getConsensus(): Promise<ConsensusOverviewResponse | null> {
    try {
      const res = await apiRequest<ConsensusOverviewResponse>("/api/v1/pt/blind-consensus");
      return res.data ?? null;
    } catch {
      return null;
    }
  },

  async submitVote(payload: {
    clipId: number;
    labelCode: BlindLabelCode;
    confidencePct: number;
    comment?: string;
  }): Promise<ConsensusOverviewResponse | null> {
    const res = await apiRequest<ConsensusOverviewResponse>("/api/v1/pt/blind-consensus", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data ?? null;
  },
};
