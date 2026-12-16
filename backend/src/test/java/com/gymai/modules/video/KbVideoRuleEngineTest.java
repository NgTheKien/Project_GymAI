package com.gymai.modules.video;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.kb.KbDtos.FaultKnowledge;
import com.gymai.modules.kb.KbDtos.KbRuleProfile;
import com.gymai.modules.kb.KbJoint;
import com.gymai.modules.kb.KbRepPeak;
import com.gymai.modules.posture.PostureDtos.KeypointDto;
import com.gymai.modules.video.VideoDtos.AnalyzeVideoRequest;
import com.gymai.modules.video.VideoDtos.FrameKeypointsDto;
import com.gymai.modules.video.VideoDtos.RepFaultDto;
import com.gymai.modules.video.VideoDtos.RepResultDto;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class KbVideoRuleEngineTest {

    private final KbVideoRuleEngine engine = new KbVideoRuleEngine();

    private static final Map<String, FaultKnowledge> SQUAT_FAULTS = Map.of(
            "SHALLOW_DEPTH", new FaultKnowledge("SHALLOW_DEPTH", "Xuống chưa đủ sâu", "lý do", "Hạ sâu hơn"),
            "KNEE_VALGUS", new FaultKnowledge("KNEE_VALGUS", "Chụm gối vào trong", "lý do", "Đẩy gối ra"),
            "BACK_ROUNDING", new FaultKnowledge("BACK_ROUNDING", "Thân đổ về trước quá mức", "lý do", "Gồng bụng")
    );

    private static KbRuleProfile squatProfile() {
        return new KbRuleProfile("BARBELL_BACK_SQUAT", "Squat tạ đòn sau gáy", KbJoint.KNEE, KbRepPeak.MIN_ANGLE,
                100, 20, 48.0, true, true, 10, 3400, SQUAT_FAULTS);
    }

    private static KbRuleProfile curlProfile() {
        return new KbRuleProfile("BARBELL_CURL", "Cuốn tạ đòn", KbJoint.ELBOW, KbRepPeak.MIN_ANGLE,
                60, 20, 15.0, false, true, 10, 3000, Map.of(
                "SHALLOW_DEPTH", new FaultKnowledge("SHALLOW_DEPTH", "Chưa đủ biên độ khớp", "lý do", "Cuốn hết biên độ")));
    }

    private static KbRuleProfile lateralRaiseProfile() {
        return new KbRuleProfile("DUMBBELL_LATERAL_RAISE", "Nâng tạ sang ngang", KbJoint.SHOULDER, KbRepPeak.MAX_ANGLE,
                80, 25, 15.0, false, true, 12, 3000, Map.of());
    }

    @Test
    void squatProfileFromKnowledgeBaseMatchesLegacyResultsOnCleanReps() {
        double[] kneeAngles = {170, 145, 115, 85, 115, 155, 170, 145, 115, 90, 120, 165};
        List<FrameKeypointsDto> frames = new ArrayList<>();
        for (int i = 0; i < kneeAngles.length; i++) {
            frames.add(squatFrame(i, kneeAngles[i], kneeAngles[i], 0.20, 0.20, 15.0));
        }

        List<RepResultDto> reps = engine.evaluate(request(frames), squatProfile());

        assertThat(reps).hasSize(2);
        assertThat(reps.get(0).peakFrameIndex()).isEqualTo(3);
        assertThat(reps.get(1).peakFrameIndex()).isEqualTo(9);
        assertThat(reps).allSatisfy(rep -> {
            assertThat(rep.depthOk()).isTrue();
            assertThat(rep.aiFlagged()).isFalse();
            assertThat(rep.faults()).isEmpty();
            assertThat(rep.summaryVi()).contains("đạt chuẩn");
        });
    }

    @Test
    void squatReportsShallowValgusAsymmetrySlowWithKnowledgeNamesAndMeasuredValues() {
        List<FrameKeypointsDto> frames = new ArrayList<>();
        for (int i = 0; i <= 40; i++) {
            double progress = 1.0 - Math.abs(i - 20) / 20.0;
            frames.add(squatFrame(i, 170.0 - progress * 60.0, 170.0 - progress * 44.0,
                    0.20 - progress * 0.08, 0.20, 20.0));
        }

        List<RepResultDto> reps = engine.evaluate(request(frames), squatProfile());

        assertThat(reps).hasSize(1);
        RepResultDto rep = reps.get(0);
        assertThat(rep.depthOk()).isFalse();
        assertThat(rep.kneeValgus()).isTrue();
        assertThat(rep.asymmetry()).isTrue();
        assertThat(rep.isSlow()).isTrue();
        assertThat(rep.faults()).extracting(RepFaultDto::errorType)
                .containsExactly("SHALLOW_DEPTH", "KNEE_VALGUS", "ASYMMETRY", "SLOW_TEMPO");

        RepFaultDto shallow = rep.faults().get(0);
        assertThat(shallow.nameVi()).isEqualTo("Xuống chưa đủ sâu");
        assertThat(shallow.fixVi()).isEqualTo("Hạ sâu hơn");
        assertThat(shallow.measuredValue()).isGreaterThan(100.0);
        assertThat(shallow.unit()).isEqualTo("°");
        assertThat(shallow.thresholdValue()).isEqualTo(100.0);

        RepFaultDto asym = rep.faults().get(2);
        assertThat(asym.nameVi()).isEqualTo("Lệch hai bên");
        assertThat(rep.summaryVi()).contains("Xuống chưa đủ sâu").contains("Chụm gối vào trong");
    }

    @Test
    void torsoLeanAboveExerciseLimitIsReportedAsBackRounding() {
        double[] kneeAngles = {170, 140, 110, 90, 110, 140, 170};
        List<FrameKeypointsDto> frames = new ArrayList<>();
        for (int i = 0; i < kneeAngles.length; i++) {
            frames.add(squatFrame(i, kneeAngles[i], kneeAngles[i], 0.20, 0.20, 60.0));
        }

        List<RepResultDto> reps = engine.evaluate(request(frames), squatProfile());

        assertThat(reps).hasSize(1);
        assertThat(reps.get(0).backRounding()).isTrue();
        RepFaultDto lean = reps.get(0).faults().stream()
                .filter(f -> f.errorType().equals("BACK_ROUNDING")).findFirst().orElseThrow();
        assertThat(lean.nameVi()).isEqualTo("Thân đổ về trước quá mức");
        assertThat(lean.measuredValue()).isBetween(59.0, 61.0);
        assertThat(lean.thresholdValue()).isEqualTo(48.0);
    }

    @Test
    void elbowCurlUsesElbowAngleAndFlagsPartialRep() {
        double[] elbow = {165, 130, 90, 55, 90, 140, 165, 130, 95, 72, 100, 160};
        List<FrameKeypointsDto> frames = new ArrayList<>();
        for (int i = 0; i < elbow.length; i++) {
            frames.add(armFrame(i, elbow[i]));
        }

        List<RepResultDto> reps = engine.evaluate(request(frames), curlProfile());

        assertThat(reps).hasSize(2);
        assertThat(reps.get(0).depthOk()).isTrue();
        assertThat(reps.get(0).faults()).isEmpty();
        assertThat(reps.get(1).depthOk()).isFalse();
        assertThat(reps.get(1).faults()).extracting(RepFaultDto::nameVi).containsExactly("Chưa đủ biên độ khớp");
        assertThat(reps.get(1).faults().get(0).measuredValue()).isBetween(71.0, 73.0);
    }

    @Test
    void maxAnglePeakExerciseScoresTopOfMovement() {
        double[] abduction = {15, 40, 70, 88, 60, 30, 15, 40, 65, 72, 45, 15};
        List<FrameKeypointsDto> frames = new ArrayList<>();
        for (int i = 0; i < abduction.length; i++) {
            frames.add(lateralRaiseFrame(i, abduction[i]));
        }

        List<RepResultDto> reps = engine.evaluate(request(frames), lateralRaiseProfile());

        assertThat(reps).hasSize(2);
        assertThat(reps.get(0).peakFrameIndex()).isEqualTo(3);
        assertThat(reps.get(0).depthOk()).isTrue();
        assertThat(reps.get(1).peakFrameIndex()).isEqualTo(9);
        assertThat(reps.get(1).depthOk()).isFalse();
        RepFaultDto shallow = reps.get(1).faults().get(0);
        assertThat(shallow.nameVi()).isEqualTo("Chưa đủ biên độ");
        assertThat(shallow.measuredValue()).isBetween(71.0, 73.0);
        assertThat(shallow.thresholdValue()).isEqualTo(80.0);
    }

    @Test
    void asymmetryIsIgnoredWhenExerciseDisablesTheCheck() {
        KbRuleProfile unilateral = new KbRuleProfile("FORWARD_LUNGE", "Lunge bước tới", KbJoint.KNEE,
                KbRepPeak.MIN_ANGLE, 100, 20, null, false, false, 10, 3400, Map.of());
        List<FrameKeypointsDto> frames = new ArrayList<>();
        double[] left = {170, 140, 110, 90, 110, 140, 170};
        double[] right = {170, 150, 130, 115, 130, 150, 170};
        for (int i = 0; i < left.length; i++) {
            frames.add(squatFrame(i, left[i], right[i], 0.20, 0.20, 10.0));
        }

        List<RepResultDto> reps = engine.evaluate(request(frames), unilateral);

        assertThat(reps).hasSize(1);
        assertThat(reps.get(0).asymmetry()).isFalse();
        assertThat(reps.get(0).kneeValgus()).isFalse();
        assertThat(reps.get(0).backRounding()).isFalse();
    }

    @Test
    void noMovementThrows422Msg02() {
        List<FrameKeypointsDto> frames = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            frames.add(squatFrame(i, 168 + (i % 2), 168 + (i % 2), 0.20, 0.20, 10.0));
        }

        assertThatThrownBy(() -> engine.evaluate(request(frames), squatProfile()))
                .isInstanceOf(GymAiException.class)
                .satisfies(ex -> {
                    GymAiException gymEx = (GymAiException) ex;
                    assertThat(gymEx.getErrorCode()).isEqualTo(ErrorCode.UNPROCESSABLE_ENTITY);
                    assertThat(gymEx.getMessage()).contains("MSG-02");
                });
    }

    @Test
    void missingPrimaryJointLandmarksThrows422() {
        List<FrameKeypointsDto> frames = new ArrayList<>();
        double[] kneeAngles = {170, 140, 110, 90, 110, 140, 170};
        for (int i = 0; i < kneeAngles.length; i++) {
            frames.add(squatFrame(i, kneeAngles[i], kneeAngles[i], 0.20, 0.20, 10.0));
        }

        assertThatThrownBy(() -> engine.evaluate(request(frames), curlProfile()))
                .isInstanceOf(GymAiException.class)
                .satisfies(ex -> assertThat(((GymAiException) ex).getErrorCode())
                        .isEqualTo(ErrorCode.UNPROCESSABLE_ENTITY));
    }

    @Test
    void storedFaultsRoundTripThroughCodec() {
        RepResultDto dto = new RepResultDto(2, false, false, false, false, 1500, false, true, 7,
                "Lần 2 cần lưu ý: Xuống chưa đủ sâu.",
                List.of(new RepFaultDto("SHALLOW_DEPTH", "Xuống chưa đủ sâu", 112.5, 100.0, "°", "Hạ sâu hơn")));
        RepResult entity = new RepResult();
        entity.setRepIndex(2);
        entity.setDurationMs(1500);
        entity.setAiFlagged(true);
        entity.setFaultsJson(RepFaultCodec.encode(dto));

        RepResultDto back = RepFaultCodec.toDto(entity);

        assertThat(back.peakFrameIndex()).isEqualTo(7);
        assertThat(back.summaryVi()).isEqualTo("Lần 2 cần lưu ý: Xuống chưa đủ sâu.");
        assertThat(back.faults()).hasSize(1);
        assertThat(back.faults().get(0).measuredValue()).isEqualTo(112.5);
    }

    @Test
    void legacyRowWithoutFaultsJsonStillBuildsSummary() {
        RepResult entity = new RepResult();
        entity.setRepIndex(1);
        entity.setDepthOk(true);
        entity.setDurationMs(1200);

        RepResultDto back = RepFaultCodec.toDto(entity);

        assertThat(back.faults()).isEmpty();
        assertThat(back.summaryVi()).contains("Rep 1");
    }

    private static AnalyzeVideoRequest request(List<FrameKeypointsDto> frames) {
        return new AnalyzeVideoRequest(null, "TEST", 10, frames.size(), frames);
    }

    private static FrameKeypointsDto squatFrame(
            int frameIndex, double leftKneeDeg, double rightKneeDeg,
            double kneeWidth, double ankleWidth, double torsoLeanDeg
    ) {
        double centerX = 0.50;
        double kneeY = 0.75;
        double ankleY = 0.95;
        double leftKneeX = centerX - kneeWidth / 2.0;
        double rightKneeX = centerX + kneeWidth / 2.0;

        double lRad = Math.toRadians(leftKneeDeg);
        double leftHipX = leftKneeX - 0.20 * Math.sin(lRad);
        double leftHipY = kneeY + 0.20 * Math.cos(lRad);
        double rRad = Math.toRadians(rightKneeDeg);
        double rightHipX = rightKneeX + 0.20 * Math.sin(rRad);
        double rightHipY = kneeY + 0.20 * Math.cos(rRad);

        double lean = Math.toRadians(torsoLeanDeg);
        return new FrameKeypointsDto(frameIndex, List.of(
                kp(11, leftHipX + 0.25 * Math.sin(lean), leftHipY - 0.25 * Math.cos(lean)),
                kp(12, rightHipX + 0.25 * Math.sin(lean), rightHipY - 0.25 * Math.cos(lean)),
                kp(23, leftHipX, leftHipY),
                kp(24, rightHipX, rightHipY),
                kp(25, leftKneeX, kneeY),
                kp(26, rightKneeX, kneeY),
                kp(27, centerX - ankleWidth / 2.0, ankleY),
                kp(28, centerX + ankleWidth / 2.0, ankleY)
        ));
    }

    /** Cánh tay trên thẳng đứng, đặt cổ tay sao cho góc vai - khuỷu - cổ tay đúng bằng elbowDeg. */
    private static FrameKeypointsDto armFrame(int frameIndex, double elbowDeg) {
        double rad = Math.toRadians(elbowDeg);
        double lsx = 0.45, rsx = 0.55, sy = 0.30, ey = 0.50;
        return new FrameKeypointsDto(frameIndex, List.of(
                kp(11, lsx, sy),
                kp(12, rsx, sy),
                kp(13, lsx, ey),
                kp(14, rsx, ey),
                kp(15, lsx + 0.18 * Math.sin(rad), ey - 0.18 * Math.cos(rad)),
                kp(16, rsx - 0.18 * Math.sin(rad), ey - 0.18 * Math.cos(rad)),
                kp(23, lsx, 0.70),
                kp(24, rsx, 0.70)
        ));
    }

    /** Thân thẳng đứng, đặt khuỷu sao cho góc hông - vai - khuỷu đúng bằng abductionDeg. */
    private static FrameKeypointsDto lateralRaiseFrame(int frameIndex, double abductionDeg) {
        double rad = Math.toRadians(abductionDeg);
        double lsx = 0.45, rsx = 0.55, sy = 0.30;
        return new FrameKeypointsDto(frameIndex, List.of(
                kp(11, lsx, sy),
                kp(12, rsx, sy),
                kp(13, lsx - 0.20 * Math.sin(rad), sy + 0.20 * Math.cos(rad)),
                kp(14, rsx + 0.20 * Math.sin(rad), sy + 0.20 * Math.cos(rad)),
                kp(23, lsx, 0.60),
                kp(24, rsx, 0.60)
        ));
    }

    private static KeypointDto kp(int index, double x, double y) {
        return new KeypointDto(index, "kp" + index, x, y, 0.0, 0.95);
    }
}
