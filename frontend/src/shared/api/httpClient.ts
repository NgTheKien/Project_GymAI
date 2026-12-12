export interface ApiResponse<T> {
  success: boolean;
  code: string;
  message: string | null;
  data: T | null;
  timestamp: string;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = localStorage.getItem("gymai_token");
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const payload = (await res.json()) as ApiResponse<T>;
  if (!res.ok) {
    throw new Error(payload.message ?? payload.code ?? `HTTP ${res.status}`);
  }
  return payload;
}
