import { apiRequest } from "./httpClient";

export interface MemberOption {
  id: number;
  fullName: string;
  email: string;
  status: string;
}

export interface AdminOverviewData {
  totalUsers: number;
  memberCount: number;
  trainerCount: number;
  adminCount: number;
  activeUsers: number;
  auditInfoCount: number;
  auditWarnCount: number;
  auditCriticalCount: number;
}

export const directoryApi = {
  async listMemberOptions(q?: string): Promise<MemberOption[]> {
    try {
      const qs = q && q.trim() ? `?q=${encodeURIComponent(q.trim())}` : "";
      const res = await apiRequest<MemberOption[]>(`/api/v1/pt/members/options${qs}`);
      return Array.isArray(res.data) ? res.data : [];
    } catch {
      return [];
    }
  },

  async getAdminOverview(): Promise<AdminOverviewData | null> {
    try {
      const res = await apiRequest<AdminOverviewData>("/api/v1/admin/overview");
      return res.data ?? null;
    } catch {
      return null;
    }
  },
};
