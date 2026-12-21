package com.gymai.modules.review;

import com.gymai.modules.user.MemberProfile;
import com.gymai.modules.user.MemberProfileRepository;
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
    void compareSessionsComputesImprovementDeltasAndBlocksUnassignedTrainer() {
        PoseSessionMetricRepository sessionRepo = Mockito.mock(PoseSessionMetricRepository.class);
        PoseBlindVoteRepository voteRepo = Mockito.mock(PoseBlindVoteRepository.class);
        UserRepository userRepo = Mockito.mock(UserRepository.class);
        MemberProfileRepository profileRepo = Mockito.mock(MemberProfileRepository.class);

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
        when(profileRepo.findByTrainerId(3L)).thenReturn(List.of(new MemberProfile(5L)));
        when(profileRepo.findByTrainerId(99L)).thenReturn(List.of());

        PoseReviewService service = new PoseReviewService(sessionRepo, voteRepo, userRepo, profileRepo);
        PoseReviewDtos.PoseCompareResponse res = service.compareSessionsForCaller(3L, false, 1L, 2L);

        assertEquals(16, res.scoreDelta());
        assertEquals(-30.0, res.faultRateDeltaPct());
        assertEquals(-11.5, res.minAngleDeltaDeg());
        assertTrue(res.summaryVi().contains("cải thiện"));

        assertThrows(IllegalArgumentException.class, () -> service.compareSessionsForCaller(3L, false, 1L, 1L));
        assertThrows(SecurityException.class, () -> service.compareSessionsForCaller(99L, false, 1L, 2L));
    }

    @Test
    void getConsensusOverviewComputesMajorityLabelAndBatchesClipMetadata() {
        PoseSessionMetricRepository sessionRepo = Mockito.mock(PoseSessionMetricRepository.class);
        PoseBlindVoteRepository voteRepo = Mockito.mock(PoseBlindVoteRepository.class);
        UserRepository userRepo = Mockito.mock(UserRepository.class);
        MemberProfileRepository profileRepo = Mockito.mock(MemberProfileRepository.class);

        PoseBlindVote v1 = new PoseBlindVote(10L, 1L, "KNEE_VALGUS", 90, null);
        PoseBlindVote v2 = new PoseBlindVote(10L, 2L, "KNEE_VALGUS", 85, null);
        PoseBlindVote v3 = new PoseBlindVote(10L, 3L, "GOOD_FORM", 75, null);
        when(voteRepo.findTop200ByOrderByCreatedAtDescIdDesc()).thenReturn(List.of(v1, v2, v3));

        PoseReviewService service = new PoseReviewService(sessionRepo, voteRepo, userRepo, profileRepo);
        PoseReviewDtos.ConsensusOverviewResponse overview = service.getConsensusOverview();

        assertEquals(3, overview.totalVotes());
        assertEquals(1, overview.evaluatedClips());
        assertEquals(66.7, overview.averageAgreementPct());
        assertEquals("KNEE_VALGUS", overview.clips().get(0).majorityLabel());

        verify(sessionRepo, times(1)).findAllById(any());
        verify(sessionRepo, never()).findById(any());
    }

    @Test
    void strictBlindModeHidesConsensusUntilTrainerSubmitsVote() {
        PoseSessionMetricRepository sessionRepo = Mockito.mock(PoseSessionMetricRepository.class);
        PoseBlindVoteRepository voteRepo = Mockito.mock(PoseBlindVoteRepository.class);
        UserRepository userRepo = Mockito.mock(UserRepository.class);
        MemberProfileRepository profileRepo = Mockito.mock(MemberProfileRepository.class);

        PoseBlindVote v1 = new PoseBlindVote(10L, 1L, "KNEE_VALGUS", 90, null);
        PoseBlindVote v2 = new PoseBlindVote(10L, 2L, "KNEE_VALGUS", 85, null);

        when(sessionRepo.existsById(10L)).thenReturn(true);
        when(voteRepo.findTop200ByOrderByCreatedAtDescIdDesc())
                .thenReturn(List.of(v1))
                .thenReturn(List.of(v1, v2));
        when(voteRepo.findByTrainerId(2L))
                .thenReturn(List.of())
                .thenReturn(List.of(v2));
        when(voteRepo.findByClipIdAndTrainerId(10L, 2L)).thenReturn(Optional.empty());
        when(voteRepo.save(any())).thenReturn(v2);

        PoseReviewService service = new PoseReviewService(sessionRepo, voteRepo, userRepo, profileRepo);

        PoseReviewDtos.ConsensusOverviewResponse masked = service.getConsensusOverview(2L, false);
        assertEquals(1, masked.clips().size());
        assertFalse(masked.clips().get(0).revealed());
        assertNull(masked.clips().get(0).majorityLabel());
        assertEquals(0.0, masked.clips().get(0).agreementPct());
        assertTrue(masked.clips().get(0).voteBreakdown().isEmpty());

        PoseReviewDtos.ConsensusOverviewResponse revealed = service.submitBlindVote(
                2L,
                new PoseReviewDtos.SubmitBlindVoteRequest(10L, "KNEE_VALGUS", 85, null)
        );
        assertTrue(revealed.clips().get(0).revealed());
        assertEquals("KNEE_VALGUS", revealed.clips().get(0).majorityLabel());
        assertEquals(100.0, revealed.clips().get(0).agreementPct());
        assertEquals("KNEE_VALGUS", revealed.clips().get(0).myLabel());
    }
}
