package com.gymai.modules.user;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    List<User> findByRole(Role role);

    List<User> findByStatus(UserStatus status);

    List<User> findByRoleAndStatus(Role role, UserStatus status);

    long countByStatus(UserStatus status);

    long countByRoleAndStatus(Role role, UserStatus status);

    @Query("""
            SELECT u FROM User u
            WHERE u.role = :role
              AND u.id IN :ids
              AND (:query IS NULL OR :query = ''
                   OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :query, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :query, '%'))
                   OR (:numericId IS NOT NULL AND u.id = :numericId))
            ORDER BY LOWER(u.fullName) ASC, u.id ASC
            """)
    Page<User> searchByRoleAndIdIn(
            @Param("role") Role role,
            @Param("ids") Collection<Long> ids,
            @Param("query") String query,
            @Param("numericId") Long numericId,
            Pageable pageable
    );

    @Query("SELECT u.role, COUNT(u) FROM User u GROUP BY u.role")
    List<Object[]> countUsersByRole();

    @Query("""
            SELECT u FROM User u
            WHERE u.role = :role
              AND (:query IS NULL OR :query = ''
                   OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :query, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :query, '%'))
                   OR (:numericId IS NOT NULL AND u.id = :numericId))
            ORDER BY LOWER(u.fullName) ASC, u.id ASC
            """)
    Page<User> searchByRole(
            @Param("role") Role role,
            @Param("query") String query,
            @Param("numericId") Long numericId,
            Pageable pageable
    );
}
