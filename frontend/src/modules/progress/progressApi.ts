import { apiRequest } from "../../shared/api/httpClient";
import type { WorkoutExerciseCode } from "../workout/workoutApi";

export interface OneRmDataPoint {
  date: string;
  exercise: WorkoutExerciseCode;
  estimated1Rm: number;
  topWeightKg: number;
  totalVolumeKg: number;
  avgRpe: number;
}

export interface ExerciseProgressSummary {
  exercise: WorkoutExerciseCode;
  current1Rm: number | null;
  start1Rm: number | null;
  deltaKg: number;
  deltaPct: number;
  bestWeightKg: number | null;
  sessionCount: number;
}

export interface OneRmProgressResponse {
  series: OneRmDataPoint[];
  summaryByExercise: Record<WorkoutExerciseCode, ExerciseProgressSummary>;
  big3Total1Rm: number;
}

export type ProgressAlertType = "MISSED_SESSION" | "FAST_LOAD_INCREASE" | "PLATEAU";

export interface ProgressAlertItem {
  id: number;
  type: ProgressAlertType;
  severity: "HIGH" | "MEDIUM" | "LOW";
  titleVi: string;
  message: string;
  actionHintVi: string;
  isRead: boolean;
  createdAt: string;
}

export const progressApi = {
  async getOneRmProgress(exercise?: WorkoutExerciseCode) {
    const query = exercise ? `?exercise=${exercise}` : "";
    return apiRequest<OneRmProgressResponse>(`/api/v1/progress/1rm${query}`);
  },

  async listAlerts() {
    return apiRequest<ProgressAlertItem[]>("/api/v1/alerts");
  },

  async markAlertRead(id: number) {
    return apiRequest<ProgressAlertItem>(`/api/v1/alerts/${id}/read`, {
      method: "PATCH",
    });
  },

  async markAllAlertsRead() {
    return apiRequest<ProgressAlertItem[]>("/api/v1/alerts/read-all", {
      method: "PATCH",
    });
  },
};
