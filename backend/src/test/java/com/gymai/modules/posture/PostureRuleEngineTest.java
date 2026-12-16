package com.gymai.modules.posture;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.posture.PostureDtos.KeypointDto;
import java.util.List;
import org.junit.jupiter.api.Test;

class PostureRuleEngineTest {

    private final PostureRuleEngine ruleEngine = new PostureRuleEngine();

    @Test
    void detectsUnevenShoulderOnFrontView() {
        List<KeypointDto> keypoints = List.of(
                kp(0, "nose", 0.50, 0.15),
                kp(7, "left_ear", 0.46, 0.15),
                kp(8, "right_ear", 0.54, 0.15),
                kp(11, "left_shoulder", 0.35, 0.25),
                kp(12, "right_shoulder", 0.65, 0.29), // dy=0.04, dx=0.30 -> atan2 ~ 7.59 deg (> 6.0 -> MODERATE)
                kp(13, "left_elbow", 0.30, 0.42),
                kp(14, "right_elbow", 0.70, 0.44),
                kp(15, "left_wrist", 0.28, 0.58),
                kp(16, "right_wrist", 0.72, 0.60),
                kp(23, "left_hip", 0.40, 0.55),
                kp(24, "right_hip", 0.60, 0.55),
                kp(25, "left_knee", 0.40, 0.75),
                kp(26, "right_knee", 0.60, 0.75),
                kp(27, "left_ankle", 0.40, 0.95),
                kp(28, "right_ankle", 0.60, 0.95)
        );

        PostureRuleEngine.PostureEvaluation result = ruleEngine.evaluate(PostureViewType.FRONT, keypoints);

        assertThat(result.ratios().shoulderToHipRatio()).isGreaterThan(1.4);
        assertThat(result.ratios().shoulderTiltDeg()).isGreaterThan(6.0);
        assertThat(result.findings())
                .hasSize(1)
                .first()
                .satisfies(finding -> {
                    assertThat(finding.code()).isEqualTo("UNEVEN_SHOULDER");
                    assertThat(finding.severity()).isEqualTo("MODERATE");
                    assertThat(finding.threshold()).isEqualTo(3.5);
                });
    }

    @Test
    void detectsForwardHeadAndRoundedShoulderOnSideView() {
        List<KeypointDto> keypoints = List.of(
                kp(0, "nose", 0.66, 0.16),
                kp(7, "left_ear", 0.62, 0.15),       // ear.x - shoulder.x = 0.08 (> 0.06 -> FORWARD_HEAD)
                kp(11, "left_shoulder", 0.54, 0.26), // shoulder.x - hip.x = 0.07 (> 0.055 -> ROUNDED_SHOULDER)
                kp(13, "left_elbow", 0.52, 0.43),
                kp(15, "left_wrist", 0.53, 0.58),
                kp(23, "left_hip", 0.47, 0.55),
                kp(25, "left_knee", 0.47, 0.75),
                kp(27, "left_ankle", 0.47, 0.95)
        );

        PostureRuleEngine.PostureEvaluation result = ruleEngine.evaluate(PostureViewType.SIDE, keypoints);

        assertThat(result.ratios().headForwardOffset()).isEqualTo(0.08);
        assertThat(result.ratios().shoulderProtraction()).isEqualTo(0.07);
        assertThat(result.findings())
                .extracting(PostureDtos.PostureFinding::code)
                .containsExactlyInAnyOrder("FORWARD_HEAD", "ROUNDED_SHOULDER");
    }

    @Test
    void returnsZeroFindingsForCleanFrontPosture() {
        List<KeypointDto> keypoints = List.of(
                kp(0, "nose", 0.50, 0.15),
                kp(7, "left_ear", 0.46, 0.15),
                kp(8, "right_ear", 0.54, 0.15),
                kp(11, "left_shoulder", 0.35, 0.26),
                kp(12, "right_shoulder", 0.65, 0.26),
                kp(13, "left_elbow", 0.32, 0.42),
                kp(14, "right_elbow", 0.68, 0.42),
                kp(15, "left_wrist", 0.30, 0.58),
                kp(16, "right_wrist", 0.70, 0.58),
                kp(23, "left_hip", 0.40, 0.55),
                kp(24, "right_hip", 0.60, 0.55),
                kp(25, "left_knee", 0.40, 0.75),
                kp(26, "right_knee", 0.60, 0.75),
                kp(27, "left_ankle", 0.40, 0.95),
                kp(28, "right_ankle", 0.60, 0.95)
        );

        PostureRuleEngine.PostureEvaluation result = ruleEngine.evaluate(PostureViewType.FRONT, keypoints);

        assertThat(result.ratios().shoulderTiltDeg()).isEqualTo(0.0);
        assertThat(result.findings()).isEmpty();
    }

    @Test
    void throws422Msg02WhenRequiredLandmarksMissingOrLowVisibility() {
        List<KeypointDto> incomplete = List.of(
                new KeypointDto(11, "left_shoulder", 0.35, 0.26, 0.0, 0.2),
                new KeypointDto(12, "right_shoulder", 0.65, 0.26, 0.0, 0.9)
        );

        assertThatThrownBy(() -> ruleEngine.evaluate(PostureViewType.FRONT, incomplete))
                .isInstanceOf(GymAiException.class)
                .satisfies(ex -> {
                    GymAiException gymEx = (GymAiException) ex;
                    assertThat(gymEx.getErrorCode()).isEqualTo(ErrorCode.UNPROCESSABLE_ENTITY);
                    assertThat(gymEx.getMessage()).contains("MSG-02");
                });
    }

    private KeypointDto kp(int index, String name, double x, double y) {
        return new KeypointDto(index, name, x, y, 0.0, 0.95);
    }
}
