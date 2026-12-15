package com.gymai.modules.workout;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkoutSetRepository extends JpaRepository<WorkoutSet, Long> {
    List<WorkoutSet> findBySessionIdOrderBySetNoAscIdAsc(Long sessionId);

    List<WorkoutSet> findBySessionIdInOrderBySessionIdAscSetNoAscIdAsc(Collection<Long> sessionIds);

    void deleteBySessionId(Long sessionId);
}
