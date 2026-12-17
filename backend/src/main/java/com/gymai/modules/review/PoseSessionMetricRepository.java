package com.gymai.modules.review;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PoseSessionMetricRepository extends JpaRepository<PoseSessionMetric, Long> {
    List<PoseSessionMetric> findTop30ByOrderBySessionDateDescIdDesc();
    List<PoseSessionMetric> findTop30ByMemberIdOrderBySessionDateDescIdDesc(Long memberId);
}
