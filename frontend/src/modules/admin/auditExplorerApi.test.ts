import { afterEach, describe, expect, it, vi } from "vitest";
import { auditExplorerApi } from "./auditExplorerApi";

describe("auditExplorerApi", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("queries paginated audit events with keyword and severity", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          data: {
            items: [
              {
                id: 1,
                actorId: null,
                actorName: "Admin",
                actionCode: "ASSIGN_TRAINER",
                entityName: "member_profiles",
                entityId: "12",
                severity: "WARN",
                detail: "Changed trainer",
                createdAt: "2026-12-18T00:00:00Z",
              },
            ],
            page: 0,
            size: 8,
            totalElements: 1,
            totalPages: 1,
            infoCount: 2,
            warnCount: 1,
            criticalCount: 0,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    const res = await auditExplorerApi.search({ keyword: "trainer", severity: "WARN", page: 0, size: 8 });
    expect(spy).toHaveBeenCalledTimes(1);
    expect(res?.items[0]?.actionCode).toBe("ASSIGN_TRAINER");
    expect(res?.warnCount).toBe(1);
  });
});
