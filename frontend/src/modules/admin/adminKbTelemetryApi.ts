import { apiRequest } from "../../shared/api/httpClient";

export interface KbFaultRuleItem {
  id: number;
  patternCode: string;
  errorType: string;
  nameVi: string;
  nameEn: string | null;
  fixVi: string;
  fixEn: string | null;
  sourceCode: string;
}

export interface KbExerciseThresholdItem {
  code: string;
  nameVi: string;
  nameEn: string;
  patternCode: string;
  primaryJoint: string;
  targetAngleDeg: number;
  minRomDeg: number;
  torsoLeanMaxDeg: number | null;
}

export interface KbRulesResponse {
  faults: KbFaultRuleItem[];
  exercises: KbExerciseThresholdItem[];
}

export interface FeatureTelemetryItem {
  feature: string;
  callCount: number;
  avgLatencyMs: number;
  fallbackRatePct: number;
}

export interface RecentAiLogItem {
  id: number;
  feature: string;
  model: string;
  latencyMs: number;
  status: string;
  fallbackUsed: boolean;
  createdAt: string;
}

export interface AiTelemetryResponse {
  totalCalls: number;
  avgLatencyMs: number;
  fallbackRatePct: number;
  errorRatePct: number;
  byFeature: FeatureTelemetryItem[];
  recentLogs: RecentAiLogItem[];
}

export const adminKbTelemetryApi = {
  async listKbRules(query?: string): Promise<KbRulesResponse> {
    const suffix = query && query.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
    const res = await apiRequest<KbRulesResponse>(`/api/v1/admin/kb-rules${suffix}`);
    return res.data ?? { faults: [], exercises: [] };
  },

  async updateFaultRule(
    id: number,
    payload: { nameVi: string; nameEn?: string | null; fixVi: string; fixEn?: string | null }
  ): Promise<KbFaultRuleItem | null> {
    const res = await apiRequest<KbFaultRuleItem>(`/api/v1/admin/kb-rules/faults/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    return res.data ?? null;
  },

  async updateExerciseThreshold(
    code: string,
    payload: { targetAngleDeg: number; minRomDeg: number; torsoLeanMaxDeg?: number | null }
  ): Promise<KbExerciseThresholdItem | null> {
    const res = await apiRequest<KbExerciseThresholdItem>(
      `/api/v1/admin/kb-rules/exercises/${encodeURIComponent(code)}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      }
    );
    return res.data ?? null;
  },

  async getAiTelemetry(): Promise<AiTelemetryResponse | null> {
    try {
      const res = await apiRequest<AiTelemetryResponse>("/api/v1/admin/ai-telemetry");
      return res.data ?? null;
    } catch {
      return null;
    }
  },
};
