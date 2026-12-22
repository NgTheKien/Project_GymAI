-- =====================================================================
-- GymAI · Script kiem tra toan ven 15 bang CSDL (V1: 11 bang + V2: 4 bang)
-- Chi doc information_schema va dem ban ghi goc (khong ghi du lieu rac).
-- =====================================================================

WITH
expected_tables(tbl) AS (
              SELECT 'users'
    UNION ALL SELECT 'member_profiles'
    UNION ALL SELECT 'trainer_profiles'
    UNION ALL SELECT 'posture_analyses'
    UNION ALL SELECT 'video_analyses'
    UNION ALL SELECT 'rep_results'
    UNION ALL SELECT 'workout_sessions'
    UNION ALL SELECT 'workout_sets'
    UNION ALL SELECT 'progress_alerts'
    UNION ALL SELECT 'video_labels'
    UNION ALL SELECT 'audit_logs'
    UNION ALL SELECT 'kb_sources'
    UNION ALL SELECT 'kb_movement_patterns'
    UNION ALL SELECT 'kb_exercises'
    UNION ALL SELECT 'kb_faults'
),
expected_cols(tbl, col, nullable) AS (
              SELECT 'users', 'email', 'NO'
    UNION ALL SELECT 'users', 'password_hash', 'NO'
    UNION ALL SELECT 'users', 'role', 'NO'
    UNION ALL SELECT 'users', 'status', 'NO'
    UNION ALL SELECT 'member_profiles', 'trainer_id', 'YES'
    UNION ALL SELECT 'video_analyses', 'exercise', 'NO'
    UNION ALL SELECT 'video_analyses', 'exercise_code', 'YES'
    UNION ALL SELECT 'video_analyses', 'exercise_name_vi', 'YES'
    UNION ALL SELECT 'video_analyses', 'in_eval_set', 'NO'
    UNION ALL SELECT 'video_analyses', 'status', 'NO'
    UNION ALL SELECT 'rep_results', 'faults_json', 'YES'
    UNION ALL SELECT 'workout_sessions', 'parsed_json', 'YES'
    UNION ALL SELECT 'workout_sessions', 'parse_attempts', 'NO'
    UNION ALL SELECT 'workout_sets', 'rpe', 'NO'
    UNION ALL SELECT 'progress_alerts', 'type', 'NO'
    UNION ALL SELECT 'video_labels', 'error_type', 'NO'
    UNION ALL SELECT 'audit_logs', 'actor_id', 'NO'
    UNION ALL SELECT 'kb_exercises', 'primary_joint', 'NO'
    UNION ALL SELECT 'kb_exercises', 'target_angle_deg', 'NO'
    UNION ALL SELECT 'kb_faults', 'fix_vi', 'NO'
),
expected_fks(fk_name, tbl, ref_tbl) AS (
              SELECT 'fk_member_profiles_user', 'member_profiles', 'users'
    UNION ALL SELECT 'fk_member_profiles_trainer', 'member_profiles', 'users'
    UNION ALL SELECT 'fk_trainer_profiles_user', 'trainer_profiles', 'users'
    UNION ALL SELECT 'fk_posture_analyses_member', 'posture_analyses', 'users'
    UNION ALL SELECT 'fk_video_analyses_member', 'video_analyses', 'users'
    UNION ALL SELECT 'fk_video_analyses_reviewer', 'video_analyses', 'users'
    UNION ALL SELECT 'fk_rep_results_video', 'rep_results', 'video_analyses'
    UNION ALL SELECT 'fk_workout_sessions_member', 'workout_sessions', 'users'
    UNION ALL SELECT 'fk_workout_sets_session', 'workout_sets', 'workout_sessions'
    UNION ALL SELECT 'fk_progress_alerts_member', 'progress_alerts', 'users'
    UNION ALL SELECT 'fk_video_labels_video', 'video_labels', 'video_analyses'
    UNION ALL SELECT 'fk_video_labels_trainer', 'video_labels', 'users'
    UNION ALL SELECT 'fk_audit_logs_actor', 'audit_logs', 'users'
    UNION ALL SELECT 'fk_kb_exercises_pattern', 'kb_exercises', 'kb_movement_patterns'
    UNION ALL SELECT 'fk_kb_faults_pattern', 'kb_faults', 'kb_movement_patterns'
),
checks(nhom, kiem_tra, ket_qua) AS (
    SELECT '1_bang', CONCAT(t.tbl, ' (InnoDB + utf8mb4)'),
           IF(EXISTS (SELECT 1 FROM information_schema.TABLES x
                      WHERE x.TABLE_SCHEMA = DATABASE() AND x.TABLE_NAME = t.tbl
                        AND x.ENGINE = 'InnoDB' AND x.TABLE_COLLATION LIKE 'utf8mb4%'),
              'PASS', 'FAIL')
    FROM expected_tables t

    UNION ALL
    SELECT '2_cot', CONCAT(c.tbl, '.', c.col),
           IF(EXISTS (SELECT 1 FROM information_schema.COLUMNS x
                      WHERE x.TABLE_SCHEMA = DATABASE() AND x.TABLE_NAME = c.tbl
                        AND x.COLUMN_NAME = c.col AND x.IS_NULLABLE = c.nullable),
              'PASS', 'FAIL')
    FROM expected_cols c

    UNION ALL
    SELECT '3_khoa_ngoai', CONCAT(f.fk_name, ' -> ', f.ref_tbl),
           IF(EXISTS (SELECT 1 FROM information_schema.REFERENTIAL_CONSTRAINTS x
                      WHERE x.CONSTRAINT_SCHEMA = DATABASE() AND x.CONSTRAINT_NAME = f.fk_name
                        AND x.TABLE_NAME = f.tbl AND x.REFERENCED_TABLE_NAME = f.ref_tbl),
              'PASS', 'FAIL')
    FROM expected_fks f

    UNION ALL
    SELECT '4_flyway', 'Migration V1 & V2 success',
           IF((SELECT COUNT(*) FROM flyway_schema_history WHERE version IN ('1', '2') AND success = 1) = 2,
              'PASS', 'FAIL')

    UNION ALL
    SELECT '5_du_lieu_kb', 'kb_sources >= 3, patterns = 9, exercises >= 58, faults = 33',
           IF((SELECT COUNT(*) FROM kb_sources) >= 3
              AND (SELECT COUNT(*) FROM kb_movement_patterns) = 9
              AND (SELECT COUNT(*) FROM kb_exercises) >= 58
              AND (SELECT COUNT(*) FROM kb_faults) = 33,
              'PASS', 'FAIL')
)
SELECT nhom, kiem_tra, ket_qua FROM checks
UNION ALL
SELECT '===', 'TONG KET KIEM TRA 15 BANG GYMAI',
       CONCAT(SUM(ket_qua = 'PASS'), '/', COUNT(*), IF(SUM(ket_qua = 'FAIL') = 0, ' PASS', ' FAIL'))
FROM checks;
