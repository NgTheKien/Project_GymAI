package com.gymai.modules.video;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VideoAnalysisRepository extends JpaRepository<VideoAnalysis, Long> {
    List<VideoAnalysis> findByMemberIdOrderByCreatedAtDesc(Long memberId);

    List<VideoAnalysis> findByMemberIdInOrderByCreatedAtDesc(Collection<Long> memberIds);

    List<VideoAnalysis> findByInEvalSetTrueOrderByCreatedAtDesc();

    long countByInEvalSetTrue();

    List<VideoAnalysis> findTop100ByOrderByCreatedAtDesc();
}
