CREATE TABLE IF NOT EXISTS workout_templates (
    id          BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    member_id   BIGINT       NOT NULL,
    name        VARCHAR(120) NOT NULL,
    split_type  VARCHAR(32)  NOT NULL DEFAULT 'FULL_BODY',
    description VARCHAR(255) NULL,
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_wt_member FOREIGN KEY (member_id) REFERENCES users (id) ON DELETE CASCADE,
    INDEX ix_wt_member_created (member_id, created_at DESC, id DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS workout_template_exercises (
    id               BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    template_id      BIGINT       NOT NULL,
    exercise_name    VARCHAR(120) NOT NULL,
    target_sets      INT          NOT NULL DEFAULT 3,
    target_reps      INT          NOT NULL DEFAULT 8,
    target_weight_kg DECIMAL(5,2) NOT NULL DEFAULT 20.00,
    target_rpe       DECIMAL(3,1) NULL,
    rest_seconds     INT          NOT NULL DEFAULT 90,
    sort_order       INT          NOT NULL DEFAULT 0,
    CONSTRAINT fk_wte_template FOREIGN KEY (template_id) REFERENCES workout_templates (id) ON DELETE CASCADE,
    INDEX ix_wte_template_order (template_id, sort_order ASC, id ASC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
