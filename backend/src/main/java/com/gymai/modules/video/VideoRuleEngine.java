package com.gymai.modules.video;

import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.posture.PostureDtos.KeypointDto;
import com.gymai.modules.video.VideoDtos.AnalyzeVideoRequest;
import com.gymai.modules.video.VideoDtos.FrameKeypointsDto;
import com.gymai.modules.video.VideoDtos.RepFaultDto;
import com.gymai.modules.video.VideoDtos.RepResultDto;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class VideoRuleEngine {

    private static final String MSG_02_INVALID_SKELETON =
            "MSG-02: Không thể nhận diện khung xương từ video/ảnh. Vui lòng kiểm tra lại góc quay.";

    private static final double MIN_VISIBILITY = 0.4;
    private static final int MIN_VALID_FRAMES = 5;
    private static final double EPSILON = 1e-6;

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

    private static final double TROUGH_THRESHOLD_DEG = 130.0;
    private static final double FALLBACK_MIN_ROM_DEG = 20.0;
    private static final double FALLBACK_MAX_MIN_ANGLE_DEG = 155.0;

    private static final double SQUAT_DEPTH_MAX_DEG = 100.0;
    private static final double BENCH_DEPTH_MAX_DEG = 95.0;
    private static final double DEADLIFT_DEPTH_MAX_DEG = 115.0;

    private static final double KNEE_VALGUS_RATIO_THRESHOLD = 0.78;
    private static final double MIN_ANKLE_SPAN_FOR_VALGUS = 0.02;
    private static final double SQUAT_BACK_ROUNDING_MAX_DEG = 48.0;
    private static final double DEADLIFT_BACK_ROUNDING_MAX_DEG = 68.0;
    private static final double ASYMMETRY_MAX_DIFF_DEG = 10.0;
    private static final int SLOW_REP_MS_THRESHOLD = 3400;

    private record ValidFrame(
            int frameIndex,
            Map<Integer, KeypointDto> visible,
            double primaryAngle,
            Double leftAngle,
            Double rightAngle
    ) {
    }

    public record AngleRange(double minAngleDeg, double maxAngleDeg) {
    }

    public AngleRange computePrimaryAngleRange(ExerciseType exercise, List<FrameKeypointsDto> frames) {
        if (exercise == null || frames == null || frames.isEmpty()) {
            return new AngleRange(0.0, 0.0);
        }
        List<FrameKeypointsDto> sorted = new ArrayList<>(frames);
        sorted.sort(Comparator.comparingInt(FrameKeypointsDto::frameIndex));
        List<ValidFrame> validFrames = extractValidFrames(exercise, sorted);
        if (validFrames.isEmpty()) {
            return new AngleRange(0.0, 0.0);
        }
        double min = Double.POSITIVE_INFINITY;
        double max = Double.NEGATIVE_INFINITY;
        for (ValidFrame vf : validFrames) {
            min = Math.min(min, vf.primaryAngle());
            max = Math.max(max, vf.primaryAngle());
        }
        double clampedMin = Math.round(Math.max(0.0, Math.min(200.0, min)) * 10.0) / 10.0;
        double clampedMax = Math.round(Math.max(clampedMin, Math.min(200.0, max)) * 10.0) / 10.0;
        return new AngleRange(clampedMin, clampedMax);
    }

    public List<RepResultDto> evaluate(AnalyzeVideoRequest request) {
        if (request == null || request.exercise() == null || request.frames() == null || request.fps() <= 0) {
            throw new GymAiException(ErrorCode.UNPROCESSABLE_ENTITY, MSG_02_INVALID_SKELETON);
        }

        List<FrameKeypointsDto> sortedFrames = new ArrayList<>(request.frames());
        sortedFrames.sort(Comparator.comparingInt(FrameKeypointsDto::frameIndex));

        List<ValidFrame> validFrames = extractValidFrames(request.exercise(), sortedFrames);
        if (validFrames.size() < MIN_VALID_FRAMES) {
            throw new GymAiException(ErrorCode.UNPROCESSABLE_ENTITY, MSG_02_INVALID_SKELETON);
        }

        List<Integer> troughIndices = detectTroughs(validFrames, request.fps());
        if (troughIndices.isEmpty()) {
            throw new GymAiException(ErrorCode.UNPROCESSABLE_ENTITY, MSG_02_INVALID_SKELETON);
        }

        List<RepResultDto> results = new ArrayList<>(troughIndices.size());
        for (int i = 0; i < troughIndices.size(); i++) {
            int troughPos = troughIndices.get(i);
            int leftBound = (i == 0) ? 0 : (troughIndices.get(i - 1) + troughPos) / 2;
            int rightBound = (i == troughIndices.size() - 1)
                    ? validFrames.size() - 1
                    : (troughPos + troughIndices.get(i + 1)) / 2;

            int startPos = findRepStart(validFrames, troughPos, leftBound);
            int endPos = findRepEnd(validFrames, troughPos, rightBound);

            ValidFrame trough = validFrames.get(troughPos);
            int frameSpan = Math.max(1, validFrames.get(endPos).frameIndex() - validFrames.get(startPos).frameIndex());
            int durationMs = Math.max(1, (int) Math.round(frameSpan * 1000.0 / request.fps()));

            boolean depthOk = isDepthOk(request.exercise(), trough.primaryAngle());
            Double kneeRatio = request.exercise() == ExerciseType.BENCH_PRESS ? null : kneeToAnkleRatio(trough.visible());
            boolean kneeValgus = kneeRatio != null && kneeRatio < KNEE_VALGUS_RATIO_THRESHOLD;
            Double maxTorsoLean = request.exercise() == ExerciseType.BENCH_PRESS
                    ? null
                    : maxTorsoLeanDeg(validFrames, startPos, endPos);
            double backMax = (request.exercise() == ExerciseType.SQUAT)
                    ? SQUAT_BACK_ROUNDING_MAX_DEG
                    : DEADLIFT_BACK_ROUNDING_MAX_DEG;
            boolean backRounding = maxTorsoLean != null && maxTorsoLean > backMax;
            boolean asymmetry = isAsymmetry(trough.leftAngle(), trough.rightAngle());
            boolean isSlow = durationMs > SLOW_REP_MS_THRESHOLD;

            List<RepFaultDto> faults = new ArrayList<>();
            if (!depthOk) {
                faults.add(new RepFaultDto(
                        "SHALLOW_DEPTH",
                        "Chưa đủ độ sâu",
                        round1(trough.primaryAngle()),
                        depthMaxDeg(request.exercise()),
                        "°",
                        "Hạ sâu hơn tới ngưỡng chuẩn trước khi đẩy lên."
                ));
            }
            if (kneeValgus) {
                faults.add(new RepFaultDto(
                        "KNEE_VALGUS",
                        "Chụm gối vào trong",
                        round2(kneeRatio),
                        KNEE_VALGUS_RATIO_THRESHOLD,
                        "tỉ lệ gối/cổ chân",
                        "Đẩy đầu gối hướng theo mũi chân, siết cơ mông."
                ));
            }
            if (backRounding) {
                faults.add(new RepFaultDto(
                        "BACK_ROUNDING",
                        "Cong lưng",
                        round1(maxTorsoLean),
                        backMax,
                        "°",
                        "Giữ lưng trung lập, gồng core trước khi hạ hoặc kéo tạ."
                ));
            }
            if (asymmetry) {
                double diff = Math.abs(trough.leftAngle() - trough.rightAngle());
                faults.add(new RepFaultDto(
                        "ASYMMETRY",
                        "Lệch hai bên",
                        round1(diff),
                        ASYMMETRY_MAX_DIFF_DEG,
                        "°",
                        "Phân bổ lực đều hai bên và kiểm soát tốc độ hạ tạ."
                ));
            }
            if (isSlow) {
                faults.add(new RepFaultDto(
                        "SLOW_TEMPO",
                        "Nhịp rep chậm",
                        (double) durationMs,
                        (double) SLOW_REP_MS_THRESHOLD,
                        "ms",
                        "Giảm nhẹ mức tạ để giữ nhịp kiểm soát ổn định."
                ));
            }

            boolean aiFlagged = !faults.isEmpty();

            int repIndex = i + 1;
            String summaryVi = buildRepSummaryVi(repIndex, depthOk, kneeValgus, backRounding, asymmetry, durationMs, isSlow);

            results.add(new RepResultDto(
                    repIndex,
                    depthOk,
                    kneeValgus,
                    backRounding,
                    asymmetry,
                    durationMs,
                    isSlow,
                    aiFlagged,
                    trough.frameIndex(),
                    summaryVi,
                    List.copyOf(faults)
            ));
        }

        return List.copyOf(results);
    }

    public static String buildRepSummaryVi(
            int repIndex,
            boolean depthOk,
            boolean kneeValgus,
            boolean backRounding,
            boolean asymmetry,
            int durationMs,
            boolean isSlow
    ) {
        List<String> issues = new ArrayList<>();
        if (!depthOk) {
            issues.add("Chưa đủ độ sâu");
        }
        if (kneeValgus) {
            issues.add("Chụm gối (Knee Valgus)");
        }
        if (backRounding) {
            issues.add("Cong lưng (Back Rounding)");
        }
        if (asymmetry) {
            issues.add("Lệch hai bên (Asymmetry)");
        }
        if (isSlow) {
            issues.add(String.format(Locale.US, "Nhịp rep chậm (%.1fs > 3.4s)", durationMs / 1000.0));
        }
        if (issues.isEmpty()) {
            return String.format(Locale.US, "Rep %d đạt chuẩn kỹ thuật (%.1fs).", repIndex, durationMs / 1000.0);
        }
        return String.format(Locale.US, "Rep %d cần lưu ý: %s.", repIndex, String.join(", ", issues));
    }

    private List<ValidFrame> extractValidFrames(ExerciseType exercise, List<FrameKeypointsDto> frames) {
        List<ValidFrame> valid = new ArrayList<>();
        for (FrameKeypointsDto frame : frames) {
            if (frame == null || frame.keypoints() == null || frame.keypoints().isEmpty()) {
                continue;
            }
            Map<Integer, KeypointDto> visible = new HashMap<>();
            for (KeypointDto kp : frame.keypoints()) {
                if (kp != null && kp.visibility() != null && kp.visibility() >= MIN_VISIBILITY) {
                    visible.put(kp.index(), kp);
                }
            }
            if (!hasRequiredLandmarks(exercise, visible)) {
                continue;
            }
            Double leftAngle = computeSideAngle(exercise, visible, true);
            Double rightAngle = computeSideAngle(exercise, visible, false);
            if (leftAngle == null && rightAngle == null) {
                continue;
            }
            double primary = (leftAngle != null && rightAngle != null)
                    ? (leftAngle + rightAngle) / 2.0
                    : (leftAngle != null ? leftAngle : rightAngle);
            valid.add(new ValidFrame(frame.frameIndex(), visible, primary, leftAngle, rightAngle));
        }
        return valid;
    }

    private boolean hasRequiredLandmarks(ExerciseType exercise, Map<Integer, KeypointDto> visible) {
        if (exercise == ExerciseType.BENCH_PRESS) {
            boolean hasLeftArm = hasAll(visible, LEFT_SHOULDER, LEFT_ELBOW, LEFT_WRIST);
            boolean hasRightArm = hasAll(visible, RIGHT_SHOULDER, RIGHT_ELBOW, RIGHT_WRIST);
            return hasLeftArm || hasRightArm;
        }
        boolean hasLeftCore = hasAll(visible, LEFT_SHOULDER, LEFT_HIP, LEFT_KNEE, LEFT_ANKLE);
        boolean hasRightCore = hasAll(visible, RIGHT_SHOULDER, RIGHT_HIP, RIGHT_KNEE, RIGHT_ANKLE);
        return hasLeftCore || hasRightCore;
    }

    private Double computeSideAngle(ExerciseType exercise, Map<Integer, KeypointDto> visible, boolean left) {
        int shoulder = left ? LEFT_SHOULDER : RIGHT_SHOULDER;
        int elbow = left ? LEFT_ELBOW : RIGHT_ELBOW;
        int wrist = left ? LEFT_WRIST : RIGHT_WRIST;
        int hip = left ? LEFT_HIP : RIGHT_HIP;
        int knee = left ? LEFT_KNEE : RIGHT_KNEE;
        int ankle = left ? LEFT_ANKLE : RIGHT_ANKLE;

        return switch (exercise) {
            case SQUAT -> hasAll(visible, hip, knee, ankle)
                    ? jointAngleDeg(visible.get(hip), visible.get(knee), visible.get(ankle))
                    : null;
            case BENCH_PRESS -> hasAll(visible, shoulder, elbow, wrist)
                    ? jointAngleDeg(visible.get(shoulder), visible.get(elbow), visible.get(wrist))
                    : null;
            case DEADLIFT -> hasAll(visible, shoulder, hip, knee)
                    ? jointAngleDeg(visible.get(shoulder), visible.get(hip), visible.get(knee))
                    : null;
        };
    }

    private List<Integer> detectTroughs(List<ValidFrame> validFrames, int fps) {
        int n = validFrames.size();
        List<Integer> candidates = new ArrayList<>();

        int i = 1;
        while (i < n - 1) {
            double curr = validFrames.get(i).primaryAngle();
            if (curr < TROUGH_THRESHOLD_DEG) {
                int j = i;
                while (j + 1 < n - 1 && Math.abs(validFrames.get(j + 1).primaryAngle() - curr) < 0.25) {
                    j++;
                }
                double prev = validFrames.get(i - 1).primaryAngle();
                double next = validFrames.get(j + 1).primaryAngle();
                if (curr <= prev && curr <= next && (curr < prev || curr < next)) {
                    candidates.add((i + j) / 2);
                }
                i = j + 1;
            } else {
                i++;
            }
        }

        int minSpacingFrames = Math.max(2, (int) Math.round(fps * 0.35));
        List<Integer> merged = new ArrayList<>();
        for (int candidate : candidates) {
            if (merged.isEmpty()) {
                merged.add(candidate);
                continue;
            }
            int lastIdx = merged.get(merged.size() - 1);
            int frameGap = validFrames.get(candidate).frameIndex() - validFrames.get(lastIdx).frameIndex();
            if (frameGap < minSpacingFrames) {
                if (validFrames.get(candidate).primaryAngle() < validFrames.get(lastIdx).primaryAngle()) {
                    merged.set(merged.size() - 1, candidate);
                }
            } else {
                merged.add(candidate);
            }
        }

        if (!merged.isEmpty()) {
            return merged;
        }

        // Fallback: if movement has clear range of motion (shallow rep) without crossing 130°
        double minAngle = Double.MAX_VALUE;
        double maxAngle = Double.MIN_VALUE;
        int minPos = -1;
        for (int k = 0; k < n; k++) {
            double angle = validFrames.get(k).primaryAngle();
            if (angle < minAngle) {
                minAngle = angle;
                minPos = k;
            }
            if (angle > maxAngle) {
                maxAngle = angle;
            }
        }
        if (minPos > 0 && minPos < n - 1
                && (maxAngle - minAngle) >= FALLBACK_MIN_ROM_DEG
                && minAngle < FALLBACK_MAX_MIN_ANGLE_DEG) {
            return List.of(minPos);
        }
        return List.of();
    }

    private int findRepStart(List<ValidFrame> validFrames, int troughPos, int leftBound) {
        int pos = troughPos;
        while (pos > leftBound && validFrames.get(pos - 1).primaryAngle() >= validFrames.get(pos).primaryAngle() - 0.5) {
            pos--;
        }
        return pos;
    }

    private int findRepEnd(List<ValidFrame> validFrames, int troughPos, int rightBound) {
        int pos = troughPos;
        while (pos < rightBound && validFrames.get(pos + 1).primaryAngle() >= validFrames.get(pos).primaryAngle() - 0.5) {
            pos++;
        }
        return pos;
    }

    private double depthMaxDeg(ExerciseType exercise) {
        return switch (exercise) {
            case SQUAT -> SQUAT_DEPTH_MAX_DEG;
            case BENCH_PRESS -> BENCH_DEPTH_MAX_DEG;
            case DEADLIFT -> DEADLIFT_DEPTH_MAX_DEG;
        };
    }

    private boolean isDepthOk(ExerciseType exercise, double minAngle) {
        return minAngle <= depthMaxDeg(exercise);
    }

    private Double kneeToAnkleRatio(Map<Integer, KeypointDto> visible) {
        if (!hasAll(visible, LEFT_KNEE, RIGHT_KNEE, LEFT_ANKLE, RIGHT_ANKLE)) {
            return null;
        }
        double kneeSpan = Math.abs(visible.get(LEFT_KNEE).x() - visible.get(RIGHT_KNEE).x());
        double ankleSpan = Math.abs(visible.get(LEFT_ANKLE).x() - visible.get(RIGHT_ANKLE).x());
        if (ankleSpan < MIN_ANKLE_SPAN_FOR_VALGUS) {
            return null;
        }
        return kneeSpan / ankleSpan;
    }

    private Double maxTorsoLeanDeg(List<ValidFrame> frames, int startPos, int endPos) {
        Double max = null;
        for (int k = Math.max(0, startPos); k <= Math.min(frames.size() - 1, endPos); k++) {
            Double lean = torsoLeanDeg(frames.get(k).visible());
            if (lean != null && (max == null || lean > max)) {
                max = lean;
            }
        }
        return max;
    }

    private Double torsoLeanDeg(Map<Integer, KeypointDto> visible) {
        double[] shoulder = averagePoint(visible.get(LEFT_SHOULDER), visible.get(RIGHT_SHOULDER));
        double[] hip = averagePoint(visible.get(LEFT_HIP), visible.get(RIGHT_HIP));
        if (shoulder == null || hip == null) {
            return null;
        }
        double dx = Math.abs(shoulder[0] - hip[0]);
        double dy = hip[1] - shoulder[1];
        if (Math.hypot(dx, dy) < EPSILON) {
            return null;
        }
        return dy >= 0
                ? Math.toDegrees(Math.atan2(dx, Math.max(dy, EPSILON)))
                : 90.0 + Math.toDegrees(Math.atan2(-dy, Math.max(dx, EPSILON)));
    }

    private static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    private boolean isAsymmetry(Double leftAngle, Double rightAngle) {
        if (leftAngle == null || rightAngle == null) {
            return false;
        }
        return Math.abs(leftAngle - rightAngle) > ASYMMETRY_MAX_DIFF_DEG;
    }

    private double[] averagePoint(KeypointDto a, KeypointDto b) {
        if (a != null && b != null) {
            return new double[]{(a.x() + b.x()) / 2.0, (a.y() + b.y()) / 2.0};
        }
        if (a != null) {
            return new double[]{a.x(), a.y()};
        }
        if (b != null) {
            return new double[]{b.x(), b.y()};
        }
        return null;
    }

    private double jointAngleDeg(KeypointDto a, KeypointDto b, KeypointDto c) {
        double bax = a.x() - b.x();
        double bay = a.y() - b.y();
        double bcx = c.x() - b.x();
        double bcy = c.y() - b.y();
        double magBA = Math.hypot(bax, bay);
        double magBC = Math.hypot(bcx, bcy);
        if (magBA < EPSILON || magBC < EPSILON) {
            return 180.0;
        }
        double cos = (bax * bcx + bay * bcy) / (magBA * magBC);
        cos = Math.max(-1.0, Math.min(1.0, cos));
        return Math.toDegrees(Math.acos(cos));
    }

    private boolean hasAll(Map<Integer, KeypointDto> visible, int... indices) {
        for (int idx : indices) {
            if (!visible.containsKey(idx)) {
                return false;
            }
        }
        return true;
    }
}
