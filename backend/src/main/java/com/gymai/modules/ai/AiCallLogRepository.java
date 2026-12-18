package com.gymai.modules.ai;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;

public interface AiCallLogRepository extends JpaRepository<AiCallLog, Long> {

    List<AiCallLog> findTop15ByOrderByCreatedAtDescIdDesc();

    long countByFallbackUsedTrue();

    long countByStatusNot(String status);

    @Query("SELECT COALESCE(AVG(l.latencyMs), 0) FROM AiCallLog l")
    Double averageLatencyMs();

    @Query("""
            SELECT l.feature, COUNT(l), COALESCE(AVG(l.latencyMs), 0),
                   SUM(CASE WHEN l.fallbackUsed = true THEN 1 ELSE 0 END)
            FROM AiCallLog l
            GROUP BY l.feature
            ORDER BY COUNT(l) DESC
            """)
    List<Object[]> summarizeByFeature();
}
