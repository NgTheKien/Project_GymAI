package com.gymai.modules.member;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MemberPreferredSlotRepository extends JpaRepository<MemberPreferredSlot, Long> {
    List<MemberPreferredSlot> findByMemberIdOrderByDayOfWeekAscSlotTimeAsc(Long memberId);
    void deleteByMemberId(Long memberId);
}
