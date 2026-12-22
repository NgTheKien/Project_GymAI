CREATE TABLE IF NOT EXISTS daily_readiness (
    id              BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    member_id       BIGINT       NOT NULL,
    check_date      DATE         NOT NULL,
    sleep_hours     DECIMAL(3,1) NOT NULL,
    soreness_level  INT          NOT NULL,
    stress_level    INT          NOT NULL,
    energy_level    INT          NOT NULL,
    readiness_score INT          NOT NULL,
    status_code     VARCHAR(24)  NOT NULL,
    note            VARCHAR(255) NULL,
    created_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_dr_member FOREIGN KEY (member_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT uq_dr_member_date UNIQUE (member_id, check_date),
    INDEX ix_dr_member_date (member_id, check_date DESC, id DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
