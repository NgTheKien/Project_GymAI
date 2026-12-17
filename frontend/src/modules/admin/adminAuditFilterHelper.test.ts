import { describe, expect, it } from "vitest";
import { filterAuditEntries } from "./adminAuditFilterHelper";

describe("adminAuditFilterHelper", () => {
  it("filters audit entries by keyword", () => {
    const data = [
      { id: 1, action: "LOGIN_SUCCESS", entity: "users", actorName: "Khang" },
      { id: 2, action: "ASSIGN_TRAINER", entity: "member_profiles", actorName: "Admin" },
    ];
    expect(filterAuditEntries(data, "").length).toBe(2);
    expect(filterAuditEntries(data, "trainer").length).toBe(1);
    expect(filterAuditEntries(data, "khang").length).toBe(1);
  });
});
