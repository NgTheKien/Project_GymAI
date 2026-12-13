package com.gymai.modules.video;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RepResultRepository extends JpaRepository<RepResult, Long> {
    List<RepResult> findByVideoAnalysisIdOrderByRepIndexAsc(Long videoAnalysisId);

    List<RepResult> findByVideoAnalysisIdInOrderByVideoAnalysisIdAscRepIndexAsc(Collection<Long> videoAnalysisIds);
}
