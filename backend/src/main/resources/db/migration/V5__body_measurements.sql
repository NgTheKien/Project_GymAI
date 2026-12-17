CREATE TABLE IF NOT EXISTS body_measurements (
    id            BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
    member_id     BIGINT        NOT NULL,
    measured_date DATE          NOT NULL,
    weight_kg     DECIMAL(5,2)  NOT NULL,
    height_cm     DECIMAL(5,2)  NOT NULL,
    waist_cm      DECIMAL(5,2)  NULL,
    body_fat_pct  DECIMAL(4,1)  NULL,
    note          VARCHAR(255)  NULL,
    created_at    DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_bm_member FOREIGN KEY (member_id) REFERENCES users (id) ON DELETE CASCADE,
    INDEX ix_bm_member_date (member_id, measured_date DESC, id DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
