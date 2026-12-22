package com.gymai.modules.posture;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PostureAnalysisRepository extends JpaRepository<PostureAnalysis, Long> {
    List<PostureAnalysis> findTop20ByMemberIdOrderByCreatedAtDesc(Long memberId);
}
