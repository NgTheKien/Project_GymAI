package com.gymai.modules.template;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface WorkoutTemplateRepository extends JpaRepository<WorkoutTemplate, Long> {
    List<WorkoutTemplate> findTop20ByMemberIdOrderByCreatedAtDescIdDesc(Long memberId);
    Optional<WorkoutTemplate> findByIdAndMemberId(Long id, Long memberId);
}
