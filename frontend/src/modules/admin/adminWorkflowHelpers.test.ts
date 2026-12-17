import { describe, expect, it } from "vitest";
import { filterByRoleCode } from "./adminWorkflowHelpers";

describe("adminWorkflowHelpers", () => {
  it("filters rows by role code cleanly", () => {
    const rows = [
      { id: 1, role: "MEMBER" },
      { id: 2, role: "TRAINER" },
      { id: 3, role: "ADMIN" },
    ];
    expect(filterByRoleCode(rows, "ALL").length).toBe(3);
    expect(filterByRoleCode(rows, "MEMBER")).toEqual([{ id: 1, role: "MEMBER" }]);
    expect(filterByRoleCode(rows, "TRAINER")).toEqual([{ id: 2, role: "TRAINER" }]);
    expect(filterByRoleCode(rows, "ADMIN")).toEqual([{ id: 3, role: "ADMIN" }]);
  });
});
