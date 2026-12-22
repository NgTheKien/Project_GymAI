import { apiRequest, type ApiResponse } from "../../shared/api/httpClient";

export type UserRole = "MEMBER" | "TRAINER" | "ADMIN";
export type AccountStatus = "ACTIVE" | "LOCKED";
export type Gender = "MALE" | "FEMALE" | "OTHER";

export interface AssignedTrainer {
  id: number;
  fullName: string;
  email?: string;
  specialty?: string | null;
  bio?: string | null;
}

export interface MemberProfileDetails {
  heightCm: number | null;
  weightKg: number | null;
  bodyFatPct: number | null;
  gender: Gender | null;
  birthYear: number | null;
  trainerId: number | null;
  trainerName?: string | null;
  trainerEmail?: string | null;
  trainerSpecialty?: string | null;
  trainerBio?: string | null;
  phone?: string | null;
  goal?: string | null;
  address?: string | null;
}

export interface UserProfile {
  id: number;
  email: string;
  fullName: string;
  role: UserRole;
  status: AccountStatus;
  heightCm?: number | null;
  weightKg?: number | null;
  bodyFatPct?: number | null;
  gender?: Gender | null;
  birthYear?: number | null;
  trainerId?: number | null;
  trainer?: AssignedTrainer | null;
  memberProfile?: MemberProfileDetails | null;
  profile?: MemberProfileDetails | null;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  token?: string;
  tokenType?: string;
  expiresIn?: number;
  user: UserProfile;
}

export interface UpdateProfileRequest {
  fullName?: string;
  heightCm?: number | null;
  weightKg?: number | null;
  bodyFatPct?: number | null;
  gender?: Gender | null;
  birthYear?: number | null;
  phone?: string | null;
  goal?: string | null;
  address?: string | null;
}

export const authApi = {
  register(payload: RegisterRequest): Promise<ApiResponse<AuthResponse>> {
    return apiRequest<AuthResponse>("/api/v1/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  login(payload: LoginRequest): Promise<ApiResponse<AuthResponse>> {
    return apiRequest<AuthResponse>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getMe(): Promise<ApiResponse<UserProfile>> {
    return apiRequest<UserProfile>("/api/v1/users/me", {
      method: "GET",
    });
  },

  updateMe(payload: UpdateProfileRequest): Promise<ApiResponse<UserProfile>> {
    return apiRequest<UserProfile>("/api/v1/users/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
};
