export interface PlanScheduleSession {
  id: number;
  startTime: string;
  status: "SCHEDULED" | "COMPLETED" | "MISSED" | "CANCELLED";
}

export interface PlanSwitchRecord {
  id: string;
  oldPlanName: string | null;
  newPlanName: string;
  switchedAt: string;
  cancelledFutureCount: number;
  note?: string;
}

export function planFutureSessionsToCancel(
  sessions: PlanScheduleSession[],
  nowMs: number = Date.now()
): number[] {
  return sessions
    .filter((s) => s.status === "SCHEDULED" && new Date(s.startTime).getTime() > nowMs)
    .map((s) => s.id);
}

export function createPlanSwitchHistoryEntry(params: {
  oldPlanName: string | null;
  newPlanName: string;
  cancelledFutureCount: number;
  note?: string;
}): PlanSwitchRecord {
  return {
    id: `switch-${Date.now()}`,
    oldPlanName: params.oldPlanName,
    newPlanName: params.newPlanName,
    switchedAt: new Date().toISOString(),
    cancelledFutureCount: params.cancelledFutureCount,
    note: params.note?.trim() || undefined,
  };
}
