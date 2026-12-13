import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, AUTH_TOKEN_KEY } from "../../shared/api/httpClient";
import { authApi } from "./authApi";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe("authApi", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.stubGlobal("localStorage", createMemoryStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    globalThis.fetch = originalFetch;
  });

  it("sends POST /api/v1/auth/register with JSON body", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({
        success: true,
        code: "OK",
        message: null,
        data: {
          token: "jwt-token",
          user: {
            id: 1,
            email: "member@gymai.vn",
            fullName: "Nguyễn Văn An",
            role: "MEMBER",
            status: "ACTIVE",
          },
        },
        timestamp: "2026-12-14T00:00:00+07:00",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await authApi.register({
      fullName: "Nguyễn Văn An",
      email: "member@gymai.vn",
      password: "Password123",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/auth/register");
    expect(init.method).toBe("POST");
    expect(res.data?.token).toBe("jwt-token");
  });

  it("attaches Bearer token for GET /api/v1/users/me and PATCH /api/v1/users/me", async () => {
    localStorage.setItem(AUTH_TOKEN_KEY, "secret-jwt");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        code: "OK",
        message: null,
        data: {
          id: 1,
          email: "member@gymai.vn",
          fullName: "Nguyễn Văn An",
          role: "MEMBER",
          status: "ACTIVE",
          heightCm: 175,
        },
        timestamp: "2026-12-14T00:00:00+07:00",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await authApi.getMe();
    await authApi.updateMe({ heightCm: 175, weightKg: 70 });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [meUrl, meInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(meUrl).toBe("/api/v1/users/me");
    expect((meInit.headers as Headers).get("Authorization")).toBe("Bearer secret-jwt");

    const [patchUrl, patchInit] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(patchUrl).toBe("/api/v1/users/me");
    expect(patchInit.method).toBe("PATCH");
  });

  it("throws ApiError with HTTP status for 401, 403, and 409 responses", async () => {
    for (const [status, code] of [
      [401, "UNAUTHORIZED"],
      [403, "FORBIDDEN"],
      [409, "CONFLICT"],
    ] as const) {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: false,
          status,
          json: async () => ({
            success: false,
            code,
            message: "Lỗi kiểm thử",
            data: null,
            timestamp: "2026-12-14T00:00:00+07:00",
          }),
        })
      );

      await expect(
        authApi.login({ email: "a@b.c", password: "wrong" })
      ).rejects.toMatchObject({
        name: "ApiError",
        status,
        code,
      } satisfies Partial<ApiError>);
    }
  });
});
