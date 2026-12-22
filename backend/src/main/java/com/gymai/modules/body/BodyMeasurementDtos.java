package com.gymai.modules.body;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class BodyMeasurementDtos {
    private BodyMeasurementDtos() {}

    public record CreateMeasurementRequest(
            LocalDate measuredDate,
            Double weightKg,
            Double heightCm,
            Double waistCm,
            Double bodyFatPct,
            String note
    ) {}

    public record MeasurementItem(
            Long id,
            LocalDate measuredDate,
            double weightKg,
            double heightCm,
            Double waistCm,
            Double bodyFatPct,
            double asianBmi,
            String bmiCategoryVi,
            String bmiCategoryEn,
            String note,
            Instant createdAt
    ) {}

    public record MeasurementSummary(
            int totalEntries,
            Double latestWeightKg,
            Double weightDeltaKg,
            Double latestBmi,
            String latestCategoryVi,
            String latestCategoryEn,
            Double latestWaistCm,
            Double latestBodyFatPct
    ) {}

    public record MeasurementHistoryResponse(
            MeasurementSummary summary,
            List<MeasurementItem> items
    ) {}
}
