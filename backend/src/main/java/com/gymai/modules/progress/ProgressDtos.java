package com.gymai.modules.progress;

import com.gymai.modules.video.ExerciseType;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class ProgressDtos {

    private ProgressDtos() {
    }

    public record OneRmDataPoint(
            LocalDate date,
            ExerciseType exercise,
            double estimated1Rm,
            double topWeightKg,
            double totalVolumeKg,
            double avgRpe
    ) {
    }

    public record ExerciseProgressSummary(
            ExerciseType exercise,
            Double current1Rm,
            Double start1Rm,
            double deltaKg,
            double deltaPct,
            Double bestWeightKg,
            int sessionCount
    ) {
    }

    public record OneRmProgressResponse(
            List<OneRmDataPoint> series,
            Map<String, ExerciseProgressSummary> summaryByExercise,
            double big3Total1Rm
    ) {
    }

    public record ProgressAlertDto(
            Long id,
            AlertType type,
            String severity,
            String titleVi,
            String message,
            String actionHintVi,
            boolean isRead,
            Instant createdAt
    ) {
    }
}
