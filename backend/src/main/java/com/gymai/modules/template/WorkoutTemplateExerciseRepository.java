package com.gymai.modules.template;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;

public interface WorkoutTemplateExerciseRepository extends JpaRepository<WorkoutTemplateExercise, Long> {
    List<WorkoutTemplateExercise> findByTemplateIdOrderBySortOrderAscIdAsc(Long templateId);
    List<WorkoutTemplateExercise> findByTemplateIdInOrderByTemplateIdAscSortOrderAscIdAsc(Collection<Long> templateIds);
    void deleteByTemplateId(Long templateId);
}
