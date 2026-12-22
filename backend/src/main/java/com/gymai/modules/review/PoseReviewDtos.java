package com.gymai.modules.review;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class PoseReviewDtos {
    private PoseReviewDtos() {}

    public record CreatePoseSessionRequest(
            Long memberId,
            String exerciseName,
            LocalDate sessionDate,
            Double minAngleDeg,
            Double maxAngleDeg,
            Integer repCount,
            Integer faultyReps,
            String faultCodes,
            Integer overallScore
    ) {}

    public record PoseSessionItem(
            Long id,
            Long memberId,
            String memberName,
            String exerciseName,
            LocalDate sessionDate,
            double minAngleDeg,
            double maxAngleDeg,
            int repCount,
            int faultyReps,
            double faultRatePct,
            String faultCodes,
            int overallScore,
            Instant createdAt
    ) {}

    public record PoseCompareResponse(
            PoseSessionItem first,
            PoseSessionItem second,
            int scoreDelta,
            double faultRateDeltaPct,
            double minAngleDeltaDeg,
            double maxAngleDeltaDeg,
            String summaryVi,
            String summaryEn
    ) {}

    public record SubmitBlindVoteRequest(
            Long clipId,
            String labelCode,
            Integer confidencePct,
            String comment
    ) {}

    public record ClipConsensusItem(
            Long clipId,
            String exerciseName,
            LocalDate sessionDate,
            int totalVotes,
            String majorityLabel,
            double agreementPct,
            Map<String, Long> voteBreakdown,
            boolean revealed,
            String myLabel
    ) {}

    public record ConsensusOverviewResponse(
            int totalVotes,
            int evaluatedClips,
            double averageAgreementPct,
            List<ClipConsensusItem> clips
    ) {}
}
