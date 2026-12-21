package com.gymai.modules.user;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MemberProfileRepository extends JpaRepository<MemberProfile, Long> {
    List<MemberProfile> findByTrainerId(Long trainerId);

    long countByTrainerId(Long trainerId);

    @Query("SELECT m.trainerId, COUNT(m) FROM MemberProfile m WHERE m.trainerId IN :trainerIds GROUP BY m.trainerId")
    List<Object[]> countAssignedMembersByTrainerIds(@Param("trainerIds") Collection<Long> trainerIds);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE MemberProfile m SET m.trainerId = :targetTrainerId WHERE m.trainerId = :sourceTrainerId")
    int reassignAllMembers(@Param("sourceTrainerId") Long sourceTrainerId, @Param("targetTrainerId") Long targetTrainerId);
}
