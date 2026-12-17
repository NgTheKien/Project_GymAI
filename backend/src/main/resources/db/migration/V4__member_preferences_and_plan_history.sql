CREATE TABLE IF NOT EXISTS member_preferred_slots (
    id          BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
    member_id   BIGINT      NOT NULL,
    day_of_week VARCHAR(8)  NOT NULL,
    slot_time   VARCHAR(5)  NOT NULL,
    created_at  DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_mps_member FOREIGN KEY (member_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uq_mps_member_day_slot UNIQUE (member_id, day_of_week, slot_time),
    INDEX ix_mps_member_day (member_id, day_of_week)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS workout_plan_history (
    id                        BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    member_id                 BIGINT       NOT NULL,
    old_plan_name             VARCHAR(160) NULL,
    new_plan_name             VARCHAR(160) NOT NULL,
    cancelled_future_sessions INT          NOT NULL DEFAULT 0,
    note                      VARCHAR(255) NULL,
    applied_at                DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_wph_member FOREIGN KEY (member_id) REFERENCES users (id) ON DELETE CASCADE,
    INDEX ix_wph_member_applied (member_id, applied_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
