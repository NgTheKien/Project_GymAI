package com.gymai.modules.admin;

import com.gymai.modules.eval.EvalDtos.ErrorAccuracyMetric;
import com.gymai.modules.user.Role;
import com.gymai.modules.user.UserStatus;
import com.gymai.modules.video.ExerciseType;
import com.gymai.modules.video.ReviewStatus;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;

public final class AdminDtos {
    private AdminDtos() {}

    public record AdminUserSummary(
            Long id, String email, String fullName, Role role,
            UserStatus status, Long trainerId, String trainerName,
            long assignedMemberCount, long pendingVideoReviewCount, Instant createdAt
    ) {}

    public record UpdateUserStatusRequest(@NotNull UserStatus status) {}
    public record AssignTrainerRequest(@NotNull Long memberId, @NotNull Long trainerId) {}
    public record AssignmentResponse(Long memberId, Long trainerId, String trainerName) {}
    public record BulkTransferTrainerRequest(@NotNull Long targetTrainerId, Boolean lockSourceTrainer) {}
    public record BulkTransferTrainerResponse(
            Long sourceTrainerId, Long targetTrainerId, String targetTrainerName,
            int transferredMemberCount, UserStatus sourceTrainerStatus
    ) {}
    public record UpdateEvalSetRequest(@NotNull Boolean inEvalSet) {}

    public record AdminVideoEvalItem(
            Long id, Long memberId, String memberName, ExerciseType exercise,
            int repCount, ReviewStatus status, boolean inEvalSet,
            boolean aiPtDisagreed, String disagreementSource, Instant createdAt
    ) {}

    public record AdminDashboardResponse(
            long totalUsers, long activeMembers, long activeTrainers,
            long totalVideoAnalyses, long evalSetVideoCount, long totalWorkoutSessions,
            List<ErrorAccuracyMetric> accuracyMetrics,
            List<AdminVideoEvalItem> videos
    ) {}
}
