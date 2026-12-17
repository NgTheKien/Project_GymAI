package com.gymai.modules.coaching;

import org.springframework.data.jpa.repository.JpaRepository;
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
}
