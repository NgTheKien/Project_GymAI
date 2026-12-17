package com.gymai.modules.auditexplorer;

import java.time.Instant;
import java.util.List;

public final class SystemAuditExplorerDtos {
    private SystemAuditExplorerDtos() {}

    public record CreateAuditEventRequest(
            String actionCode,
            String entityName,
            String entityId,
            String severity,
            String detail
    ) {}

    public record AuditEventItem(
            Long id,
            Long actorId,
            String actorName,
            String actionCode,
            String entityName,
            String entityId,
            String severity,
            String detail,
            Instant createdAt
    ) {}

    public record AuditPageResponse(
            List<AuditEventItem> items,
            int page,
            int size,
            long totalElements,
            int totalPages,
            long infoCount,
            long warnCount,
            long criticalCount
    ) {}
}
