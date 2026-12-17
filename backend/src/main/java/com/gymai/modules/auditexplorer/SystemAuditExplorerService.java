package com.gymai.modules.auditexplorer;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
public class SystemAuditExplorerService {

    private static final Set<String> VALID_SEVERITIES = Set.of("INFO", "WARN", "CRITICAL");

    private final SystemAuditEventRepository repository;

    public SystemAuditExplorerService(SystemAuditEventRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public SystemAuditExplorerDtos.AuditPageResponse search(
            String keyword,
            String severity,
            int page,
            int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(50, size));
        String cleanKw = keyword == null || keyword.isBlank() ? null : keyword.trim();
        String cleanSev = null;
        if (severity != null && !severity.isBlank() && !"ALL".equalsIgnoreCase(severity.trim())) {
            String upper = severity.trim().toUpperCase();
            if (VALID_SEVERITIES.contains(upper)) {
                cleanSev = upper;
            }
        }

        Page<SystemAuditEvent> result = repository.search(cleanKw, cleanSev, PageRequest.of(safePage, safeSize));
        List<SystemAuditExplorerDtos.AuditEventItem> items = result.getContent()
                .stream()
                .map(this::toItem)
                .toList();

        return new SystemAuditExplorerDtos.AuditPageResponse(
                items,
                result.getNumber(),
                result.getSize(),
                result.getTotalElements(),
                result.getTotalPages(),
                repository.countBySeverity("INFO"),
                repository.countBySeverity("WARN"),
                repository.countBySeverity("CRITICAL")
        );
    }

    @Transactional
    public SystemAuditExplorerDtos.AuditEventItem record(
            Long actorId,
            String actorName,
            SystemAuditExplorerDtos.CreateAuditEventRequest req
    ) {
        if (req == null || req.actionCode() == null || req.actionCode().isBlank()) {
            throw new IllegalArgumentException("actionCode is required");
        }
        String action = req.actionCode().trim().toUpperCase();
        String entity = req.entityName() == null || req.entityName().isBlank()
                ? "system"
                : req.entityName().trim();
        String severity = req.severity() == null || req.severity().isBlank()
                ? "INFO"
                : req.severity().trim().toUpperCase();
        if (!VALID_SEVERITIES.contains(severity)) {
            throw new IllegalArgumentException("Invalid severity: " + severity);
        }
        String entityId = req.entityId() == null || req.entityId().isBlank() ? null : req.entityId().trim();
        String detail = req.detail() == null || req.detail().isBlank()
                ? null
                : req.detail().trim().substring(0, Math.min(255, req.detail().trim().length()));
        String safeActor = actorName == null || actorName.isBlank() ? "Admin" : actorName.trim();

        SystemAuditEvent saved = repository.save(new SystemAuditEvent(
                actorId, safeActor, action, entity, entityId, severity, detail
        ));
        return toItem(saved);
    }

    private SystemAuditExplorerDtos.AuditEventItem toItem(SystemAuditEvent e) {
        return new SystemAuditExplorerDtos.AuditEventItem(
                e.getId(),
                e.getActorId(),
                e.getActorName(),
                e.getActionCode(),
                e.getEntityName(),
                e.getEntityId(),
                e.getSeverity(),
                e.getDetail(),
                e.getCreatedAt()
        );
    }
}
