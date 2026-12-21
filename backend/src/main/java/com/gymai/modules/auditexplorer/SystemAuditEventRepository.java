package com.gymai.modules.auditexplorer;

import java.util.Collection;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SystemAuditEventRepository extends JpaRepository<SystemAuditEvent, Long> {

    @Query("""
            SELECT e FROM SystemAuditEvent e
            WHERE (:severity IS NULL OR e.severity = :severity)
              AND (:kw IS NULL
                   OR LOWER(e.actionCode) LIKE LOWER(CONCAT('%', :kw, '%'))
                   OR LOWER(e.entityName) LIKE LOWER(CONCAT('%', :kw, '%'))
                   OR LOWER(e.actorName) LIKE LOWER(CONCAT('%', :kw, '%'))
                   OR LOWER(COALESCE(e.detail, '')) LIKE LOWER(CONCAT('%', :kw, '%')))
            ORDER BY e.createdAt DESC, e.id DESC
            """)
    Page<SystemAuditEvent> search(
            @Param("kw") String kw,
            @Param("severity") String severity,
            Pageable pageable
    );

    long countBySeverity(String severity);

    List<SystemAuditEvent> findByEntityNameInOrderByCreatedAtDescIdDesc(
            Collection<String> entityNames,
            Pageable pageable
    );
}
