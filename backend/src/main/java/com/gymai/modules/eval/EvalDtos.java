package com.gymai.modules.eval;

import com.gymai.modules.video.ExerciseType;
import com.gymai.modules.video.VideoDtos.FrameKeypointsDto;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;

public final class EvalDtos {
    private EvalDtos() {}

    public record MyLabelEntry(int repIndex, VideoErrorType errorType, boolean isError) {}

    public record BlindEvalTaskDto(
            Long videoAnalysisId,
            ExerciseType exercise,
            int fps,
            int frameCount,
            int repCount,
            List<FrameKeypointsDto> frames,
            List<MyLabelEntry> myLabels,
            Instant createdAt,
            Double interRaterAgreementPct,
            Integer raterCount,
            boolean agreementRevealed
    ) {}

    public record LabelDecisionInput(
            @Min(1) int repIndex,
            @NotNull VideoErrorType errorType,
            @NotNull Boolean isError
    ) {}

    public record SubmitVideoLabelsRequest(
            @NotNull Long videoAnalysisId,
            @NotEmpty List<@Valid LabelDecisionInput> labels
    ) {}

    public record ErrorAccuracyMetric(
            VideoErrorType errorType,
            String labelVi,
            int evaluatedSamples,
            int truePositives,
            int falsePositives,
            int falseNegatives,
            double precisionPct,
            double recallPct,
            double f1Pct
    ) {}
}
