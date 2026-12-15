package com.gymai.modules.eval;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VideoLabelRepository extends JpaRepository<VideoLabel, Long> {
    List<VideoLabel> findByVideoAnalysisIdIn(Collection<Long> videoAnalysisIds);
    List<VideoLabel> findByTrainerIdAndVideoAnalysisIdIn(Long trainerId, Collection<Long> videoAnalysisIds);
    Optional<VideoLabel> findByVideoAnalysisIdAndTrainerIdAndRepIndexAndErrorType(
            Long videoAnalysisId, Long trainerId, int repIndex, VideoErrorType errorType
    );
}
