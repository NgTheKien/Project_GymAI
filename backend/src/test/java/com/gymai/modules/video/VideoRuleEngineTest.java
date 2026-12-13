package com.gymai.modules.video;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.posture.PostureDtos.KeypointDto;
import com.gymai.modules.video.VideoDtos.AnalyzeVideoRequest;
import com.gymai.modules.video.VideoDtos.FrameKeypointsDto;
import com.gymai.modules.video.VideoDtos.RepResultDto;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class VideoRuleEngineTest {

    private final VideoRuleEngine ruleEngine = new VideoRuleEngine();

    @Test
    void squatDetectsMultipleRepsWithGoodDepthAndNoErrors() {
        List<FrameKeypointsDto> frames = new ArrayList<>();
        // 2 clean squat reps at 10 fps (each rep ~1.0s = 1000ms)
        // Knee angle sequence: 170 -> 130 -> 85 -> 130 -> 170 -> 130 -> 90 -> 130 -> 170
        double[] kneeAngles = {170, 145, 115, 85, 115, 155, 170, 145, 115, 90, 120, 165};
        for (int i = 0; i < kneeAngles.length; i++) {
            frames.add(buildSquatFrame(i, kneeAngles[i], kneeAngles[i], 0.20, 0.20, 15.0));
        }

        AnalyzeVideoRequest request = new AnalyzeVideoRequest(ExerciseType.SQUAT, 10, frames.size(), frames);
        List<RepResultDto> reps = ruleEngine.evaluate(request);

        assertThat(reps).hasSize(2);
        assertThat(reps.get(0).repIndex()).isEqualTo(1);
        assertThat(reps.get(0).depthOk()).isTrue();
        assertThat(reps.get(0).kneeValgus()).isFalse();
        assertThat(reps.get(0).backRounding()).isFalse();
        assertThat(reps.get(0).asymmetry()).isFalse();
        assertThat(reps.get(0).isSlow()).isFalse();
        assertThat(reps.get(0).aiFlagged()).isFalse();
        assertThat(reps.get(0).peakFrameIndex()).isEqualTo(3);

        assertThat(reps.get(1).repIndex()).isEqualTo(2);
        assertThat(reps.get(1).depthOk()).isTrue();
        assertThat(reps.get(1).aiFlagged()).isFalse();
        assertThat(reps.get(1).peakFrameIndex()).isEqualTo(9);
    }

    @Test
    void squatDetectsShallowDepthKneeValgusAsymmetryAndSlowRep() {
        List<FrameKeypointsDto> frames = new ArrayList<>();
        // 1 slow rep spanning 40 frames at 10 fps = 4000ms (> 3400ms -> isSlow = true)
        // Trough at frame 20 with left knee = 110°, right knee = 126° (avg 118° > 100° -> shallow; diff 16° > 10° -> asymmetry)
        // Knee x-distance 0.12 vs ankle x-distance 0.20 -> ratio 0.60 < 0.78 -> kneeValgus = true
        for (int i = 0; i <= 40; i++) {
            double progress = 1.0 - Math.abs(i - 20) / 20.0; // 0 -> 1 -> 0
            double leftKnee = 170.0 - progress * 60.0;  // 170 -> 110 -> 170
            double rightKnee = 170.0 - progress * 44.0; // 170 -> 126 -> 170
            double kneeWidth = 0.20 - progress * 0.08;  // 0.20 -> 0.12 -> 0.20
            frames.add(buildSquatFrame(i, leftKnee, rightKnee, kneeWidth, 0.20, 20.0));
        }

        AnalyzeVideoRequest request = new AnalyzeVideoRequest(ExerciseType.SQUAT, 10, frames.size(), frames);
        List<RepResultDto> reps = ruleEngine.evaluate(request);

        assertThat(reps).hasSize(1);
        RepResultDto rep = reps.get(0);
        assertThat(rep.depthOk()).isFalse();
        assertThat(rep.kneeValgus()).isTrue();
        assertThat(rep.asymmetry()).isTrue();
        assertThat(rep.isSlow()).isTrue();
        assertThat(rep.durationMs()).isGreaterThan(3400);
        assertThat(rep.aiFlagged()).isTrue();
        assertThat(rep.summaryVi()).isNotBlank();
    }

    @Test
    void benchPressEvaluatesElbowDepthCorrectly() {
        List<FrameKeypointsDto> frames = new ArrayList<>();
        // Rep 1 reaches 85° (<= 95° -> depthOk = true), Rep 2 reaches 112° (> 95° -> depthOk = false)
        double[] elbowAngles = {168, 140, 110, 85, 115, 165, 168, 140, 112, 140, 168};
        for (int i = 0; i < elbowAngles.length; i++) {
            frames.add(buildBenchFrame(i, elbowAngles[i], elbowAngles[i]));
        }

        AnalyzeVideoRequest request = new AnalyzeVideoRequest(ExerciseType.BENCH_PRESS, 10, frames.size(), frames);
        List<RepResultDto> reps = ruleEngine.evaluate(request);

        assertThat(reps).hasSize(2);
        assertThat(reps.get(0).depthOk()).isTrue();
        assertThat(reps.get(0).kneeValgus()).isFalse();
        assertThat(reps.get(0).backRounding()).isFalse();
        assertThat(reps.get(0).aiFlagged()).isFalse();

        assertThat(reps.get(1).depthOk()).isFalse();
        assertThat(reps.get(1).aiFlagged()).isTrue();
    }

    @Test
    void deadliftDetectsBackRoundingAtTrough() {
        List<FrameKeypointsDto> frames = new ArrayList<>();
        // Hip hinge angle drops to 95° (<= 115° -> depthOk = true), torso lean reaches 75° (> 68° -> backRounding = true)
        double[] hipAngles = {170, 145, 120, 95, 125, 160, 172};
        double[] torsoLeans = {10, 30, 55, 75, 50, 20, 10};
        for (int i = 0; i < hipAngles.length; i++) {
            frames.add(buildDeadliftFrame(i, hipAngles[i], torsoLeans[i]));
        }

        AnalyzeVideoRequest request = new AnalyzeVideoRequest(ExerciseType.DEADLIFT, 10, frames.size(), frames);
        List<RepResultDto> reps = ruleEngine.evaluate(request);

        assertThat(reps).hasSize(1);
        assertThat(reps.get(0).depthOk()).isTrue();
        assertThat(reps.get(0).backRounding()).isTrue();
        assertThat(reps.get(0).aiFlagged()).isTrue();
    }

    @Test
    void insufficientFramesOrLandmarksThrows422Msg02() {
        List<FrameKeypointsDto> tooFewFrames = List.of(
                buildSquatFrame(0, 170, 170, 0.20, 0.20, 15.0),
                buildSquatFrame(1, 100, 100, 0.20, 0.20, 15.0),
                buildSquatFrame(2, 170, 170, 0.20, 0.20, 15.0)
        );
        AnalyzeVideoRequest request = new AnalyzeVideoRequest(ExerciseType.SQUAT, 10, 3, tooFewFrames);

        assertThatThrownBy(() -> ruleEngine.evaluate(request))
                .isInstanceOf(GymAiException.class)
                .satisfies(ex -> {
                    GymAiException gymEx = (GymAiException) ex;
                    assertThat(gymEx.getErrorCode()).isEqualTo(ErrorCode.UNPROCESSABLE_ENTITY);
                    assertThat(gymEx.getMessage()).contains("MSG-02");
                });
    }

    @Test
    void benchPressWithoutVisibleElbowsOrWristsThrows422Msg02() {
        List<FrameKeypointsDto> frames = new ArrayList<>();
        for (int i = 0; i < 8; i++) {
            // Only lower body + shoulders, missing elbows/wrists
            frames.add(new FrameKeypointsDto(i, List.of(
                    kp(11, "left_shoulder", 0.4, 0.3),
                    kp(12, "right_shoulder", 0.6, 0.3),
                    kp(23, "left_hip", 0.4, 0.55),
                    kp(24, "right_hip", 0.6, 0.55),
                    kp(25, "left_knee", 0.4, 0.75),
                    kp(26, "right_knee", 0.6, 0.75),
                    kp(27, "left_ankle", 0.4, 0.95),
                    kp(28, "right_ankle", 0.6, 0.95)
            )));
        }
        AnalyzeVideoRequest request = new AnalyzeVideoRequest(ExerciseType.BENCH_PRESS, 10, frames.size(), frames);

        assertThatThrownBy(() -> ruleEngine.evaluate(request))
                .isInstanceOf(GymAiException.class)
                .satisfies(ex -> {
                    GymAiException gymEx = (GymAiException) ex;
                    assertThat(gymEx.getErrorCode()).isEqualTo(ErrorCode.UNPROCESSABLE_ENTITY);
                    assertThat(gymEx.getMessage()).contains("MSG-02");
                });
    }

    private FrameKeypointsDto buildSquatFrame(
            int frameIndex,
            double leftKneeAngleDeg,
            double rightKneeAngleDeg,
            double kneeWidth,
            double ankleWidth,
            double torsoLeanDeg
    ) {
        double centerX = 0.50;
        double leftAnkleX = centerX - ankleWidth / 2.0;
        double rightAnkleX = centerX + ankleWidth / 2.0;
        double ankleY = 0.95;

        double leftKneeX = centerX - kneeWidth / 2.0;
        double rightKneeX = centerX + kneeWidth / 2.0;
        double kneeY = 0.75;

        // Place hip relative to knee so angle(hip - knee - ankle) == targetKneeAngleDeg
        // Vector knee->ankle is roughly (0, +0.20) (downwards).
        // Rotate (0, 1) by targetKneeAngleDeg to get knee->hip vector of length 0.20.
        double leftRad = Math.toRadians(leftKneeAngleDeg);
        double leftHipX = leftKneeX - 0.20 * Math.sin(leftRad);
        double leftHipY = kneeY + 0.20 * Math.cos(leftRad);

        double rightRad = Math.toRadians(rightKneeAngleDeg);
        double rightHipX = rightKneeX + 0.20 * Math.sin(rightRad);
        double rightHipY = kneeY + 0.20 * Math.cos(rightRad);

        double leanRad = Math.toRadians(torsoLeanDeg);
        double torsoLen = 0.25;
        double leftShoulderX = leftHipX + torsoLen * Math.sin(leanRad);
        double leftShoulderY = leftHipY - torsoLen * Math.cos(leanRad);
        double rightShoulderX = rightHipX + torsoLen * Math.sin(leanRad);
        double rightShoulderY = rightHipY - torsoLen * Math.cos(leanRad);

        return new FrameKeypointsDto(frameIndex, List.of(
                kp(11, "left_shoulder", leftShoulderX, leftShoulderY),
                kp(12, "right_shoulder", rightShoulderX, rightShoulderY),
                kp(23, "left_hip", leftHipX, leftHipY),
                kp(24, "right_hip", rightHipX, rightHipY),
                kp(25, "left_knee", leftKneeX, kneeY),
                kp(26, "right_knee", rightKneeX, kneeY),
                kp(27, "left_ankle", leftAnkleX, ankleY),
                kp(28, "right_ankle", rightAnkleX, ankleY)
        ));
    }

    private FrameKeypointsDto buildBenchFrame(int frameIndex, double leftElbowDeg, double rightElbowDeg) {
        double leftShoulderX = 0.35, leftShoulderY = 0.45;
        double rightShoulderX = 0.65, rightShoulderY = 0.45;
        double leftElbowX = 0.25, leftElbowY = 0.45;
        double rightElbowX = 0.75, rightElbowY = 0.45;

        // Vector elbow->shoulder for left is (+0.10, 0). Rotate by leftElbowDeg to place wrist.
        double lRad = Math.toRadians(leftElbowDeg);
        double leftWristX = leftElbowX + 0.15 * Math.cos(lRad);
        double leftWristY = leftElbowY - 0.15 * Math.sin(lRad);

        // Vector elbow->shoulder for right is (-0.10, 0). Rotate by rightElbowDeg to place wrist.
        double rRad = Math.toRadians(rightElbowDeg);
        double rightWristX = rightElbowX - 0.15 * Math.cos(rRad);
        double rightWristY = rightElbowY - 0.15 * Math.sin(rRad);

        return new FrameKeypointsDto(frameIndex, List.of(
                kp(11, "left_shoulder", leftShoulderX, leftShoulderY),
                kp(12, "right_shoulder", rightShoulderX, rightShoulderY),
                kp(13, "left_elbow", leftElbowX, leftElbowY),
                kp(14, "right_elbow", rightElbowX, rightElbowY),
                kp(15, "left_wrist", leftWristX, leftWristY),
                kp(16, "right_wrist", rightWristX, rightWristY),
                kp(23, "left_hip", 0.40, 0.65),
                kp(24, "right_hip", 0.60, 0.65),
                kp(25, "left_knee", 0.40, 0.80),
                kp(26, "right_knee", 0.60, 0.80),
                kp(27, "left_ankle", 0.40, 0.95),
                kp(28, "right_ankle", 0.60, 0.95)
        ));
    }

    private FrameKeypointsDto buildDeadliftFrame(int frameIndex, double hipAngleDeg, double torsoLeanDeg) {
        double hipX = 0.45, hipY = 0.55;
        double leanRad = Math.toRadians(torsoLeanDeg);
        double torsoLen = 0.25;
        // Shoulder forward (+x) and up (-y) from hip
        double shoulderX = hipX + torsoLen * Math.sin(leanRad);
        double shoulderY = hipY - torsoLen * Math.cos(leanRad);

        // Hip->shoulder vector angle from +y axis:
        // Place knee so angle(shoulder - hip - knee) == hipAngleDeg
        // Vector hip->shoulder is (sin(lean), -cos(lean)).
        // Rotate clockwise by hipAngleDeg to get hip->knee:
        double hsAngle = Math.atan2(shoulderY - hipY, shoulderX - hipX);
        double hkAngle = hsAngle + Math.toRadians(hipAngleDeg);
        double kneeX = hipX + 0.20 * Math.cos(hkAngle);
        double kneeY = hipY + 0.20 * Math.sin(hkAngle);

        double ankleX = kneeX;
        double ankleY = kneeY + 0.20;

        return new FrameKeypointsDto(frameIndex, List.of(
                kp(11, "left_shoulder", shoulderX, shoulderY),
                kp(12, "right_shoulder", shoulderX + 0.02, shoulderY),
                kp(23, "left_hip", hipX, hipY),
                kp(24, "right_hip", hipX + 0.02, hipY),
                kp(25, "left_knee", kneeX, kneeY),
                kp(26, "right_knee", kneeX + 0.02, kneeY),
                kp(27, "left_ankle", ankleX, ankleY),
                kp(28, "right_ankle", ankleX + 0.02, ankleY)
        ));
    }

    private KeypointDto kp(int index, String name, double x, double y) {
        return new KeypointDto(index, name, x, y, 0.0, 0.95);
    }
}
