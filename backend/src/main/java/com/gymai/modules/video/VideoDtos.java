package com.gymai.modules.video;

import com.gymai.modules.posture.PostureDtos.KeypointDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;

public final class VideoDtos {

    private VideoDtos() {
    }

    public record FrameKeypointsDto(
            int frameIndex,
            @NotEmpty List<@Valid KeypointDto> keypoints
    ) {
    }

    public record AnalyzeVideoRequest(
            @NotNull ExerciseType exercise,
            @Min(1) @Max(120) int fps,
            @Min(1) int frameCount,
            @NotEmpty List<@Valid FrameKeypointsDto> frames
    ) {
    }

    public record RepResultDto(
            int repIndex,
            boolean depthOk,
            boolean kneeValgus,
            boolean backRounding,
            boolean asymmetry,
            int durationMs,
            boolean isSlow,
            boolean aiFlagged,
            int peakFrameIndex,
            String summaryVi
    ) {
    }

    public record VideoAnalysisResponse(
            Long id,
            Long memberId,
            ExerciseType exercise,
            int fps,
            int frameCount,
            int repCount,
            ReviewStatus status,
            String aiFeedback,
            String finalFeedback,
            boolean inEvalSet,
            List<RepResultDto> reps,
            List<FrameKeypointsDto> frames,
            Instant createdAt
    ) {
    }
}
