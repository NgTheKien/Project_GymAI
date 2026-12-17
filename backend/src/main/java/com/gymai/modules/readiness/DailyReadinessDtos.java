package com.gymai.modules.readiness;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class DailyReadinessDtos {
    private DailyReadinessDtos() {}

    public record UpsertReadinessRequest(
            LocalDate checkDate,
            Double sleepHours,
            Integer sorenessLevel,
            Integer stressLevel,
            Integer energyLevel,
            String note
    ) {}

    public record ReadinessItem(
            Long id,
            LocalDate checkDate,
            double sleepHours,
            int sorenessLevel,
            int stressLevel,
            int energyLevel,
            int readinessScore,
            String statusCode,
            String adviceVi,
            String adviceEn,
            String note,
            Instant createdAt
    ) {}

    public record ReadinessSummary(
            int totalCheckIns,
            Integer latestScore,
            Double avg7DayScore,
            String latestStatusCode,
            String latestAdviceVi,
            String latestAdviceEn
    ) {}

    public record ReadinessHistoryResponse(
            ReadinessSummary summary,
            List<ReadinessItem> items
    ) {}

    public record MemberRadarItem(
            Long memberId,
            String memberName,
            Integer latestReadinessScore,
            LocalDate lastCheckDate,
            int unacknowledgedNotes,
            String riskLevel,
            String reasonVi,
            String reasonEn
    ) {}

    public record TrainerRadarSummary(
            int totalTracked,
            int highRisk,
            int watchCount,
            int stableCount
    ) {}

    public record TrainerRadarResponse(
            TrainerRadarSummary summary,
            List<MemberRadarItem> members
    ) {}
}
