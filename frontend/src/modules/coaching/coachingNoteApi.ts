import { apiRequest } from "../../shared/api/httpClient";

export type CoachingCategory = "TECHNIQUE" | "LOAD_ADJUSTMENT" | "RECOVERY" | "POSTURE";
export type CoachingPriority = "NORMAL" | "HIGH";

export interface CoachingNoteItem {
  id: number;
  trainerId: number;
  trainerName: string;
  memberId: number;
  memberName: string;
  exerciseName: string;
  category: CoachingCategory;
  priority: CoachingPriority;
  content: string;
  acknowledgedAt: string | null;
  createdAt: string;
}

export interface CoachingNoteSummary {
  total: number;
  unacknowledged: number;
  highPriority: number;
}

export interface CoachingNoteListResponse {
  summary: CoachingNoteSummary;
  items: CoachingNoteItem[];
}

export interface CreateCoachingNotePayload {
  memberId: number;
  exerciseName: string;
  category: CoachingCategory;
  priority: CoachingPriority;
  content: string;
}

export const coachingNoteApi = {
  async listMine(): Promise<CoachingNoteListResponse | null> {
    try {
      const res = await apiRequest<CoachingNoteListResponse>("/api/v1/coaching-notes/me");
      return res.data ?? null;
    } catch {
      return null;
    }
  },

  async listByTrainer(memberId?: number): Promise<CoachingNoteListResponse | null> {
    try {
      const qs = memberId ? `?memberId=${memberId}` : "";
      const res = await apiRequest<CoachingNoteListResponse>(`/api/v1/coaching-notes/trainer${qs}`);
      return res.data ?? null;
    } catch {
      return null;
    }
  },

  async create(payload: CreateCoachingNotePayload): Promise<CoachingNoteItem | null> {
    const res = await apiRequest<CoachingNoteItem>("/api/v1/coaching-notes", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data ?? null;
  },

  async acknowledge(noteId: number): Promise<CoachingNoteItem | null> {
    try {
      const res = await apiRequest<CoachingNoteItem>(
        `/api/v1/coaching-notes/${noteId}/acknowledge`,
        { method: "PATCH" }
      );
      return res.data ?? null;
    } catch {
      return null;
    }
  },

  async remove(noteId: number): Promise<boolean> {
    try {
      await apiRequest(`/api/v1/coaching-notes/${noteId}`, { method: "DELETE" });
      return true;
    } catch {
      return false;
    }
  },
};
