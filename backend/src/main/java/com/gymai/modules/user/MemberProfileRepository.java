package com.gymai.modules.user;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MemberProfileRepository extends JpaRepository<MemberProfile, Long> {
    List<MemberProfile> findByTrainerId(Long trainerId);
}
