import { apiRequest } from "../../shared/api/httpClient";

export type ReadinessStatus = "READY" | "MODERATE" | "DELOAD";
export type RadarRiskLevel = "HIGH" | "WATCH" | "STABLE";

export interface ReadinessItem {
  id: number;
  checkDate: string;
  sleepHours: number;
  sorenessLevel: number;
  stressLevel: number;
  energyLevel: number;
  readinessScore: number;
  statusCode: ReadinessStatus;
  adviceVi: string;
  adviceEn: string;
  note: string | null;
  createdAt: string;
}

export interface ReadinessSummary {
  totalCheckIns: number;
  latestScore: number | null;
  avg7DayScore: number | null;
  latestStatusCode: ReadinessStatus | null;
  latestAdviceVi: string | null;
  latestAdviceEn: string | null;
}

export interface ReadinessHistoryResponse {
  summary: ReadinessSummary;
  items: ReadinessItem[];
}

export interface MemberRadarItem {
  memberId: number;
  memberName: string;
  latestReadinessScore: number | null;
  lastCheckDate: string | null;
  unacknowledgedNotes: number;
  riskLevel: RadarRiskLevel;
  reasonVi: string;
  reasonEn: string;
}

export interface TrainerRadarResponse {
  summary: {
    totalTracked: number;
    highRisk: number;
    watchCount: number;
    stableCount: number;
  };
  members: MemberRadarItem[];
}

export const readinessApi = {
  async getMyHistory(): Promise<ReadinessHistoryResponse | null> {
    try {
      const res = await apiRequest<ReadinessHistoryResponse>("/api/v1/member/readiness");
      return res.data ?? null;
    } catch {
      return null;
    }
  },

  async upsertCheckIn(payload: {
    checkDate: string;
    sleepHours: number;
    sorenessLevel: number;
    stressLevel: number;
    energyLevel: number;
    note?: string;
  }): Promise<ReadinessItem | null> {
    const res = await apiRequest<ReadinessItem>("/api/v1/member/readiness", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data ?? null;
  },

  async getTrainerRadar(): Promise<TrainerRadarResponse | null> {
    try {
      const res = await apiRequest<TrainerRadarResponse>("/api/v1/pt/members/radar");
      return res.data ?? null;
    } catch {
      return null;
    }
  },

  async getMemberHistory(memberId: number): Promise<ReadinessHistoryResponse | null> {
    try {
      const res = await apiRequest<ReadinessHistoryResponse>(
        `/api/v1/pt/members/${memberId}/readiness`
      );
      return res.data ?? null;
    } catch {
      return null;
    }
  },
};
