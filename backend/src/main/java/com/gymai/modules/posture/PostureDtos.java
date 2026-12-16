package com.gymai.modules.posture;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;

public final class PostureDtos {

    private PostureDtos() {
    }

    public record KeypointDto(
            int index,
            String name,
            double x,
            double y,
            Double z,
            Double visibility
    ) {
    }

    public record AnalyzePostureRequest(
            @NotNull PostureViewType viewType,
            @NotEmpty List<@Valid KeypointDto> keypoints
    ) {
    }

    public record PostureRatios(
            double shoulderToHipRatio,
            double armToTorsoRatio,
            double thighToShinRatio,
            double shoulderTiltDeg,
            double headForwardOffset,
            double shoulderProtraction
    ) {
    }

    public record PostureFinding(
            String code,
            String labelVi,
            String severity,
            double measuredValue,
            double threshold,
            String ruleExplanation
    ) {
    }

    public record PostureAnalysisResponse(
            Long id,
            PostureViewType viewType,
            PostureRatios ratios,
            List<PostureFinding> findings,
            String aiFeedback,
            Instant createdAt
    ) {
    }
}
