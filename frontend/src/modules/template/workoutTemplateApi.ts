import { apiRequest } from "../../shared/api/httpClient";

export type SplitType = "FULL_BODY" | "UPPER_LOWER" | "PUSH_PULL_LEGS" | "CUSTOM";

export interface TemplateExerciseItem {
  id: number;
  exerciseName: string;
  targetSets: number;
  targetReps: number;
  targetWeightKg: number;
  targetRpe: number | null;
  restSeconds: number;
  sortOrder: number;
}

export interface WorkoutTemplateItem {
  id: number;
  name: string;
  splitType: SplitType;
  description: string | null;
  createdAt: string;
  exercises: TemplateExerciseItem[];
}

export interface ProgressionSuggestion {
  action: "INCREASE" | "MAINTAIN" | "DELOAD";
  suggestedWeightKg: number;
  reasonVi: string;
  reasonEn: string;
}

export const workoutTemplateApi = {
  async list(): Promise<WorkoutTemplateItem[]> {
    try {
      const res = await apiRequest<WorkoutTemplateItem[]>("/api/v1/member/workout-templates");
      return Array.isArray(res.data) ? res.data : [];
    } catch {
      return [];
    }
  },

  async create(payload: {
    name: string;
    splitType: SplitType;
    description?: string;
    exercises: Array<{
      exerciseName: string;
      targetSets: number;
      targetReps: number;
      targetWeightKg: number;
      targetRpe?: number | null;
      restSeconds: number;
    }>;
  }): Promise<WorkoutTemplateItem | null> {
    const res = await apiRequest<WorkoutTemplateItem>("/api/v1/member/workout-templates", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data ?? null;
  },

  async update(
    id: number,
    payload: {
      name: string;
      splitType: SplitType;
      description?: string;
      exercises: Array<{
        exerciseName: string;
        targetSets: number;
        targetReps: number;
        targetWeightKg: number;
        targetRpe?: number | null;
        restSeconds: number;
      }>;
    }
  ): Promise<WorkoutTemplateItem | null> {
    const res = await apiRequest<WorkoutTemplateItem>(`/api/v1/member/workout-templates/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    return res.data ?? null;
  },

  async remove(id: number): Promise<boolean> {
    try {
      await apiRequest(`/api/v1/member/workout-templates/${id}`, { method: "DELETE" });
      return true;
    } catch {
      return false;
    }
  },

  async checkProgression(payload: {
    currentWeightKg: number;
    completedReps: number;
    targetReps: number;
    actualRpe?: number | null;
  }): Promise<ProgressionSuggestion | null> {
    try {
      const res = await apiRequest<ProgressionSuggestion>(
        "/api/v1/member/workout-templates/progression-check",
        {
          method: "POST",
          body: JSON.stringify(payload),
        }
      );
      return res.data ?? null;
    } catch {
      return null;
    }
  },
};
