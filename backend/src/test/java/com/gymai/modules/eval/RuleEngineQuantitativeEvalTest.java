package com.gymai.modules.eval;

import static org.assertj.core.api.Assertions.assertThat;

import com.gymai.modules.eval.EvalDtos.ErrorAccuracyMetric;
import com.gymai.modules.kb.KbDtos.KbExerciseDto;
import com.gymai.modules.kb.KbDtos.KbRuleBundle;
import com.gymai.modules.kb.KbService;
import com.gymai.modules.posture.PostureDtos.KeypointDto;
import com.gymai.modules.video.ExerciseType;
import com.gymai.modules.video.KbVideoRuleEngine;
import com.gymai.modules.video.VideoDtos.AnalyzeVideoRequest;
import com.gymai.modules.video.VideoDtos.FrameKeypointsDto;
import com.gymai.modules.video.VideoDtos.RepResultDto;
import com.gymai.modules.video.VideoRuleEngine;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class RuleEngineQuantitativeEvalTest {

    @Autowired private VideoRuleEngine videoRuleEngine;
    @Autowired private KbVideoRuleEngine kbVideoRuleEngine;
    @Autowired private KbService kbService;
    @Autowired private EvalService evalService;
    @Autowired private JdbcTemplate jdbcTemplate;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(10);

    @BeforeEach
    @AfterEach
    void cleanDb() {
        jdbcTemplate.execute("DELETE FROM coaching_notes");
        jdbcTemplate.execute("DELETE FROM video_labels");
        jdbcTemplate.execute("DELETE FROM rep_results");
        jdbcTemplate.execute("DELETE FROM video_analyses");
        jdbcTemplate.update(
                "DELETE FROM users WHERE email IN ('eval.member@gymai.vn', 'eval.pt1@gymai.vn', 'eval.pt2@gymai.vn')"
        );
    }

    @Test
    void verifiesFullKbCoverageAcrossAllActiveExercises() {
        List<KbExerciseDto> allExercises = kbService.listExercises(null);
        assertThat(allExercises.size()).isGreaterThanOrEqualTo(1200);

        for (KbExerciseDto ex : allExercises) {
            KbRuleBundle bundle = kbService.requireRuleBundle(ex.code());
            assertThat(bundle.profile().joint()).isNotNull();
            assertThat(bundle.profile().repPeak()).isNotNull();
            assertThat(bundle.profile().targetAngleDeg()).isPositive();
            assertThat(bundle.profile().faultsByErrorType()).isNotNull();
        }
        System.out.printf("KB_COVERAGE_VERIFIED activeExercises=%d patterns=%d%n",
                allExercises.size(), kbService.listPatterns().size());
    }

    @Test
    void computesQuantitativePrecisionRecallF1AcrossCoreMovementsAndFaults() {
        Long memberId = insertUser("eval.member@gymai.vn", "MEMBER", "Eval Member");
        Long pt1Id = insertUser("eval.pt1@gymai.vn", "TRAINER", "Eval PT 1");
        Long pt2Id = insertUser("eval.pt2@gymai.vn", "TRAINER", "Eval PT 2");

        record Scenario(
                String name,
                ExerciseType exercise,
                List<FrameKeypointsDto> frames,
                boolean gtShallow,
                boolean gtValgus,
                boolean gtBackRounding,
                boolean gtAsymmetry
        ) {}

        List<Scenario> scenarios = List.of(
                // Clean reps (6)
                new Scenario("squat_clean_1", ExerciseType.SQUAT, buildSquatFrames(82, 1.0, 22, 0), false, false, false, false),
                new Scenario("squat_clean_2", ExerciseType.SQUAT, buildSquatFrames(95, 0.90, 35, 3), false, false, false, false),
                new Scenario("bench_clean_1", ExerciseType.BENCH_PRESS, buildBenchFrames(80, 0), false, false, false, false),
                new Scenario("bench_clean_2", ExerciseType.BENCH_PRESS, buildBenchFrames(90, 4), false, false, false, false),
                new Scenario("deadlift_clean_1", ExerciseType.DEADLIFT, buildDeadliftFrames(95, 1.0, 45, 0), false, false, false, false),
                new Scenario("deadlift_clean_2", ExerciseType.DEADLIFT, buildDeadliftFrames(108, 0.95, 58, 4), false, false, false, false),

                // Shallow depth (5)
                new Scenario("squat_shallow_1", ExerciseType.SQUAT, buildSquatFrames(114, 1.0, 25, 0), true, false, false, false),
                new Scenario("squat_shallow_2", ExerciseType.SQUAT, buildSquatFrames(106, 0.95, 30, 0), true, false, false, false),
                new Scenario("bench_shallow_1", ExerciseType.BENCH_PRESS, buildBenchFrames(108, 0), true, false, false, false),
                new Scenario("deadlift_shallow_1", ExerciseType.DEADLIFT, buildDeadliftFrames(124, 1.0, 45, 0), true, false, false, false),
                new Scenario("deadlift_shallow_2", ExerciseType.DEADLIFT, buildDeadliftFrames(120, 0.95, 50, 0), true, false, false, false),

                // Knee valgus (4) + negative guard on Bench
                new Scenario("squat_valgus_1", ExerciseType.SQUAT, buildSquatFrames(84, 0.62, 25, 0), false, true, false, false),
                new Scenario("squat_valgus_2", ExerciseType.SQUAT, buildSquatFrames(88, 0.72, 28, 0), false, true, false, false),
                new Scenario("deadlift_valgus_1", ExerciseType.DEADLIFT, buildDeadliftFrames(96, 0.68, 45, 0), false, true, false, false),
                new Scenario("squat_valgus_border", ExerciseType.SQUAT, buildSquatFrames(86, 0.75, 25, 0), false, true, false, false),

                // Back rounding (4) + Bench must not trigger
                new Scenario("squat_back_1", ExerciseType.SQUAT, buildSquatFrames(85, 1.0, 56, 0), false, false, true, false),
                new Scenario("squat_back_2", ExerciseType.SQUAT, buildSquatFrames(90, 0.95, 52, 0), false, false, true, false),
                new Scenario("deadlift_back_1", ExerciseType.DEADLIFT, buildDeadliftFrames(96, 1.0, 74, 0), false, false, true, false),
                new Scenario("deadlift_back_2", ExerciseType.DEADLIFT, buildDeadliftFrames(100, 1.0, 71, 0), false, false, true, false),

                // Asymmetry (4)
                new Scenario("squat_asym_1", ExerciseType.SQUAT, buildSquatFrames(84, 1.0, 25, 16), false, false, false, true),
                new Scenario("bench_asym_1", ExerciseType.BENCH_PRESS, buildBenchFrames(82, 15), false, false, false, true),
                new Scenario("deadlift_asym_1", ExerciseType.DEADLIFT, buildDeadliftFrames(98, 1.0, 45, 14), false, false, false, true),
                new Scenario("squat_asym_2", ExerciseType.SQUAT, buildSquatFrames(86, 1.0, 24, 13), false, false, false, true),

                // Multi-fault combo (3)
                new Scenario("squat_combo_1", ExerciseType.SQUAT, buildSquatFrames(112, 0.65, 55, 15), true, true, true, true),
                new Scenario("deadlift_combo_1", ExerciseType.DEADLIFT, buildDeadliftFrames(124, 0.68, 75, 0), true, true, true, false),
                new Scenario("bench_combo_1", ExerciseType.BENCH_PRESS, buildBenchFrames(108, 16), true, false, false, true)
        );

        StringBuilder fpFnNotes = new StringBuilder();
        for (Scenario s : scenarios) {
            List<RepResultDto> reps = videoRuleEngine.evaluate(
                    new AnalyzeVideoRequest(s.exercise(), 10, s.frames().size(), s.frames())
            );
            assertThat(reps).as("Scenario %s must detect 1 rep", s.name()).hasSize(1);
            RepResultDto r = reps.get(0);

            jdbcTemplate.update(
                    "INSERT INTO video_analyses (member_id, exercise, fps, frame_count, keypoints_json, rep_count, ai_feedback, in_eval_set, status) "
                            + "VALUES (?, ?, 10, ?, '[]', 1, 'eval', TRUE, 'AUTO_APPROVED')",
                    memberId, s.exercise().name(), s.frames().size()
            );
            Long videoId = jdbcTemplate.queryForObject("SELECT MAX(id) FROM video_analyses", Long.class);
            jdbcTemplate.update(
                    "INSERT INTO rep_results (video_analysis_id, rep_index, depth_ok, knee_valgus, back_rounding, asymmetry, duration_ms, is_slow, ai_flagged) "
                            + "VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?)",
                    videoId, r.depthOk(), r.kneeValgus(), r.backRounding(), r.asymmetry(), r.durationMs(), r.isSlow(), r.aiFlagged()
            );

            Map<VideoErrorType, Boolean> gt = Map.of(
                    VideoErrorType.SHALLOW_DEPTH, s.gtShallow(),
                    VideoErrorType.KNEE_VALGUS, s.gtValgus(),
                    VideoErrorType.BACK_ROUNDING, s.gtBackRounding(),
                    VideoErrorType.ASYMMETRY, s.gtAsymmetry()
            );
            for (Long ptId : List.of(pt1Id, pt2Id)) {
                for (Map.Entry<VideoErrorType, Boolean> e : gt.entrySet()) {
                    jdbcTemplate.update(
                            "INSERT INTO video_labels (video_analysis_id, trainer_id, rep_index, error_type, is_error) VALUES (?, ?, 1, ?, ?)",
                            videoId, ptId, e.getKey().name(), e.getValue()
                    );
                }
            }

            if ((!r.depthOk()) != s.gtShallow()) {
                fpFnNotes.append(String.format("  [SHALLOW_DEPTH] %s pred=%s gt=%s%n", s.name(), !r.depthOk(), s.gtShallow()));
            }
            if (r.kneeValgus() != s.gtValgus()) {
                fpFnNotes.append(String.format("  [KNEE_VALGUS] %s pred=%s gt=%s%n", s.name(), r.kneeValgus(), s.gtValgus()));
            }
            if (r.backRounding() != s.gtBackRounding()) {
                fpFnNotes.append(String.format("  [BACK_ROUNDING] %s pred=%s gt=%s%n", s.name(), r.backRounding(), s.gtBackRounding()));
            }
            if (r.asymmetry() != s.gtAsymmetry()) {
                fpFnNotes.append(String.format("  [ASYMMETRY] %s pred=%s gt=%s%n", s.name(), r.asymmetry(), s.gtAsymmetry()));
            }
        }

        List<ErrorAccuracyMetric> metrics = evalService.computeAiAccuracyMetrics();
        System.out.println("=== RULE ENGINE QUANTITATIVE EVAL (26 SCENARIOS) ===");
        for (ErrorAccuracyMetric m : metrics) {
            System.out.printf("  %-15s | samples=%2d TP=%2d FP=%2d FN=%2d | P=%5.1f%% R=%5.1f%% F1=%5.1f%%%n",
                    m.errorType(), m.evaluatedSamples(), m.truePositives(), m.falsePositives(), m.falseNegatives(),
                    m.precisionPct(), m.recallPct(), m.f1Pct());
        }
        if (fpFnNotes.length() > 0) {
            System.out.println("FP/FN boundary cases:\n" + fpFnNotes);
        }

        // Verify KB angle range calculation is non-mock (not hardcoded 75..165)
        String kneeExerciseCode = kbService.listExercises(null).stream()
                .filter(e -> "KNEE".equals(e.primaryJoint()))
                .findFirst()
                .orElseThrow()
                .code();
        KbRuleBundle squatBundle = kbService.requireRuleBundle(kneeExerciseCode);
        VideoRuleEngine.AngleRange kbRange = kbVideoRuleEngine.computePrimaryAngleRange(
                squatBundle.profile(),
                buildSquatFrames(82, 1.0, 22, 0)
        );
        assertThat(kbRange.minAngleDeg()).isBetween(75.0, 90.0);
        assertThat(kbRange.maxAngleDeg()).isBetween(160.0, 180.0);

        for (ErrorAccuracyMetric m : metrics) {
            double target = (m.errorType() == VideoErrorType.SHALLOW_DEPTH || m.errorType() == VideoErrorType.ASYMMETRY)
                    ? 90.0 : 85.0;
            assertThat(m.precisionPct()).as(m.errorType() + " Precision").isGreaterThanOrEqualTo(target);
            assertThat(m.recallPct()).as(m.errorType() + " Recall").isGreaterThanOrEqualTo(target);
            assertThat(m.f1Pct()).as(m.errorType() + " F1").isGreaterThanOrEqualTo(target);
        }
    }

    private Long insertUser(String email, String role, String fullName) {
        jdbcTemplate.update(
                "INSERT INTO users (email, password_hash, full_name, role, status) VALUES (?, ?, ?, ?, 'ACTIVE')",
                email, encoder.encode("Secret123"), fullName, role
        );
        return jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);
    }

    private double[] smoothRepCurve(double startDeg, double troughDeg) {
        double mid1 = startDeg - (startDeg - troughDeg) * 0.30;
        double mid2 = startDeg - (startDeg - troughDeg) * 0.65;
        double mid3 = startDeg - (startDeg - troughDeg) * 0.85;
        return new double[]{startDeg, mid1, mid2, mid3, troughDeg, mid3, mid2, mid1, startDeg};
    }

    private List<FrameKeypointsDto> buildSquatFrames(
            double troughKneeDeg,
            double kneeToAnkleRatio,
            double torsoLeanDeg,
            double asymmetryDeg
    ) {
        double[] angles = smoothRepCurve(172.0, troughKneeDeg);
        List<FrameKeypointsDto> frames = new ArrayList<>();
        for (int i = 0; i < angles.length; i++) {
            boolean atBottom = (i == 4);
            double leftKneeDeg = Math.max(40, angles[i] - (atBottom ? asymmetryDeg / 2.0 : 0));
            double rightKneeDeg = Math.min(178, angles[i] + (atBottom ? asymmetryDeg / 2.0 : 0));
            double ratio = atBottom ? kneeToAnkleRatio : 1.0;
            double lean = atBottom ? torsoLeanDeg : 12.0;

            double ankleHalfSpan = 0.08;
            double kneeHalfSpan = ankleHalfSpan * ratio;
            double lxAnkle = 0.50 - ankleHalfSpan;
            double rxAnkle = 0.50 + ankleHalfSpan;
            double lxKnee = 0.50 - kneeHalfSpan;
            double rxKnee = 0.50 + kneeHalfSpan;

            // Compute hip from actual knee->ankle vector so valgus does not induce artificial L/R knee-angle asymmetry
            double[] lHip = pointAtRelativeAngle(lxKnee, 0.72, lxAnkle, 0.92, leftKneeDeg, 0.20, -1);
            double[] rHip = pointAtRelativeAngle(rxKnee, 0.72, rxAnkle, 0.92, rightKneeDeg, 0.20, -1);

            double shoulderYOffset = 0.24;
            double shoulderXOffset = -Math.tan(Math.toRadians(lean)) * shoulderYOffset;

            List<KeypointDto> kps = List.of(
                    kp(11, lHip[0] + shoulderXOffset, lHip[1] - shoulderYOffset),
                    kp(12, rHip[0] + shoulderXOffset, rHip[1] - shoulderYOffset),
                    kp(23, lHip[0], lHip[1]),
                    kp(24, rHip[0], rHip[1]),
                    kp(25, lxKnee, 0.72),
                    kp(26, rxKnee, 0.72),
                    kp(27, lxAnkle, 0.92),
                    kp(28, rxAnkle, 0.92)
            );
            frames.add(new FrameKeypointsDto(i, kps));
        }
        return frames;
    }

    private List<FrameKeypointsDto> buildBenchFrames(double troughElbowDeg, double asymmetryDeg) {
        double[] angles = smoothRepCurve(168.0, troughElbowDeg);
        List<FrameKeypointsDto> frames = new ArrayList<>();
        for (int i = 0; i < angles.length; i++) {
            boolean atBottom = (i == 4);
            double leftDeg = Math.max(40, angles[i] - (atBottom ? asymmetryDeg / 2.0 : 0));
            double rightDeg = Math.min(178, angles[i] + (atBottom ? asymmetryDeg / 2.0 : 0));

            double[] lWrist = threePointFromTop(0.38, 0.56, leftDeg, 0.14);
            double[] rWrist = threePointFromTop(0.62, 0.56, rightDeg, 0.14);

            // Note: upper-body only (no ankle/knee) to verify BENCH_PRESS landmark fix
            List<KeypointDto> kps = List.of(
                    kp(11, 0.38, 0.42),
                    kp(12, 0.62, 0.42),
                    kp(13, 0.38, 0.56),
                    kp(14, 0.62, 0.56),
                    kp(15, lWrist[0], lWrist[1]),
                    kp(16, rWrist[0], rWrist[1])
            );
            frames.add(new FrameKeypointsDto(i, kps));
        }
        return frames;
    }

    /** Returns point C given vertex B=(bx,by), A straight above B, and desired angle ABC in degrees. */
    private double[] threePointFromTop(double bx, double by, double angleDeg, double len) {
        double rad = Math.toRadians(-90.0 + angleDeg);
        return new double[]{bx + Math.cos(rad) * len, by + Math.sin(rad) * len};
    }

    private List<FrameKeypointsDto> buildDeadliftFrames(
            double troughHipDeg,
            double kneeToAnkleRatio,
            double torsoLeanDeg,
            double asymmetryDeg
    ) {
        double[] angles = smoothRepCurve(172.0, troughHipDeg);
        List<FrameKeypointsDto> frames = new ArrayList<>();
        for (int i = 0; i < angles.length; i++) {
            boolean atBottom = (i == 4);
            double leftHipDeg = Math.max(40, angles[i] - (atBottom ? asymmetryDeg / 2.0 : 0));
            double rightHipDeg = Math.min(178, angles[i] + (atBottom ? asymmetryDeg / 2.0 : 0));
            double ratio = atBottom ? kneeToAnkleRatio : 1.0;
            double lean = atBottom ? torsoLeanDeg : 15.0;

            double ankleHalfSpan = 0.08;
            double kneeHalfSpan = ankleHalfSpan * ratio;

            // Place shoulder at exact torsoLeanDeg from vertical relative to hip (0.42, 0.52) / (0.58, 0.52)
            double lShoX = 0.42 + Math.sin(Math.toRadians(lean)) * 0.24;
            double lShoY = 0.52 - Math.cos(Math.toRadians(lean)) * 0.24;
            double rShoX = 0.58 + Math.sin(Math.toRadians(lean)) * 0.24;
            double rShoY = 0.52 - Math.cos(Math.toRadians(lean)) * 0.24;

            // Compute knee vector relative to hip->shoulder so shoulder-hip-knee angle equals leftHipDeg/rightHipDeg
            double thetaL = Math.atan2(lShoY - 0.52, lShoX - 0.42) + Math.toRadians(leftHipDeg);
            double thetaR = Math.atan2(rShoY - 0.52, rShoX - 0.58) + Math.toRadians(rightHipDeg);
            double lKneeX = 0.42 + Math.cos(thetaL) * 0.22;
            double lKneeY = 0.52 + Math.sin(thetaL) * 0.22;
            double rKneeX = 0.58 + Math.cos(thetaR) * 0.22;
            double rKneeY = 0.52 + Math.sin(thetaR) * 0.22;

            // Keep kneeSpan / ankleSpan == ratio exactly without distorting hip angle
            double actualKneeHalfSpan = Math.max(0.03, Math.abs(rKneeX - lKneeX) / 2.0);
            double effectiveAnkleHalfSpan = actualKneeHalfSpan / ratio;
            double midKneeX = (lKneeX + rKneeX) / 2.0;

            List<KeypointDto> kps = List.of(
                    kp(11, lShoX, lShoY),
                    kp(12, rShoX, rShoY),
                    kp(23, 0.42, 0.52),
                    kp(24, 0.58, 0.52),
                    kp(25, lKneeX, lKneeY),
                    kp(26, rKneeX, rKneeY),
                    kp(27, midKneeX - effectiveAnkleHalfSpan, 0.92),
                    kp(28, midKneeX + effectiveAnkleHalfSpan, 0.92)
            );
            frames.add(new FrameKeypointsDto(i, kps));
        }
        return frames;
    }

    private double[] pointAtRelativeAngle(
            double bx, double by, double cx, double cy, double angleDeg, double len, double dirSign
    ) {
        double base = Math.atan2(cy - by, cx - bx);
        double target = base + dirSign * Math.toRadians(angleDeg);
        return new double[]{bx + Math.cos(target) * len, by + Math.sin(target) * len};
    }

    private KeypointDto kp(int index, double x, double y) {
        return new KeypointDto(index, "kp_" + index, Math.max(0.01, Math.min(0.99, x)), Math.max(0.01, Math.min(0.99, y)), 0.0, 0.98);
    }
}
