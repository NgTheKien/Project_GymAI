export interface ApiResponse<T> {
  success: boolean;
  code: string;
  message: string | null;
  data: T | null;
  timestamp: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export const AUTH_TOKEN_KEY = "gymai_token";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token =
    typeof localStorage !== "undefined" ? localStorage.getItem(AUTH_TOKEN_KEY) : null;
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await res.json()) as ApiResponse<T>;
  } catch {
    payload = null;
  }

  if (!res.ok) {
    if (
      res.status === 401 &&
      !path.startsWith("/api/v1/auth/") &&
      typeof window !== "undefined"
    ) {
      try {
        window.localStorage?.removeItem(AUTH_TOKEN_KEY);
      } catch {
        // ignore storage errors
      }
      if (window.location?.pathname && window.location.pathname !== "/login") {
        window.location.assign("/login?expired=1");
      }
    }
    const code = payload?.code ?? `HTTP_${res.status}`;
    const message = payload?.message ?? code;
    throw new ApiError(res.status, code, message);
  }

  if (!payload) {
    throw new ApiError(res.status, "INVALID_RESPONSE", "Phản hồi máy chủ không hợp lệ.");
  }

  return payload;
}
