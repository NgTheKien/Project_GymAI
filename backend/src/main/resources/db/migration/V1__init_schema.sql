-- GymAI SRS v2.1 — Initial Schema (11 Tables, MySQL 8)
-- Source of truth: docs/SRS_v2.0.md Section 2.2

-- 1. users
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    role ENUM('MEMBER', 'TRAINER', 'ADMIN') NOT NULL,
    status ENUM('ACTIVE', 'LOCKED') NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. member_profiles
CREATE TABLE member_profiles (
    user_id BIGINT PRIMARY KEY,
    height_cm INT NULL,
    weight_kg DECIMAL(5, 2) NULL,
    body_fat_pct DECIMAL(4, 2) NULL,
    gender ENUM('MALE', 'FEMALE', 'OTHER') NULL,
    birth_year INT NULL,
    trainer_id BIGINT NULL,
    CONSTRAINT fk_member_profiles_user FOREIGN KEY (user_id) REFERENCES users (id),
    CONSTRAINT fk_member_profiles_trainer FOREIGN KEY (trainer_id) REFERENCES users (id)
);

-- 3. trainer_profiles
CREATE TABLE trainer_profiles (
    user_id BIGINT PRIMARY KEY,
    specialty VARCHAR(100) NULL,
    bio TEXT NULL,
    CONSTRAINT fk_trainer_profiles_user FOREIGN KEY (user_id) REFERENCES users (id)
);

-- 4. posture_analyses
CREATE TABLE posture_analyses (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    member_id BIGINT NOT NULL,
    view_type ENUM('FRONT', 'SIDE') NOT NULL,
    keypoints_json JSON NOT NULL,
    ratios_json JSON NOT NULL,
    findings_json JSON NOT NULL,
    ai_feedback TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_posture_analyses_member FOREIGN KEY (member_id) REFERENCES users (id)
);

-- 5. video_analyses
CREATE TABLE video_analyses (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    member_id BIGINT NOT NULL,
    exercise ENUM('SQUAT', 'BENCH_PRESS', 'DEADLIFT') NOT NULL,
    fps INT NOT NULL,
    frame_count INT NOT NULL,
    keypoints_json LONGTEXT NOT NULL,
    rep_count INT NOT NULL DEFAULT 0,
    ai_feedback TEXT NULL,
    final_feedback TEXT NULL,
    in_eval_set BOOLEAN NOT NULL DEFAULT FALSE,
    status ENUM('PENDING_REVIEW', 'APPROVED', 'REVISED', 'REJECTED', 'AUTO_APPROVED') NOT NULL,
    reviewed_by BIGINT NULL,
    reviewed_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_video_analyses_member FOREIGN KEY (member_id) REFERENCES users (id),
    CONSTRAINT fk_video_analyses_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id)
);

-- 6. rep_results
CREATE TABLE rep_results (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    video_analysis_id BIGINT NOT NULL,
    rep_index INT NOT NULL,
    depth_ok BOOLEAN NOT NULL DEFAULT TRUE,
    knee_valgus BOOLEAN NOT NULL DEFAULT FALSE,
    back_rounding BOOLEAN NOT NULL DEFAULT FALSE,
    asymmetry BOOLEAN NOT NULL DEFAULT FALSE,
    duration_ms INT NOT NULL,
    is_slow BOOLEAN NOT NULL DEFAULT FALSE,
    ai_flagged BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_rep_results_video FOREIGN KEY (video_analysis_id) REFERENCES video_analyses (id) ON DELETE CASCADE
);

-- 7. workout_sessions
CREATE TABLE workout_sessions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    member_id BIGINT NOT NULL,
    session_date DATE NOT NULL,
    raw_text TEXT NOT NULL,
    parsed_json JSON NULL,
    parse_attempts INT NOT NULL DEFAULT 1,
    status ENUM('PARSE_FAILED', 'PENDING_REVIEW', 'APPROVED', 'REVISED', 'REJECTED', 'AUTO_APPROVED') NOT NULL,
    reviewed_by BIGINT NULL,
    reviewed_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_workout_sessions_member FOREIGN KEY (member_id) REFERENCES users (id),
    CONSTRAINT fk_workout_sessions_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id)
);

-- 8. workout_sets
CREATE TABLE workout_sets (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    session_id BIGINT NOT NULL,
    exercise VARCHAR(50) NOT NULL,
    weight_kg DECIMAL(5, 2) NOT NULL,
    set_no INT NOT NULL,
    reps INT NOT NULL,
    rpe INT NOT NULL,
    CONSTRAINT chk_workout_sets_rpe CHECK (rpe BETWEEN 1 AND 10),
    CONSTRAINT fk_workout_sets_session FOREIGN KEY (session_id) REFERENCES workout_sessions (id) ON DELETE CASCADE
);

-- 9. progress_alerts
CREATE TABLE progress_alerts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    member_id BIGINT NOT NULL,
    type ENUM('MISSED_SESSION', 'FAST_LOAD_INCREASE', 'PLATEAU') NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_progress_alerts_member FOREIGN KEY (member_id) REFERENCES users (id)
);

-- 10. video_labels
CREATE TABLE video_labels (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    video_analysis_id BIGINT NOT NULL,
    trainer_id BIGINT NOT NULL,
    rep_index INT NOT NULL,
    error_type ENUM('SHALLOW_DEPTH', 'KNEE_VALGUS', 'BACK_ROUNDING', 'ASYMMETRY') NOT NULL,
    is_error BOOLEAN NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_video_trainer_rep_error UNIQUE (video_analysis_id, trainer_id, rep_index, error_type),
    CONSTRAINT fk_video_labels_video FOREIGN KEY (video_analysis_id) REFERENCES video_analyses (id),
    CONSTRAINT fk_video_labels_trainer FOREIGN KEY (trainer_id) REFERENCES users (id)
);

-- 11. audit_logs
CREATE TABLE audit_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    actor_id BIGINT NOT NULL,
    action VARCHAR(100) NOT NULL,
    entity VARCHAR(50) NOT NULL,
    entity_id BIGINT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_logs_actor FOREIGN KEY (actor_id) REFERENCES users (id)
);

-- Indexes for common RBAC & dashboard queries
CREATE INDEX idx_member_profiles_trainer ON member_profiles (trainer_id);
CREATE INDEX idx_video_analyses_member_status ON video_analyses (member_id, status);
CREATE INDEX idx_video_analyses_eval ON video_analyses (in_eval_set);
CREATE INDEX idx_workout_sessions_member_date ON workout_sessions (member_id, session_date);
CREATE INDEX idx_progress_alerts_member_read ON progress_alerts (member_id, is_read);
CREATE INDEX idx_audit_logs_actor_created ON audit_logs (actor_id, created_at);
