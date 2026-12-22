package com.gymai.modules.auditexplorer;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "system_audit_events")
public class SystemAuditEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "actor_id")
    private Long actorId;

    @Column(name = "actor_name", nullable = false, length = 120)
    private String actorName;

    @Column(name = "action_code", nullable = false, length = 64)
    private String actionCode;

    @Column(name = "entity_name", nullable = false, length = 64)
    private String entityName;

    @Column(name = "entity_id", length = 64)
    private String entityId;

    @Column(name = "severity", nullable = false, length = 16)
    private String severity;

    @Column(name = "detail", length = 255)
    private String detail;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected SystemAuditEvent() {}

    public SystemAuditEvent(
            Long actorId,
            String actorName,
            String actionCode,
            String entityName,
            String entityId,
            String severity,
            String detail
    ) {
        this.actorId = actorId;
        this.actorName = actorName;
        this.actionCode = actionCode;
        this.entityName = entityName;
        this.entityId = entityId;
        this.severity = severity;
        this.detail = detail;
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getActorId() { return actorId; }
    public String getActorName() { return actorName; }
    public String getActionCode() { return actionCode; }
    public String getEntityName() { return entityName; }
    public String getEntityId() { return entityId; }
    public String getSeverity() { return severity; }
    public String getDetail() { return detail; }
    public Instant getCreatedAt() { return createdAt; }
}
