import { apiRequest } from "../../shared/api/httpClient";

export type WorkoutExerciseCode = "SQUAT" | "BENCH_PRESS" | "DEADLIFT";

export type WorkoutSessionStatus =
  | "PARSE_FAILED"
  | "PENDING_REVIEW"
  | "APPROVED"
  | "REVISED"
  | "REJECTED"
  | "AUTO_APPROVED";

export interface WorkoutSetItem {
  id?: number | null;
  exercise: WorkoutExerciseCode;
  setNo: number;
  weightKg: number;
  reps: number;
  rpe: number;
  estimated1Rm?: number;
}

export interface ParseWorkoutResponse {
  status: "PARSED" | "PARSE_FAILED";
  parseAttempts: number;
  maskedText: string;
  parsedJson: string | null;
  sets: WorkoutSetItem[];
}

export interface SaveWorkoutPayload {
  sessionDate: string;
  rawText?: string;
  parsedJson?: string | null;
  parseAttempts?: number;
  sets: Array<{
    exercise: WorkoutExerciseCode;
    setNo: number;
    weightKg: number;
    reps: number;
    rpe: number;
  }>;
}

export interface WorkoutSessionRecord {
  id: number;
  memberId: number;
  sessionDate: string;
  rawText: string;
  parsedJson: string | null;
  parseAttempts: number;
  status: WorkoutSessionStatus;
  sets: WorkoutSetItem[];
  maxEstimated1RmByExercise: Record<string, number>;
  createdAt: string;
}

export const EXERCISE_LABELS: Record<WorkoutExerciseCode, string> = {
  SQUAT: "Squat",
  BENCH_PRESS: "Bench Press",
  DEADLIFT: "Deadlift",
};

export function computeEpley1Rm(weightKg: number, reps: number): number {
  const raw = reps <= 1 ? weightKg : weightKg * (1 + reps / 30);
  return Math.round(raw * 10) / 10;
}

export const workoutApi = {
  async parse(rawText: string, sessionDate?: string) {
    return apiRequest<ParseWorkoutResponse>("/api/v1/workouts/parse", {
      method: "POST",
      body: JSON.stringify({ rawText, sessionDate }),
    });
  },

  async create(payload: SaveWorkoutPayload) {
    return apiRequest<WorkoutSessionRecord>("/api/v1/workouts", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async listMine() {
    return apiRequest<WorkoutSessionRecord[]>("/api/v1/workouts");
  },

  async update(id: number, payload: SaveWorkoutPayload) {
    return apiRequest<WorkoutSessionRecord>(`/api/v1/workouts/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  async remove(id: number) {
    return apiRequest<null>(`/api/v1/workouts/${id}`, {
      method: "DELETE",
    });
  },
};
