import { apiRequest } from "../../shared/api/httpClient";
import type { DayKey } from "./preferredHours";
import type { PlanSwitchRecord } from "../workout/gymflowPlanSwitcher";

export type WeeklySlotsMap = Record<DayKey, string[]>;

export const memberPreferenceApi = {
  async getPreferredSlots(): Promise<WeeklySlotsMap | null> {
    try {
      const res = await apiRequest<WeeklySlotsMap>("/api/v1/member/preferred-slots");
      return res.data ?? null;
    } catch {
      return null;
    }
  },

  async savePreferredSlots(weeklySlots: WeeklySlotsMap): Promise<WeeklySlotsMap | null> {
    try {
      const res = await apiRequest<WeeklySlotsMap>("/api/v1/member/preferred-slots", {
        method: "PUT",
        body: JSON.stringify({ weeklySlots }),
      });
      return res.data ?? null;
    } catch {
      return null;
    }
  },

  async listPlanSwitches(): Promise<PlanSwitchRecord[] | null> {
    try {
      const res = await apiRequest<PlanSwitchRecord[]>("/api/v1/member/plan-switches");
      return Array.isArray(res.data) ? res.data : null;
    } catch {
      return null;
    }
  },

  async createPlanSwitch(payload: {
    oldPlanName: string | null;
    newPlanName: string;
    cancelledFutureCount: number;
    note?: string;
  }): Promise<PlanSwitchRecord | null> {
    try {
      const res = await apiRequest<PlanSwitchRecord>("/api/v1/member/plan-switches", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      return res.data ?? null;
    } catch {
      return null;
    }
  },
};
