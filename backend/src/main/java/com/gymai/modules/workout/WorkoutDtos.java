package com.gymai.modules.workout;

import com.gymai.modules.video.ExerciseType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class WorkoutDtos {

    private WorkoutDtos() {
    }

    public record ParseWorkoutRequest(
            @NotBlank @Size(max = 2000) String rawText,
            LocalDate sessionDate
    ) {
    }

    public record WorkoutSetDto(
            Long id,
            ExerciseType exercise,
            int setNo,
            BigDecimal weightKg,
            int reps,
            int rpe,
            double estimated1Rm
    ) {
    }

    public record ParseWorkoutResponse(
            String status,
            int parseAttempts,
            String maskedText,
            String parsedJson,
            List<WorkoutSetDto> sets
    ) {
    }

    public record WorkoutSetInput(
            @NotNull ExerciseType exercise,
            @Min(1) @Max(50) int setNo,
            @NotNull @DecimalMin("0.5") @DecimalMax("500.0") BigDecimal weightKg,
            @Min(1) @Max(100) int reps,
            @Min(1) @Max(10) int rpe
    ) {
    }

    public record SaveWorkoutRequest(
            LocalDate sessionDate,
            @Size(max = 2000) String rawText,
            String parsedJson,
            Integer parseAttempts,
            @NotEmpty List<@Valid WorkoutSetInput> sets
    ) {
    }

    public record WorkoutSessionResponse(
            Long id,
            Long memberId,
            LocalDate sessionDate,
            String rawText,
            String parsedJson,
            int parseAttempts,
            WorkoutSessionStatus status,
            List<WorkoutSetDto> sets,
            Map<String, Double> maxEstimated1RmByExercise,
            Instant createdAt
    ) {
    }
}
