import { apiRequest } from "../../shared/api/httpClient";

export interface BodyMeasurementItem {
  id: number;
  measuredDate: string;
  weightKg: number;
  heightCm: number;
  waistCm: number | null;
  bodyFatPct: number | null;
  asianBmi: number;
  bmiCategoryVi: string;
  bmiCategoryEn: string;
  note: string | null;
  createdAt: string;
}

export interface BodyMeasurementSummary {
  totalEntries: number;
  latestWeightKg: number | null;
  weightDeltaKg: number | null;
  latestBmi: number | null;
  latestCategoryVi: string | null;
  latestCategoryEn: string | null;
  latestWaistCm: number | null;
  latestBodyFatPct: number | null;
}

export interface BodyMeasurementHistoryResponse {
  summary: BodyMeasurementSummary;
  items: BodyMeasurementItem[];
}

export interface CreateBodyMeasurementPayload {
  measuredDate: string;
  weightKg: number;
  heightCm: number;
  waistCm?: number | null;
  bodyFatPct?: number | null;
  note?: string;
}

export const bodyMeasurementApi = {
  async getHistory(): Promise<BodyMeasurementHistoryResponse | null> {
    try {
      const res = await apiRequest<BodyMeasurementHistoryResponse>(
        "/api/v1/member/body-measurements"
      );
      return res.data ?? null;
    } catch {
      return null;
    }
  },

  async create(payload: CreateBodyMeasurementPayload): Promise<BodyMeasurementItem | null> {
    const res = await apiRequest<BodyMeasurementItem>("/api/v1/member/body-measurements", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data ?? null;
  },

  async remove(id: number): Promise<boolean> {
    try {
      await apiRequest(`/api/v1/member/body-measurements/${id}`, {
        method: "DELETE",
      });
      return true;
    } catch {
      return false;
    }
  },
};
