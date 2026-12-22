import { describe, expect, it } from "vitest";
import {
  filterByRoleCode,
  filterDashboardVideos,
  getEligibleTransferTargets,
} from "./adminWorkflowHelpers";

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

  it("returns only ACTIVE trainers other than source trainer for bulk transfer", () => {
    const users = [
      { id: 1, role: "TRAINER", status: "ACTIVE" },
      { id: 2, role: "TRAINER", status: "ACTIVE" },
      { id: 3, role: "TRAINER", status: "LOCKED" },
      { id: 4, role: "MEMBER", status: "ACTIVE" },
    ];
    expect(getEligibleTransferTargets(users, 1)).toEqual([
      { id: 2, role: "TRAINER", status: "ACTIVE" },
    ]);
  });

  it("filters dashboard videos by ALL, DISAGREED, and IN_EVAL", () => {
    const videos = [
      { id: 1, aiPtDisagreed: true, inEvalSet: false },
      { id: 2, aiPtDisagreed: false, inEvalSet: true },
      { id: 3, aiPtDisagreed: true, inEvalSet: true },
    ];
    expect(filterDashboardVideos(videos, "ALL").map((v) => v.id)).toEqual([1, 2, 3]);
    expect(filterDashboardVideos(videos, "DISAGREED").map((v) => v.id)).toEqual([1, 3]);
    expect(filterDashboardVideos(videos, "IN_EVAL").map((v) => v.id)).toEqual([2, 3]);
  });
});
