CREATE TABLE IF NOT EXISTS pose_session_metrics (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    member_id     BIGINT       NOT NULL,
    exercise_name VARCHAR(120) NOT NULL,
    session_date  DATE         NOT NULL,
    min_angle_deg DECIMAL(5,1) NOT NULL,
    max_angle_deg DECIMAL(5,1) NOT NULL,
    rep_count     INT          NOT NULL,
    faulty_reps   INT          NOT NULL DEFAULT 0,
    fault_codes   VARCHAR(255) NULL,
    overall_score INT          NOT NULL,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_psm_member FOREIGN KEY (member_id) REFERENCES users (id) ON DELETE CASCADE,
    INDEX ix_psm_member_date (member_id, session_date DESC, id DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pose_blind_votes (
    id             BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    clip_id        BIGINT       NOT NULL,
    trainer_id     BIGINT       NOT NULL,
    label_code     VARCHAR(40)  NOT NULL,
    confidence_pct INT          NOT NULL DEFAULT 80,
    comment        VARCHAR(255) NULL,
    created_at     DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_pbv_clip    FOREIGN KEY (clip_id)    REFERENCES pose_session_metrics (id) ON DELETE CASCADE,
    CONSTRAINT fk_pbv_trainer FOREIGN KEY (trainer_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uq_pbv_clip_trainer UNIQUE (clip_id, trainer_id),
    INDEX ix_pbv_clip (clip_id, created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS system_audit_events (
    id          BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    actor_id    BIGINT       NULL,
    actor_name  VARCHAR(120) NOT NULL,
    action_code VARCHAR(64)  NOT NULL,
    entity_name VARCHAR(64)  NOT NULL,
    entity_id   VARCHAR(64)  NULL,
    severity    VARCHAR(16)  NOT NULL DEFAULT 'INFO',
    detail      VARCHAR(255) NULL,
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    INDEX ix_sae_created (created_at DESC, id DESC),
    INDEX ix_sae_action_sev (action_code, severity)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO system_audit_events (actor_id, actor_name, action_code, entity_name, entity_id, severity, detail)
VALUES
    (NULL, 'System Bootstrap', 'FLYWAY_V9_APPLIED', 'database', 'V9', 'INFO', 'Initialized pose review metrics, blind consensus, and audit explorer'),
    (NULL, 'Admin Policy', 'AUDIT_EXPLORER_ENABLED', 'system_audit_events', 'policy-1', 'INFO', 'Real-time paginated audit query and UTF-8 BOM export activated'),
    (NULL, 'AI Guardrail', 'POSE_RULE_THRESHOLD_CHECK', 'pose_session_metrics', 'squat-v1', 'WARN', 'Verified baseline joint angle thresholds for Squat and Deadlift');
