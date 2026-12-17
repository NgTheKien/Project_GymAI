package com.gymai.modules.template;

import java.time.Instant;
import java.util.List;

public final class WorkoutTemplateDtos {
    private WorkoutTemplateDtos() {}

    public record ExerciseInput(
            String exerciseName,
            int targetSets,
            int targetReps,
            double targetWeightKg,
            Double targetRpe,
            int restSeconds
    ) {}

    public record CreateTemplateRequest(
            String name,
            String splitType,
            String description,
            List<ExerciseInput> exercises
    ) {}

    public record ExerciseItem(
            Long id,
            String exerciseName,
            int targetSets,
            int targetReps,
            double targetWeightKg,
            Double targetRpe,
            int restSeconds,
            int sortOrder
    ) {}

    public record TemplateItem(
            Long id,
            String name,
            String splitType,
            String description,
            Instant createdAt,
            List<ExerciseItem> exercises
    ) {}

    public record ProgressionCheckRequest(
            double currentWeightKg,
            int completedReps,
            int targetReps,
            Double actualRpe
    ) {}

    public record ProgressionSuggestion(
            String action,
            double suggestedWeightKg,
            String reasonVi,
            String reasonEn
    ) {}
}
