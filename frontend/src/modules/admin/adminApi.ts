import { apiRequest, type ApiResponse } from "../../shared/api/httpClient";
import type { AccountStatus, UserRole } from "../auth/authApi";

export interface AdminUserItem {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  status: AccountStatus;
  trainerId?: number | null;
  trainerName?: string | null;
  assignedMemberCount?: number;
  pendingVideoReviewCount?: number;
  createdAt?: string;
}

export interface BulkTransferTrainerResponse {
  sourceTrainerId: number;
  targetTrainerId: number;
  targetTrainerName: string;
  transferredMemberCount: number;
  sourceTrainerStatus: AccountStatus;
}

export interface ListUsersParams {
  query?: string;
  role?: UserRole | "";
  status?: AccountStatus | "";
}

export interface AssignTrainerRequest {
  memberId: number;
  trainerId: number | null;
}

export const adminApi = {
  listUsers(params: ListUsersParams = {}): Promise<ApiResponse<AdminUserItem[]>> {
    const search = new URLSearchParams();
    if (params.query?.trim()) search.set("query", params.query.trim());
    if (params.role) search.set("role", params.role);
    if (params.status) search.set("status", params.status);
    const qs = search.toString();
    return apiRequest<AdminUserItem[]>(`/api/v1/admin/users${qs ? `?${qs}` : ""}`, {
      method: "GET",
    });
  },

  updateUserStatus(
    userId: number,
    status: AccountStatus
  ): Promise<ApiResponse<AdminUserItem>> {
    return apiRequest<AdminUserItem>(`/api/v1/admin/users/${userId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  },

  assignTrainer(payload: AssignTrainerRequest): Promise<ApiResponse<AdminUserItem>> {
    return apiRequest<AdminUserItem>("/api/v1/admin/assignments", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  transferTrainerMembers(
    sourceTrainerId: number,
    payload: { targetTrainerId: number; lockSourceTrainer: boolean }
  ): Promise<ApiResponse<BulkTransferTrainerResponse>> {
    return apiRequest<BulkTransferTrainerResponse>(
      `/api/v1/admin/trainers/${sourceTrainerId}/transfer-members`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  },
};
