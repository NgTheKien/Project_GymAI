package com.gymai.modules.pt;

import com.gymai.modules.user.Gender;
import com.gymai.modules.video.ExerciseType;
import com.gymai.modules.video.ReviewStatus;
import com.gymai.modules.video.VideoDtos.FrameKeypointsDto;
import com.gymai.modules.video.VideoDtos.RepResultDto;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class PtDtos {
    private PtDtos() {}

    public record AssignedMemberSummary(
            Long memberId,
            String fullName,
            String email,
            Integer heightCm,
            BigDecimal weightKg,
            Gender gender,
            Integer birthYear,
            int totalVideoAnalyses,
            int pendingReviewCount
    ) {}

    public record PtVideoReviewItem(
            Long id,
            Long memberId,
            String memberName,
            String memberEmail,
            ExerciseType exercise,
            int fps,
            int frameCount,
            int repCount,
            ReviewStatus status,
            String aiFeedback,
            String finalFeedback,
            List<RepResultDto> reps,
            List<FrameKeypointsDto> frames,
            Instant reviewedAt,
            Instant createdAt,
            String exerciseCode,
            String exerciseNameVi
    ) {
        public PtVideoReviewItem(
                Long id,
                Long memberId,
                String memberName,
                String memberEmail,
                ExerciseType exercise,
                int fps,
                int frameCount,
                int repCount,
                ReviewStatus status,
                String aiFeedback,
                String finalFeedback,
                List<RepResultDto> reps,
                List<FrameKeypointsDto> frames,
                Instant reviewedAt,
                Instant createdAt
        ) {
            this(id, memberId, memberName, memberEmail, exercise, fps, frameCount, repCount, status, aiFeedback,
                    finalFeedback, reps, frames, reviewedAt, createdAt, null, null);
        }
    }

    public record SubmitPtReviewRequest(
            @NotNull ReviewStatus status,
            @Size(max = 2000) String finalFeedback
    ) {}
}
