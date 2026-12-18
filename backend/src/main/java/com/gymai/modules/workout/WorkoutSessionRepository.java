package com.gymai.modules.workout;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WorkoutSessionRepository extends JpaRepository<WorkoutSession, Long> {
    List<WorkoutSession> findByMemberIdOrderBySessionDateDescCreatedAtDesc(Long memberId);

    @Query("""
            SELECT w.memberId, MAX(w.sessionDate)
            FROM WorkoutSession w
            WHERE w.memberId IN :memberIds
            GROUP BY w.memberId
            """)
    List<Object[]> findLastSessionDateByMemberIds(@Param("memberIds") Collection<Long> memberIds);
}
