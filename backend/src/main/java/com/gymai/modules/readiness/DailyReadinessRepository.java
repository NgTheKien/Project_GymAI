package com.gymai.modules.readiness;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface DailyReadinessRepository extends JpaRepository<DailyReadiness, Long> {
    Optional<DailyReadiness> findByMemberIdAndCheckDate(Long memberId, LocalDate checkDate);
    List<DailyReadiness> findTop14ByMemberIdOrderByCheckDateDescIdDesc(Long memberId);
    List<DailyReadiness> findByMemberIdInOrderByCheckDateDescIdDesc(Collection<Long> memberIds);
}
