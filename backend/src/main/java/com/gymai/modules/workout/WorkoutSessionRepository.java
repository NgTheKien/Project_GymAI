package com.gymai.modules.workout;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkoutSessionRepository extends JpaRepository<WorkoutSession, Long> {
    List<WorkoutSession> findByMemberIdOrderBySessionDateDescCreatedAtDesc(Long memberId);
}
