package com.gymai.modules.video;

import com.gymai.modules.posture.PostureDtos.KeypointDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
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

    /**
     * exerciseCode (mã bài trong kho kiến thức) được ưu tiên. Nếu không gửi exerciseCode thì dùng exercise
     * (3 bài cũ) để giữ tương thích với client cũ.
     */
    public record AnalyzeVideoRequest(
            ExerciseType exercise,
            @Size(max = 60) String exerciseCode,
            @Min(1) @Max(120) int fps,
            @Min(1) int frameCount,
            @NotEmpty List<@Valid FrameKeypointsDto> frames
    ) {
        public AnalyzeVideoRequest(ExerciseType exercise, int fps, int frameCount, List<FrameKeypointsDto> frames) {
            this(exercise, null, fps, frameCount, frames);
        }
    }

    /** Một lỗi cụ thể của một lần lặp: số đo thực tế, ngưỡng, cách sửa lấy từ kho kiến thức. */
    public record RepFaultDto(
            String errorType,
            String nameVi,
            Double measuredValue,
            Double thresholdValue,
            String unit,
            String fixVi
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
            String summaryVi,
            List<RepFaultDto> faults
    ) {
        public RepResultDto(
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
            this(repIndex, depthOk, kneeValgus, backRounding, asymmetry, durationMs, isSlow, aiFlagged,
                    peakFrameIndex, summaryVi, List.of());
        }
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
            Instant createdAt,
            String exerciseCode,
            String exerciseNameVi
    ) {
        public VideoAnalysisResponse(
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
            this(id, memberId, exercise, fps, frameCount, repCount, status, aiFeedback, finalFeedback, inEvalSet,
                    reps, frames, createdAt, null, null);
        }
    }
}
