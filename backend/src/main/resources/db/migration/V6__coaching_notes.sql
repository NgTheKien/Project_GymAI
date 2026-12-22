CREATE TABLE IF NOT EXISTS coaching_notes (
    id              BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    trainer_id      BIGINT       NOT NULL,
    member_id       BIGINT       NOT NULL,
    exercise_name   VARCHAR(120) NOT NULL,
    category        VARCHAR(32)  NOT NULL,
    priority        VARCHAR(16)  NOT NULL DEFAULT 'NORMAL',
    content         TEXT         NOT NULL,
    acknowledged_at DATETIME(6)  NULL,
    created_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_cn_trainer FOREIGN KEY (trainer_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_cn_member  FOREIGN KEY (member_id)  REFERENCES users (id) ON DELETE CASCADE,
    INDEX ix_cn_member_created  (member_id, created_at DESC, id DESC),
    INDEX ix_cn_trainer_created (trainer_id, created_at DESC, id DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
