import { afterEach, describe, expect, it, vi } from "vitest";
import { directoryApi } from "./directoryApi";

describe("directoryApi", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("fetches trainer member dropdown options from /api/v1/pt/members/options", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: [
            { id: 10, fullName: "Nguyễn Minh Khang", email: "khang@gymai.vn", status: "ACTIVE" },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const options = await directoryApi.listMemberOptions("khang");
    expect(options).toHaveLength(1);
    expect(options[0]?.fullName).toBe("Nguyễn Minh Khang");
  });

  it("fetches live admin overview counts from /api/v1/admin/overview", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            totalUsers: 18,
            memberCount: 14,
            trainerCount: 3,
            adminCount: 1,
            activeUsers: 17,
            auditInfoCount: 12,
            auditWarnCount: 3,
            auditCriticalCount: 0,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const overview = await directoryApi.getAdminOverview();
    expect(overview?.totalUsers).toBe(18);
    expect(overview?.trainerCount).toBe(3);
  });
});
