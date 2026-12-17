package com.gymai.modules.readiness;

import com.gymai.modules.coaching.CoachingNote;
import com.gymai.modules.coaching.CoachingNoteRepository;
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

        LocalDate today = LocalDate.of(2026, 12, 17);
        DailyReadiness existing = new DailyReadiness(
                10L, today, BigDecimal.valueOf(5.0), 4, 4, 2, 40, "DELOAD", null
        );
        when(readinessRepo.findByMemberIdAndCheckDate(10L, today)).thenReturn(Optional.of(existing));
        when(readinessRepo.save(any())).thenAnswer(inv -> inv.getArgument(0));

        DailyReadinessService service = new DailyReadinessService(readinessRepo, noteRepo, userRepo);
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
    void trainerRadarPrioritizesHighRiskMembersAndBatchesQueries() {
        DailyReadinessRepository readinessRepo = Mockito.mock(DailyReadinessRepository.class);
        CoachingNoteRepository noteRepo = Mockito.mock(CoachingNoteRepository.class);
        UserRepository userRepo = Mockito.mock(UserRepository.class);

        DailyReadiness low = new DailyReadiness(
                21L, LocalDate.now(), BigDecimal.valueOf(4.5), 5, 4, 2, 34, "DELOAD", null
        );
        DailyReadiness good = new DailyReadiness(
                22L, LocalDate.now(), BigDecimal.valueOf(8.0), 1, 2, 5, 96, "READY", null
        );

        when(readinessRepo.findTop50ByOrderByCheckDateDescIdDesc()).thenReturn(List.of(good, low));
        when(noteRepo.findTop30ByTrainerIdOrderByCreatedAtDescIdDesc(3L)).thenReturn(List.of());
        when(noteRepo.findByMemberIdIn(any()))
                .thenReturn(List.of(new CoachingNote(3L, 22L, "Squat", "TECHNIQUE", "NORMAL", "Giữ gối")));

        DailyReadinessService service = new DailyReadinessService(readinessRepo, noteRepo, userRepo);
        DailyReadinessDtos.TrainerRadarResponse radar = service.getTrainerRadar(3L);

        assertEquals(2, radar.summary().totalTracked());
        assertEquals(1, radar.summary().highRisk());
        assertEquals(1, radar.summary().watchCount());
        assertEquals(21L, radar.members().get(0).memberId());
        assertEquals("HIGH", radar.members().get(0).riskLevel());
        assertEquals("WATCH", radar.members().get(1).riskLevel());

        verify(noteRepo, times(1)).findByMemberIdIn(any());
        verify(noteRepo, never()).findTop30ByMemberIdOrderByCreatedAtDescIdDesc(any());
        verify(userRepo, times(1)).findAllById(any());
        verify(userRepo, never()).findById(any());
    }
}
