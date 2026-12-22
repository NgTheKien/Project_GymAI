package com.gymai.modules.member;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class MemberPreferenceDtos {
    private MemberPreferenceDtos() {}

    public record UpdatePreferredSlotsRequest(Map<String, List<String>> weeklySlots) {}

    public record CreatePlanSwitchRequest(
            String oldPlanName,
            String newPlanName,
            int cancelledFutureCount,
            String note
    ) {}

    public record PlanSwitchItem(
            String id,
            String oldPlanName,
            String newPlanName,
            int cancelledFutureCount,
            String note,
            Instant switchedAt
    ) {}
}
