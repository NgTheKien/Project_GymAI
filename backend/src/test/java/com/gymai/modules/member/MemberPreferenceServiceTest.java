package com.gymai.modules.member;

import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class MemberPreferenceServiceTest {

    @Test
    void replaceWeeklySlotsEnforcesMaxThreeValidSortedSlots() {
        MemberPreferredSlotRepository slotRepo = Mockito.mock(MemberPreferredSlotRepository.class);
        WorkoutPlanHistoryRepository histRepo = Mockito.mock(WorkoutPlanHistoryRepository.class);
        MemberPreferenceService service = new MemberPreferenceService(slotRepo, histRepo);

        Map<String, List<String>> saved = service.replaceWeeklySlots(
                10L,
                Map.of("MON", List.of("18:00", "06:30", "22:30", "12:00", "19:30", "invalid"))
        );

        assertEquals(List.of("06:30", "12:00", "18:00"), saved.get("MON"));
        assertTrue(saved.get("TUE").isEmpty());
        verify(slotRepo).deleteByMemberId(10L);
        verify(slotRepo).saveAll(any());
    }

    @Test
    void recordPlanSwitchTrimsFieldsAndClampsNegativeCancelledCount() {
        MemberPreferredSlotRepository slotRepo = Mockito.mock(MemberPreferredSlotRepository.class);
        WorkoutPlanHistoryRepository histRepo = Mockito.mock(WorkoutPlanHistoryRepository.class);
        when(histRepo.save(any())).thenAnswer(inv -> inv.getArgument(0));

        MemberPreferenceService service = new MemberPreferenceService(slotRepo, histRepo);
        MemberPreferenceDtos.PlanSwitchItem item = service.recordPlanSwitch(
                10L,
                new MemberPreferenceDtos.CreatePlanSwitchRequest("  Full Body  ", "  Upper Lower  ", -2, "  Đổi lịch  ")
        );

        assertEquals("Full Body", item.oldPlanName());
        assertEquals("Upper Lower", item.newPlanName());
        assertEquals(0, item.cancelledFutureCount());
        assertEquals("Đổi lịch", item.note());
    }
}
