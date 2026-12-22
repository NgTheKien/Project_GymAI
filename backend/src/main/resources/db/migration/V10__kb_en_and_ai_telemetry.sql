-- V10: Bilingual KB fault rules (EN) + AI Orchestrator Telemetry logs
ALTER TABLE kb_faults ADD COLUMN name_en VARCHAR(160) NULL;
ALTER TABLE kb_faults ADD COLUMN fix_en TEXT NULL;

CREATE TABLE IF NOT EXISTS ai_call_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    feature VARCHAR(48) NOT NULL,
    model VARCHAR(64) NOT NULL,
    latency_ms INT NOT NULL,
    status VARCHAR(24) NOT NULL,
    fallback_used BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_ai_call_logs_created (created_at),
    INDEX idx_ai_call_logs_feature (feature)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
