package com.gymai.modules.review;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Collection;
import java.util.List;

public interface PoseSessionMetricRepository extends JpaRepository<PoseSessionMetric, Long> {
    List<PoseSessionMetric> findTop30ByOrderBySessionDateDescIdDesc();
    List<PoseSessionMetric> findTop30ByMemberIdOrderBySessionDateDescIdDesc(Long memberId);
    List<PoseSessionMetric> findTop30ByMemberIdInOrderBySessionDateDescIdDesc(Collection<Long> memberIds);
    List<PoseSessionMetric> findTop2ByMemberIdAndExerciseNameIgnoreCaseOrderBySessionDateDescIdDesc(Long memberId, String exerciseName);
    List<PoseSessionMetric> findTop2ByMemberIdOrderBySessionDateDescIdDesc(Long memberId);
}
