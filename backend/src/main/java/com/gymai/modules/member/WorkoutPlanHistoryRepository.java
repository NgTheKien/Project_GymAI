package com.gymai.modules.member;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface WorkoutPlanHistoryRepository extends JpaRepository<WorkoutPlanHistory, Long> {
    List<WorkoutPlanHistory> findTop20ByMemberIdOrderByAppliedAtDesc(Long memberId);
}
