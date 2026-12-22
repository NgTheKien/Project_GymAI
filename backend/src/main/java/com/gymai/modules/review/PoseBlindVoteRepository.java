package com.gymai.modules.review;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PoseBlindVoteRepository extends JpaRepository<PoseBlindVote, Long> {
    Optional<PoseBlindVote> findByClipIdAndTrainerId(Long clipId, Long trainerId);
    List<PoseBlindVote> findByTrainerId(Long trainerId);
    List<PoseBlindVote> findTop200ByOrderByCreatedAtDescIdDesc();
}
