import { apiRequest } from "../../shared/api/httpClient";

export type AuditSeverity = "INFO" | "WARN" | "CRITICAL";

export interface AuditEventItem {
  id: number;
  actorId: number | null;
  actorName: string;
  actionCode: string;
  entityName: string;
  entityId: string | null;
  severity: AuditSeverity;
  detail: string | null;
  createdAt: string;
}

export interface AuditPageResponse {
  items: AuditEventItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  infoCount: number;
  warnCount: number;
  criticalCount: number;
}

export const auditExplorerApi = {
  async search(params: {
    keyword?: string;
    severity?: string;
    page?: number;
    size?: number;
  }): Promise<AuditPageResponse | null> {
    try {
      const qs = new URLSearchParams();
      if (params.keyword?.trim()) qs.set("keyword", params.keyword.trim());
      if (params.severity && params.severity !== "ALL") qs.set("severity", params.severity);
      qs.set("page", String(params.page ?? 0));
      qs.set("size", String(params.size ?? 8));
      const res = await apiRequest<AuditPageResponse>(`/api/v1/admin/audit-explorer?${qs.toString()}`);
      return res.data ?? null;
    } catch {
      return null;
    }
  },

  async record(payload: {
    actionCode: string;
    entityName: string;
    entityId?: string;
    severity: AuditSeverity;
    detail?: string;
  }): Promise<AuditEventItem | null> {
    const res = await apiRequest<AuditEventItem>("/api/v1/admin/audit-explorer", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data ?? null;
  },
};
