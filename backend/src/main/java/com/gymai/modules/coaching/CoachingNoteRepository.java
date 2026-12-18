package com.gymai.modules.coaching;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CoachingNoteRepository extends JpaRepository<CoachingNote, Long> {
    List<CoachingNote> findTop30ByMemberIdOrderByCreatedAtDescIdDesc(Long memberId);
    List<CoachingNote> findTop30ByTrainerIdOrderByCreatedAtDescIdDesc(Long trainerId);
    List<CoachingNote> findTop30ByTrainerIdAndMemberIdOrderByCreatedAtDescIdDesc(Long trainerId, Long memberId);
    List<CoachingNote> findByMemberIdIn(Collection<Long> memberIds);
    Optional<CoachingNote> findByIdAndMemberId(Long id, Long memberId);
    Optional<CoachingNote> findByIdAndTrainerId(Long id, Long trainerId);

    @Query("""
            SELECT c.memberId, COUNT(c)
            FROM CoachingNote c
            WHERE c.memberId IN :memberIds AND c.acknowledgedAt IS NULL
            GROUP BY c.memberId
            """)
    List<Object[]> countUnreadByMemberIds(@Param("memberIds") Collection<Long> memberIds);
}
