package com.gymai.modules.posture;

import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.posture.PostureDtos.KeypointDto;
import com.gymai.modules.posture.PostureDtos.PostureFinding;
import com.gymai.modules.posture.PostureDtos.PostureRatios;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class PostureRuleEngine {

    private static final String MSG_02_INVALID_SKELETON =
            "MSG-02: Không thể nhận diện khung xương từ video/ảnh. Vui lòng kiểm tra lại góc quay.";

    private static final double MIN_VISIBILITY = 0.4;
    private static final double EPSILON = 1e-6;

    private static final int LEFT_EAR = 7;
    private static final int RIGHT_EAR = 8;
    private static final int LEFT_SHOULDER = 11;
    private static final int RIGHT_SHOULDER = 12;
    private static final int LEFT_ELBOW = 13;
    private static final int RIGHT_ELBOW = 14;
    private static final int LEFT_WRIST = 15;
    private static final int RIGHT_WRIST = 16;
    private static final int LEFT_HIP = 23;
    private static final int RIGHT_HIP = 24;
    private static final int LEFT_KNEE = 25;
    private static final int RIGHT_KNEE = 26;
    private static final int LEFT_ANKLE = 27;
    private static final int RIGHT_ANKLE = 28;

    private static final double UNEVEN_SHOULDER_THRESHOLD = 3.5;
    private static final double UNEVEN_SHOULDER_MODERATE = 6.0;
    private static final double FORWARD_HEAD_THRESHOLD = 0.06;
    private static final double FORWARD_HEAD_MODERATE = 0.10;
    private static final double ROUNDED_SHOULDER_THRESHOLD = 0.055;
    private static final double ROUNDED_SHOULDER_MODERATE = 0.09;

    public record PostureEvaluation(PostureRatios ratios, List<PostureFinding> findings) {
    }

    public PostureEvaluation evaluate(PostureViewType viewType, List<KeypointDto> keypoints) {
        if (viewType == null || keypoints == null || keypoints.isEmpty()) {
            throw new GymAiException(ErrorCode.UNPROCESSABLE_ENTITY, MSG_02_INVALID_SKELETON);
        }

        Map<Integer, KeypointDto> visible = new HashMap<>();
        for (KeypointDto kp : keypoints) {
            if (kp != null && kp.visibility() != null && kp.visibility() >= MIN_VISIBILITY) {
                visible.put(kp.index(), kp);
            }
        }

        validateRequiredLandmarks(viewType, visible);

        double shoulderToHip = computeShoulderToHipRatio(visible);
        double armToTorso = computeArmToTorsoRatio(visible);
        double thighToShin = computeThighToShinRatio(visible);
        double rawShoulderTiltDeg = computeShoulderTiltDeg(viewType, visible);
        double rawHeadForwardOffset = computeHeadForwardOffset(viewType, visible);
        double rawShoulderProtraction = computeShoulderProtraction(viewType, visible);

        PostureRatios ratios = new PostureRatios(
                round2(shoulderToHip),
                round2(armToTorso),
                round2(thighToShin),
                round2(rawShoulderTiltDeg),
                round2(rawHeadForwardOffset),
                round2(rawShoulderProtraction)
        );

        List<PostureFinding> findings = new ArrayList<>();
        if (viewType == PostureViewType.FRONT && rawShoulderTiltDeg > UNEVEN_SHOULDER_THRESHOLD) {
            String severity = rawShoulderTiltDeg > UNEVEN_SHOULDER_MODERATE ? "MODERATE" : "MILD";
            double measured = round2(rawShoulderTiltDeg);
            findings.add(new PostureFinding(
                    "UNEVEN_SHOULDER",
                    "Lệch vai",
                    severity,
                    measured,
                    UNEVEN_SHOULDER_THRESHOLD,
                    String.format(Locale.US, "Độ nghiêng vai đo được %.2f° vượt ngưỡng %.1f°.",
                            measured, UNEVEN_SHOULDER_THRESHOLD)
            ));
        }

        if (viewType == PostureViewType.SIDE) {
            if (rawHeadForwardOffset > FORWARD_HEAD_THRESHOLD) {
                String severity = rawHeadForwardOffset > FORWARD_HEAD_MODERATE ? "MODERATE" : "MILD";
                double measured = round3(rawHeadForwardOffset);
                findings.add(new PostureFinding(
                        "FORWARD_HEAD",
                        "Đầu nhô về trước",
                        severity,
                        measured,
                        FORWARD_HEAD_THRESHOLD,
                        String.format(Locale.US, "Độ lệch đầu-vai theo trục ngang đo được %.3f vượt ngưỡng %.2f.",
                                measured, FORWARD_HEAD_THRESHOLD)
                ));
            }
            if (rawShoulderProtraction > ROUNDED_SHOULDER_THRESHOLD) {
                String severity = rawShoulderProtraction > ROUNDED_SHOULDER_MODERATE ? "MODERATE" : "MILD";
                double measured = round3(rawShoulderProtraction);
                findings.add(new PostureFinding(
                        "ROUNDED_SHOULDER",
                        "Vai cuộn về trước",
                        severity,
                        measured,
                        ROUNDED_SHOULDER_THRESHOLD,
                        String.format(Locale.US, "Độ lệch vai-hông theo trục ngang đo được %.3f vượt ngưỡng %.3f.",
                                measured, ROUNDED_SHOULDER_THRESHOLD)
                ));
            }
        }

        return new PostureEvaluation(ratios, List.copyOf(findings));
    }

    private void validateRequiredLandmarks(PostureViewType viewType, Map<Integer, KeypointDto> visible) {
        if (viewType == PostureViewType.FRONT) {
            boolean hasCore = hasAll(visible, LEFT_SHOULDER, RIGHT_SHOULDER, LEFT_HIP, RIGHT_HIP);
            boolean hasArm = hasAll(visible, LEFT_ELBOW, LEFT_WRIST) || hasAll(visible, RIGHT_ELBOW, RIGHT_WRIST);
            boolean hasLeg = hasAll(visible, LEFT_KNEE, LEFT_ANKLE) || hasAll(visible, RIGHT_KNEE, RIGHT_ANKLE);
            if (!hasCore || !hasArm || !hasLeg) {
                throw new GymAiException(ErrorCode.UNPROCESSABLE_ENTITY, MSG_02_INVALID_SKELETON);
            }
            return;
        }

        boolean hasLeftSide = hasAll(visible, LEFT_EAR, LEFT_SHOULDER, LEFT_ELBOW, LEFT_WRIST, LEFT_HIP, LEFT_KNEE, LEFT_ANKLE);
        boolean hasRightSide = hasAll(visible, RIGHT_EAR, RIGHT_SHOULDER, RIGHT_ELBOW, RIGHT_WRIST, RIGHT_HIP, RIGHT_KNEE, RIGHT_ANKLE);
        if (!hasLeftSide && !hasRightSide) {
            throw new GymAiException(ErrorCode.UNPROCESSABLE_ENTITY, MSG_02_INVALID_SKELETON);
        }
    }

    private double computeShoulderToHipRatio(Map<Integer, KeypointDto> visible) {
        if (!hasAll(visible, LEFT_SHOULDER, RIGHT_SHOULDER, LEFT_HIP, RIGHT_HIP)) {
            return 0.0;
        }
        double shoulderWidth = distance(visible.get(LEFT_SHOULDER), visible.get(RIGHT_SHOULDER));
        double hipWidth = distance(visible.get(LEFT_HIP), visible.get(RIGHT_HIP));
        return safeDiv(shoulderWidth, hipWidth);
    }

    private double computeArmToTorsoRatio(Map<Integer, KeypointDto> visible) {
        List<Double> armLengths = new ArrayList<>();
        if (hasAll(visible, LEFT_SHOULDER, LEFT_ELBOW, LEFT_WRIST)) {
            armLengths.add(distance(visible.get(LEFT_SHOULDER), visible.get(LEFT_ELBOW))
                    + distance(visible.get(LEFT_ELBOW), visible.get(LEFT_WRIST)));
        }
        if (hasAll(visible, RIGHT_SHOULDER, RIGHT_ELBOW, RIGHT_WRIST)) {
            armLengths.add(distance(visible.get(RIGHT_SHOULDER), visible.get(RIGHT_ELBOW))
                    + distance(visible.get(RIGHT_ELBOW), visible.get(RIGHT_WRIST)));
        }

        List<Double> torsoLengths = new ArrayList<>();
        if (hasAll(visible, LEFT_SHOULDER, LEFT_HIP)) {
            torsoLengths.add(distance(visible.get(LEFT_SHOULDER), visible.get(LEFT_HIP)));
        }
        if (hasAll(visible, RIGHT_SHOULDER, RIGHT_HIP)) {
            torsoLengths.add(distance(visible.get(RIGHT_SHOULDER), visible.get(RIGHT_HIP)));
        }

        return safeDiv(average(armLengths), average(torsoLengths));
    }

    private double computeThighToShinRatio(Map<Integer, KeypointDto> visible) {
        List<Double> thighLengths = new ArrayList<>();
        List<Double> shinLengths = new ArrayList<>();
        if (hasAll(visible, LEFT_HIP, LEFT_KNEE, LEFT_ANKLE)) {
            thighLengths.add(distance(visible.get(LEFT_HIP), visible.get(LEFT_KNEE)));
            shinLengths.add(distance(visible.get(LEFT_KNEE), visible.get(LEFT_ANKLE)));
        }
        if (hasAll(visible, RIGHT_HIP, RIGHT_KNEE, RIGHT_ANKLE)) {
            thighLengths.add(distance(visible.get(RIGHT_HIP), visible.get(RIGHT_KNEE)));
            shinLengths.add(distance(visible.get(RIGHT_KNEE), visible.get(RIGHT_ANKLE)));
        }
        return safeDiv(average(thighLengths), average(shinLengths));
    }

    private double computeShoulderTiltDeg(PostureViewType viewType, Map<Integer, KeypointDto> visible) {
        if (viewType != PostureViewType.FRONT || !hasAll(visible, LEFT_SHOULDER, RIGHT_SHOULDER)) {
            return 0.0;
        }
        KeypointDto left = visible.get(LEFT_SHOULDER);
        KeypointDto right = visible.get(RIGHT_SHOULDER);
        double dx = Math.abs(left.x() - right.x());
        double dy = Math.abs(left.y() - right.y());
        if (dx < EPSILON && dy < EPSILON) {
            return 0.0;
        }
        return Math.toDegrees(Math.atan2(dy, dx));
    }

    private double computeHeadForwardOffset(PostureViewType viewType, Map<Integer, KeypointDto> visible) {
        if (viewType != PostureViewType.SIDE) {
            return 0.0;
        }
        List<Double> offsets = new ArrayList<>();
        if (hasAll(visible, LEFT_EAR, LEFT_SHOULDER)) {
            offsets.add(Math.abs(visible.get(LEFT_EAR).x() - visible.get(LEFT_SHOULDER).x()));
        }
        if (hasAll(visible, RIGHT_EAR, RIGHT_SHOULDER)) {
            offsets.add(Math.abs(visible.get(RIGHT_EAR).x() - visible.get(RIGHT_SHOULDER).x()));
        }
        return average(offsets);
    }

    private double computeShoulderProtraction(PostureViewType viewType, Map<Integer, KeypointDto> visible) {
        if (viewType != PostureViewType.SIDE) {
            return 0.0;
        }
        List<Double> offsets = new ArrayList<>();
        if (hasAll(visible, LEFT_SHOULDER, LEFT_HIP)) {
            offsets.add(Math.abs(visible.get(LEFT_SHOULDER).x() - visible.get(LEFT_HIP).x()));
        }
        if (hasAll(visible, RIGHT_SHOULDER, RIGHT_HIP)) {
            offsets.add(Math.abs(visible.get(RIGHT_SHOULDER).x() - visible.get(RIGHT_HIP).x()));
        }
        return average(offsets);
    }

    private boolean hasAll(Map<Integer, KeypointDto> visible, int... indices) {
        for (int index : indices) {
            if (!visible.containsKey(index)) {
                return false;
            }
        }
        return true;
    }

    private double distance(KeypointDto a, KeypointDto b) {
        double dx = a.x() - b.x();
        double dy = a.y() - b.y();
        return Math.hypot(dx, dy);
    }

    private double average(List<Double> values) {
        if (values.isEmpty()) {
            return 0.0;
        }
        double sum = 0.0;
        for (double v : values) {
            sum += v;
        }
        return sum / values.size();
    }

    private double safeDiv(double numerator, double denominator) {
        if (Math.abs(denominator) < EPSILON) {
            return 0.0;
        }
        return numerator / denominator;
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }

    private double round3(double value) {
        return Math.round(value * 1000.0) / 1000.0;
    }
}
