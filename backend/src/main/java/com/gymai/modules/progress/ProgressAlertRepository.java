package com.gymai.modules.progress;

import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProgressAlertRepository extends JpaRepository<ProgressAlert, Long> {
    List<ProgressAlert> findByMemberIdOrderByCreatedAtDescIdDesc(Long memberId);

    boolean existsByMemberIdAndTypeAndCreatedAtAfter(Long memberId, AlertType type, Instant since);
}
