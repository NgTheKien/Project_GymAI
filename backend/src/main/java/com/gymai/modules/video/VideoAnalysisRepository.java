package com.gymai.modules.video;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface VideoAnalysisRepository extends JpaRepository<VideoAnalysis, Long> {
    List<VideoAnalysis> findByMemberIdOrderByCreatedAtDesc(Long memberId);

    List<VideoAnalysis> findByMemberIdInOrderByCreatedAtDesc(Collection<Long> memberIds);

    List<VideoAnalysis> findByInEvalSetTrueOrderByCreatedAtDesc();

    long countByInEvalSetTrue();

    List<VideoAnalysis> findTop100ByOrderByCreatedAtDesc();

    @Query("""
            SELECT m.trainerId, COUNT(v)
            FROM VideoAnalysis v
            JOIN MemberProfile m ON v.memberId = m.userId
            WHERE m.trainerId IN :trainerIds AND v.status = :status
            GROUP BY m.trainerId
            """)
    List<Object[]> countVideosByTrainerIdsAndStatus(
            @Param("trainerIds") Collection<Long> trainerIds,
            @Param("status") ReviewStatus status
    );
}
