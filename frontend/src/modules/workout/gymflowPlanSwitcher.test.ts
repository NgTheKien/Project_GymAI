import { describe, expect, it } from "vitest";
import {
  createPlanSwitchHistoryEntry,
  planFutureSessionsToCancel,
} from "./gymflowPlanSwitcher";

describe("gymflowPlanSwitcher", () => {
  it("selects only future SCHEDULED sessions for cancellation", () => {
    const now = Date.parse("2026-12-17T08:00:00Z");
    const ids = planFutureSessionsToCancel(
      [
        { id: 1, startTime: "2026-12-15T08:00:00Z", status: "COMPLETED" },
        { id: 2, startTime: "2026-12-16T08:00:00Z", status: "SCHEDULED" },
        { id: 3, startTime: "2026-12-18T08:00:00Z", status: "SCHEDULED" },
        { id: 4, startTime: "2026-12-19T08:00:00Z", status: "CANCELLED" },
      ],
      now
    );
    expect(ids).toEqual([3]);
  });

  it("creates structured plan switch history record", () => {
    const entry = createPlanSwitchHistoryEntry({
      oldPlanName: "Full Body 3x",
      newPlanName: "Upper / Lower 4x",
      cancelledFutureCount: 2,
      note: "  Đổi sang lịch 4 buổi/tuần  ",
    });
    expect(entry.oldPlanName).toBe("Full Body 3x");
    expect(entry.newPlanName).toBe("Upper / Lower 4x");
    expect(entry.cancelledFutureCount).toBe(2);
    expect(entry.note).toBe("Đổi sang lịch 4 buổi/tuần");
    expect(entry.id.startsWith("switch-")).toBe(true);
  });
});
