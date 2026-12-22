package com.gymai.modules.readiness;

import com.gymai.modules.coaching.CoachingNoteRepository;
import com.gymai.modules.user.MemberProfile;
import com.gymai.modules.user.MemberProfileRepository;
import com.gymai.modules.user.UserRepository;
import com.gymai.modules.workout.WorkoutSessionRepository;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class DailyReadinessServiceTest {

    @Test
    void computesReadinessScoresAndStatusesAccurately() {
        int ready = DailyReadinessService.computeScore(8.0, 1, 1, 5);
        assertEquals(100, ready);
        assertEquals("READY", DailyReadinessService.classifyStatus(ready));

        int moderate = DailyReadinessService.computeScore(6.5, 3, 3, 3);
        assertTrue(moderate >= 55 && moderate < 75);
        assertEquals("MODERATE", DailyReadinessService.classifyStatus(moderate));

        int deload = DailyReadinessService.computeScore(4.5, 5, 4, 2);
        assertTrue(deload < 55);
        assertEquals("DELOAD", DailyReadinessService.classifyStatus(deload));
    }

    @Test
    void upsertUpdatesExistingSameDayEntryAndRejectsInvalidRange() {
        DailyReadinessRepository readinessRepo = Mockito.mock(DailyReadinessRepository.class);
        CoachingNoteRepository noteRepo = Mockito.mock(CoachingNoteRepository.class);
        UserRepository userRepo = Mockito.mock(UserRepository.class);
        MemberProfileRepository profileRepo = Mockito.mock(MemberProfileRepository.class);
        WorkoutSessionRepository sessionRepo = Mockito.mock(WorkoutSessionRepository.class);

        LocalDate today = LocalDate.of(2026, 12, 17);
        DailyReadiness existing = new DailyReadiness(
                10L, today, BigDecimal.valueOf(5.0), 4, 4, 2, 40, "DELOAD", null
        );
        when(readinessRepo.findByMemberIdAndCheckDate(10L, today)).thenReturn(Optional.of(existing));
        when(readinessRepo.save(any())).thenAnswer(inv -> inv.getArgument(0));

        DailyReadinessService service = new DailyReadinessService(
                readinessRepo, noteRepo, userRepo, profileRepo, sessionRepo
        );
        DailyReadinessDtos.ReadinessItem updated = service.upsert(
                10L,
                new DailyReadinessDtos.UpsertReadinessRequest(today, 8.0, 2, 2, 4, "Ngủ bù tốt")
        );

        assertEquals("READY", updated.statusCode());
        assertEquals(87, updated.readinessScore());
        assertEquals("Ngủ bù tốt", updated.note());

        assertThrows(IllegalArgumentException.class, () -> service.upsert(
                10L,
                new DailyReadinessDtos.UpsertReadinessRequest(today, 8.0, 6, 2, 4, null)
        ));
    }

    @Test
    void trainerRadarFiltersAssignedMembersUsesGroupByAndDetectsMissedWorkouts() {
        DailyReadinessRepository readinessRepo = Mockito.mock(DailyReadinessRepository.class);
        CoachingNoteRepository noteRepo = Mockito.mock(CoachingNoteRepository.class);
        UserRepository userRepo = Mockito.mock(UserRepository.class);
        MemberProfileRepository profileRepo = Mockito.mock(MemberProfileRepository.class);
        WorkoutSessionRepository sessionRepo = Mockito.mock(WorkoutSessionRepository.class);

        when(profileRepo.findByTrainerId(3L)).thenReturn(List.of(new MemberProfile(21L), new MemberProfile(22L)));

        DailyReadiness low = new DailyReadiness(
                21L, LocalDate.now(), BigDecimal.valueOf(4.5), 5, 4, 2, 34, "DELOAD", null
        );
        DailyReadiness good = new DailyReadiness(
                22L, LocalDate.now(), BigDecimal.valueOf(8.0), 1, 2, 5, 96, "READY", null
        );

        when(readinessRepo.findByMemberIdInOrderByCheckDateDescIdDesc(any())).thenReturn(List.of(good, low));
        when(noteRepo.countUnreadByMemberIds(any())).thenReturn(List.<Object[]>of(new Object[]{22L, 1L}));
        when(sessionRepo.findLastSessionDateByMemberIds(any()))
                .thenReturn(List.<Object[]>of(new Object[]{22L, LocalDate.now().minusDays(9)}));

        DailyReadinessService service = new DailyReadinessService(
                readinessRepo, noteRepo, userRepo, profileRepo, sessionRepo
        );
        DailyReadinessDtos.TrainerRadarResponse radar = service.getTrainerRadar(3L);

        assertEquals(2, radar.summary().totalTracked());
        assertEquals(1, radar.summary().highRisk());
        assertEquals(1, radar.summary().watchCount());
        assertEquals(21L, radar.members().get(0).memberId());
        assertEquals("HIGH", radar.members().get(0).riskLevel());
        assertEquals("WATCH", radar.members().get(1).riskLevel());
        assertTrue(radar.members().get(1).reasonEn().contains("9 days"));

        verify(noteRepo, times(1)).countUnreadByMemberIds(any());
        verify(noteRepo, never()).findByMemberIdIn(any());
        verify(sessionRepo, times(1)).findLastSessionDateByMemberIds(any());
        verify(userRepo, times(1)).findAllById(any());
    }

    @Test
    void getHistoryForTrainerEnforcesAssignmentAndReturnsMemberHistory() {
        DailyReadinessRepository readinessRepo = Mockito.mock(DailyReadinessRepository.class);
        CoachingNoteRepository noteRepo = Mockito.mock(CoachingNoteRepository.class);
        UserRepository userRepo = Mockito.mock(UserRepository.class);
        MemberProfileRepository profileRepo = Mockito.mock(MemberProfileRepository.class);
        WorkoutSessionRepository sessionRepo = Mockito.mock(WorkoutSessionRepository.class);

        when(profileRepo.findByTrainerId(3L)).thenReturn(List.of(new MemberProfile(21L)));
        when(profileRepo.findByTrainerId(99L)).thenReturn(List.of());
        when(readinessRepo.findTop14ByMemberIdOrderByCheckDateDescIdDesc(21L)).thenReturn(List.of(
                new DailyReadiness(21L, LocalDate.now(), BigDecimal.valueOf(7.5), 2, 2, 4, 84, "READY", null)
        ));

        DailyReadinessService service = new DailyReadinessService(
                readinessRepo, noteRepo, userRepo, profileRepo, sessionRepo
        );

        DailyReadinessDtos.ReadinessHistoryResponse res = service.getHistoryForTrainer(3L, false, 21L);
        assertEquals(1, res.items().size());
        assertEquals(84, res.summary().latestScore());

        assertThrows(SecurityException.class, () -> service.getHistoryForTrainer(99L, false, 21L));
    }
}
