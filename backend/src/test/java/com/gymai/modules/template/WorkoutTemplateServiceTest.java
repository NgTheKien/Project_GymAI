package com.gymai.modules.template;

import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class WorkoutTemplateServiceTest {

    @Test
    void evaluateProgressionSuggestsIncreaseMaintainAndDeload() {
        WorkoutTemplateRepository tplRepo = Mockito.mock(WorkoutTemplateRepository.class);
        WorkoutTemplateExerciseRepository exRepo = Mockito.mock(WorkoutTemplateExerciseRepository.class);
        WorkoutTemplateService service = new WorkoutTemplateService(tplRepo, exRepo);

        WorkoutTemplateDtos.ProgressionSuggestion up = service.evaluateProgression(
                new WorkoutTemplateDtos.ProgressionCheckRequest(60.0, 8, 8, 7.0)
        );
        assertEquals("INCREASE", up.action());
        assertEquals(62.5, up.suggestedWeightKg());

        WorkoutTemplateDtos.ProgressionSuggestion hold = service.evaluateProgression(
                new WorkoutTemplateDtos.ProgressionCheckRequest(60.0, 8, 8, 8.5)
        );
        assertEquals("MAINTAIN", hold.action());
        assertEquals(60.0, hold.suggestedWeightKg());

        WorkoutTemplateDtos.ProgressionSuggestion down = service.evaluateProgression(
                new WorkoutTemplateDtos.ProgressionCheckRequest(60.0, 6, 8, 9.5)
        );
        assertEquals("DELOAD", down.action());
        assertEquals(57.5, down.suggestedWeightKg());
    }

    @Test
    void deleteOwnedPreventsCrossMemberDeletion() {
        WorkoutTemplateRepository tplRepo = Mockito.mock(WorkoutTemplateRepository.class);
        WorkoutTemplateExerciseRepository exRepo = Mockito.mock(WorkoutTemplateExerciseRepository.class);
        when(tplRepo.findByIdAndMemberId(88L, 5L)).thenReturn(Optional.empty());

        WorkoutTemplateService service = new WorkoutTemplateService(tplRepo, exRepo);
        assertFalse(service.deleteOwned(5L, 88L));
        verify(tplRepo, never()).delete(any());
    }

    @Test
    void updateOwnedReplacesExercisesAndEnforcesOwnership() {
        WorkoutTemplateRepository tplRepo = Mockito.mock(WorkoutTemplateRepository.class);
        WorkoutTemplateExerciseRepository exRepo = Mockito.mock(WorkoutTemplateExerciseRepository.class);

        WorkoutTemplate existing = new WorkoutTemplate(5L, "Old Name", "FULL_BODY", null);
        when(tplRepo.findByIdAndMemberId(12L, 5L)).thenReturn(Optional.of(existing));
        when(tplRepo.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(exRepo.saveAll(any())).thenAnswer(inv -> inv.getArgument(0));

        WorkoutTemplateService service = new WorkoutTemplateService(tplRepo, exRepo);
        Optional<WorkoutTemplateDtos.TemplateItem> updated = service.updateOwned(
                5L,
                12L,
                new WorkoutTemplateDtos.CreateTemplateRequest(
                        "Push A",
                        "PUSH_PULL_LEGS",
                        "Chest + Shoulders",
                        java.util.List.of(new WorkoutTemplateDtos.ExerciseInput("Bench Press", 4, 8, 65.0, 8.0, 90))
                )
        );

        assertTrue(updated.isPresent());
        assertEquals("Push A", updated.get().name());
        assertEquals("PUSH_PULL_LEGS", updated.get().splitType());
        assertEquals(1, updated.get().exercises().size());
        verify(exRepo, times(1)).deleteByTemplateId(existing.getId());
    }
}
