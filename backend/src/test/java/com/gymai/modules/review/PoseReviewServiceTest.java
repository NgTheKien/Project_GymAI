package com.gymai.modules.review;

import com.gymai.modules.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class PoseReviewServiceTest {

    @Test
    void compareSessionsComputesImprovementDeltasAccurately() {
        PoseSessionMetricRepository sessionRepo = Mockito.mock(PoseSessionMetricRepository.class);
        PoseBlindVoteRepository voteRepo = Mockito.mock(PoseBlindVoteRepository.class);
        UserRepository userRepo = Mockito.mock(UserRepository.class);

        PoseSessionMetric oldSession = new PoseSessionMetric(
                5L, "Barbell Squat", LocalDate.of(2026, 12, 1),
                BigDecimal.valueOf(96.0), BigDecimal.valueOf(172.0), 10, 4, "SHALLOW_DEPTH", 72
        );
        PoseSessionMetric newSession = new PoseSessionMetric(
                5L, "Barbell Squat", LocalDate.of(2026, 12, 15),
                BigDecimal.valueOf(84.5), BigDecimal.valueOf(175.0), 10, 1, "KNEE_VALGUS", 88
        );

        when(sessionRepo.findById(1L)).thenReturn(Optional.of(oldSession));
        when(sessionRepo.findById(2L)).thenReturn(Optional.of(newSession));

        PoseReviewService service = new PoseReviewService(sessionRepo, voteRepo, userRepo);
        PoseReviewDtos.PoseCompareResponse res = service.compareSessions(1L, 2L);

        assertEquals(16, res.scoreDelta());
        assertEquals(-30.0, res.faultRateDeltaPct());
        assertEquals(-11.5, res.minAngleDeltaDeg());
        assertTrue(res.summaryVi().contains("cải thiện"));
    }

    @Test
    void getConsensusOverviewComputesMajorityLabelAndBatchesClipMetadata() {
        PoseSessionMetricRepository sessionRepo = Mockito.mock(PoseSessionMetricRepository.class);
        PoseBlindVoteRepository voteRepo = Mockito.mock(PoseBlindVoteRepository.class);
        UserRepository userRepo = Mockito.mock(UserRepository.class);

        PoseBlindVote v1 = new PoseBlindVote(10L, 1L, "KNEE_VALGUS", 90, null);
        PoseBlindVote v2 = new PoseBlindVote(10L, 2L, "KNEE_VALGUS", 85, null);
        PoseBlindVote v3 = new PoseBlindVote(10L, 3L, "GOOD_FORM", 75, null);
        when(voteRepo.findTop200ByOrderByCreatedAtDescIdDesc()).thenReturn(List.of(v1, v2, v3));

        PoseReviewService service = new PoseReviewService(sessionRepo, voteRepo, userRepo);
        PoseReviewDtos.ConsensusOverviewResponse overview = service.getConsensusOverview();

        assertEquals(3, overview.totalVotes());
        assertEquals(1, overview.evaluatedClips());
        assertEquals(66.7, overview.averageAgreementPct());
        assertEquals("KNEE_VALGUS", overview.clips().get(0).majorityLabel());

        verify(sessionRepo, times(1)).findAllById(any());
        verify(sessionRepo, never()).findById(any());
    }
}
