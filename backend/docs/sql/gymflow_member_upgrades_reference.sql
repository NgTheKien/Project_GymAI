-- Reference SQL upgrades aligned with GymFlow member flows
-- Review table/column names before applying as a Flyway migration in GymAI.

CREATE TABLE IF NOT EXISTS workout_plan_history (
    id                        BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    member_id                 BIGINT       NOT NULL,
    old_plan_id               BIGINT       NULL,
    old_plan_name             VARCHAR(120) NULL,
    new_plan_id               BIGINT       NOT NULL,
    new_plan_name             VARCHAR(120) NOT NULL,
    applied_at                DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    ended_at                  DATETIME(6)  NULL,
    cancelled_future_sessions INT          NOT NULL DEFAULT 0,
    note                      VARCHAR(255) NULL,
    INDEX ix_wph_member_applied (member_id, applied_at DESC)
);

-- Recommended composite indexes for faster filtering & chat lookup
-- CREATE INDEX ix_exercises_filter ON exercises (exercise_type, sub_category, level);
-- CREATE INDEX ix_messages_conv_time ON messages (conversation_id, created_at DESC);
