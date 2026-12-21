package com.gymai.modules.video;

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
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.stereotype.Component;

/**
 * Rule Engine tổng quát: chấm mọi bài trong kho kiến thức dựa trên tham số khai báo
 * (khớp chính, chiều đo, góc chuẩn, các lỗi cần kiểm tra). Thêm bài mới chỉ cần thêm dữ liệu.
 *
 * Cách làm: tính góc khớp chính mỗi khung hình, đổi về "góc làm việc" sao cho điểm cuối lần lặp
 * luôn là đáy (MAX_ANGLE thì lấy 180 - góc), tìm các đáy để tách lần lặp, rồi kiểm tra từng lỗi tại lần lặp đó.
 */
@Component
public class KbVideoRuleEngine {

    static final String MSG_02_INVALID_SKELETON =
            "MSG-02: Không thể nhận diện khung xương từ video/ảnh. Vui lòng kiểm tra lại góc quay.";
    static final String MSG_NO_MOVEMENT =
            "MSG-02: Không phát hiện được lần lặp nào cho bài này. Vui lòng quay rõ khớp chính và thực hiện đủ biên độ.";

    public static final String SHALLOW_DEPTH = "SHALLOW_DEPTH";
    public static final String KNEE_VALGUS = "KNEE_VALGUS";
    public static final String BACK_ROUNDING = "BACK_ROUNDING";
    public static final String ASYMMETRY = "ASYMMETRY";
    public static final String SLOW_TEMPO = "SLOW_TEMPO";

    private static final double MIN_VISIBILITY = 0.4;
    private static final int MIN_VALID_FRAMES = 5;
    private static final double EPSILON = 1e-6;
    /** Một đáy hợp lệ phải xuống thấp hơn đỉnh ít nhất 35% tổng biên độ của cả video. */
    private static final double TROUGH_DEPTH_FRACTION = 0.35;

    private static final int LEFT_SHOULDER = 11;
    private static final int RIGHT_SHOULDER = 12;
    private static final int LEFT_HIP = 23;
    private static final int RIGHT_HIP = 24;
    private static final int LEFT_KNEE = 25;
    private static final int RIGHT_KNEE = 26;
    private static final int LEFT_ANKLE = 27;
    private static final int RIGHT_ANKLE = 28;

    private static final double KNEE_VALGUS_RATIO_THRESHOLD = 0.78;
    private static final double MIN_ANKLE_SPAN_FOR_VALGUS = 0.02;

    private static final Map<String, String> DEFAULT_NAMES = Map.of(
            SHALLOW_DEPTH, "Chưa đủ biên độ",
            KNEE_VALGUS, "Chụm gối vào trong",
            BACK_ROUNDING, "Thân nghiêng vượt ngưỡng",
            ASYMMETRY, "Lệch hai bên",
            SLOW_TEMPO, "Nhịp lặp chậm"
    );
    private static final String DEFAULT_FIX =
            "Giảm tạ, tập chậm có kiểm soát và nhờ PT kiểm tra lại kỹ thuật.";

    private record ValidFrame(
            int frameIndex,
            Map<Integer, KeypointDto> visible,
            double rawAngle,
            double work,
            Double leftAngle,
            Double rightAngle
    ) {
    }

    public VideoRuleEngine.AngleRange computePrimaryAngleRange(KbRuleProfile profile, List<FrameKeypointsDto> frames) {
        if (profile == null || frames == null || frames.isEmpty()) {
            return new VideoRuleEngine.AngleRange(0.0, 0.0);
        }
        List<FrameKeypointsDto> sorted = new ArrayList<>(frames);
        sorted.sort(Comparator.comparingInt(FrameKeypointsDto::frameIndex));
        List<ValidFrame> validFrames = extractValidFrames(profile, sorted);
        if (validFrames.isEmpty()) {
            return new VideoRuleEngine.AngleRange(0.0, 0.0);
        }
        double min = Double.POSITIVE_INFINITY;
        double max = Double.NEGATIVE_INFINITY;
        for (ValidFrame vf : validFrames) {
            min = Math.min(min, vf.rawAngle());
            max = Math.max(max, vf.rawAngle());
        }
        double clampedMin = round1(Math.max(0.0, Math.min(200.0, min)));
        double clampedMax = round1(Math.max(clampedMin, Math.min(200.0, max)));
        return new VideoRuleEngine.AngleRange(clampedMin, clampedMax);
    }

    public List<RepResultDto> evaluate(AnalyzeVideoRequest request, KbRuleProfile profile) {
        if (request == null || profile == null || request.frames() == null || request.fps() <= 0) {
            throw new GymAiException(ErrorCode.UNPROCESSABLE_ENTITY, MSG_02_INVALID_SKELETON);
        }

        List<FrameKeypointsDto> sortedFrames = new ArrayList<>(request.frames());
        sortedFrames.sort(Comparator.comparingInt(FrameKeypointsDto::frameIndex));

        List<ValidFrame> validFrames = extractValidFrames(profile, sortedFrames);
        if (validFrames.size() < MIN_VALID_FRAMES) {
            throw new GymAiException(ErrorCode.UNPROCESSABLE_ENTITY, MSG_02_INVALID_SKELETON);
        }

        List<Integer> troughs = detectTroughs(validFrames, request.fps(), profile.minRomDeg());
        if (troughs.isEmpty()) {
            throw new GymAiException(ErrorCode.UNPROCESSABLE_ENTITY, MSG_NO_MOVEMENT);
        }

        double workTarget = toWork(profile.repPeak(), profile.targetAngleDeg());
        List<RepResultDto> results = new ArrayList<>(troughs.size());
        for (int i = 0; i < troughs.size(); i++) {
            int troughPos = troughs.get(i);
            int leftBound = (i == 0) ? 0 : (troughs.get(i - 1) + troughPos) / 2;
            int rightBound = (i == troughs.size() - 1)
                    ? validFrames.size() - 1
                    : (troughPos + troughs.get(i + 1)) / 2;
            int startPos = findRepStart(validFrames, troughPos, leftBound);
            int endPos = findRepEnd(validFrames, troughPos, rightBound);

            ValidFrame trough = validFrames.get(troughPos);
            int frameSpan = Math.max(1, validFrames.get(endPos).frameIndex() - validFrames.get(startPos).frameIndex());
            int durationMs = Math.max(1, (int) Math.round(frameSpan * 1000.0 / request.fps()));

            List<RepFaultDto> faults = new ArrayList<>();

            boolean romOk = trough.work() <= workTarget + EPSILON;
            if (!romOk) {
                faults.add(fault(profile, SHALLOW_DEPTH, round1(trough.rawAngle()), profile.targetAngleDeg(), "°"));
            }

            boolean kneeValgus = false;
            if (profile.checkKneeValgus()) {
                Double ratio = kneeToAnkleRatio(trough.visible());
                kneeValgus = ratio != null && ratio < KNEE_VALGUS_RATIO_THRESHOLD;
                if (kneeValgus) {
                    faults.add(fault(profile, KNEE_VALGUS, round2(ratio), KNEE_VALGUS_RATIO_THRESHOLD, "tỉ lệ gối/cổ chân"));
                }
            }

            boolean backRounding = false;
            if (profile.torsoLeanMaxDeg() != null) {
                Double maxLean = maxTorsoLean(validFrames, startPos, endPos);
                backRounding = maxLean != null && maxLean > profile.torsoLeanMaxDeg();
                if (backRounding) {
                    faults.add(fault(profile, BACK_ROUNDING, round1(maxLean), profile.torsoLeanMaxDeg(), "°"));
                }
            }

            boolean asymmetry = false;
            if (profile.checkAsymmetry() && trough.leftAngle() != null && trough.rightAngle() != null) {
                double diff = Math.abs(trough.leftAngle() - trough.rightAngle());
                asymmetry = diff > profile.asymmetryMaxDiffDeg();
                if (asymmetry) {
                    faults.add(fault(profile, ASYMMETRY, round1(diff), profile.asymmetryMaxDiffDeg(), "°"));
                }
            }

            boolean isSlow = durationMs > profile.slowRepMs();
            if (isSlow) {
                faults.add(fault(profile, SLOW_TEMPO, (double) durationMs, (double) profile.slowRepMs(), "ms"));
            }

            boolean aiFlagged = !faults.isEmpty();
            int repIndex = i + 1;
            results.add(new RepResultDto(
                    repIndex,
                    romOk,
                    kneeValgus,
                    backRounding,
                    asymmetry,
                    durationMs,
                    isSlow,
                    aiFlagged,
                    trough.frameIndex(),
                    buildSummaryVi(repIndex, durationMs, faults),
                    List.copyOf(faults)
            ));
        }
        return List.copyOf(results);
    }

    public static String buildSummaryVi(int repIndex, int durationMs, List<RepFaultDto> faults) {
        if (faults == null || faults.isEmpty()) {
            return String.format(Locale.US, "Lần %d đạt chuẩn kỹ thuật (%.1fs).", repIndex, durationMs / 1000.0);
        }
        List<String> names = faults.stream().map(RepFaultDto::nameVi).toList();
        return String.format(Locale.US, "Lần %d cần lưu ý: %s.", repIndex, String.join(", ", names));
    }

    private RepFaultDto fault(KbRuleProfile profile, String errorType, Double measured, Double threshold, String unit) {
        FaultKnowledge knowledge = profile.faultsByErrorType() == null ? null : profile.faultsByErrorType().get(errorType);
        String name = knowledge != null ? knowledge.nameVi() : DEFAULT_NAMES.getOrDefault(errorType, errorType);
        String fix = knowledge != null ? knowledge.fixVi() : DEFAULT_FIX;
        return new RepFaultDto(errorType, name, measured, threshold, unit, fix);
    }

    private List<ValidFrame> extractValidFrames(KbRuleProfile profile, List<FrameKeypointsDto> frames) {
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
            Double left = sideAngle(profile.joint(), visible, true);
            Double right = sideAngle(profile.joint(), visible, false);
            if (left == null && right == null) {
                continue;
            }
            double raw = (left != null && right != null) ? (left + right) / 2.0 : (left != null ? left : right);
            valid.add(new ValidFrame(frame.frameIndex(), visible, raw, toWork(profile.repPeak(), raw), left, right));
        }
        return valid;
    }

    private static double toWork(KbRepPeak peak, double rawAngle) {
        return peak == KbRepPeak.MAX_ANGLE ? 180.0 - rawAngle : rawAngle;
    }

    private Double sideAngle(KbJoint joint, Map<Integer, KeypointDto> visible, boolean left) {
        int[] idx = joint.side(left);
        KeypointDto a = visible.get(idx[0]);
        KeypointDto b = visible.get(idx[1]);
        KeypointDto c = visible.get(idx[2]);
        if (a == null || b == null || c == null) {
            return null;
        }
        return jointAngleDeg(a, b, c);
    }

    private List<Integer> detectTroughs(List<ValidFrame> frames, int fps, double minRomDeg) {
        int n = frames.size();
        double min = Double.MAX_VALUE;
        double max = -Double.MAX_VALUE;
        int minPos = -1;
        for (int k = 0; k < n; k++) {
            double w = frames.get(k).work();
            if (w < min) {
                min = w;
                minPos = k;
            }
            if (w > max) {
                max = w;
            }
        }
        double range = max - min;
        if (range < minRomDeg) {
            return List.of();
        }
        double threshold = max - TROUGH_DEPTH_FRACTION * range;

        List<Integer> candidates = new ArrayList<>();
        int i = 1;
        while (i < n - 1) {
            double curr = frames.get(i).work();
            if (curr < threshold) {
                int j = i;
                while (j + 1 < n - 1 && Math.abs(frames.get(j + 1).work() - curr) < 0.25) {
                    j++;
                }
                double prev = frames.get(i - 1).work();
                double next = frames.get(j + 1).work();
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
            int last = merged.get(merged.size() - 1);
            int gap = frames.get(candidate).frameIndex() - frames.get(last).frameIndex();
            if (gap < minSpacingFrames) {
                if (frames.get(candidate).work() < frames.get(last).work()) {
                    merged.set(merged.size() - 1, candidate);
                }
            } else {
                merged.add(candidate);
            }
        }
        if (!merged.isEmpty()) {
            return merged;
        }
        if (minPos > 0 && minPos < n - 1) {
            return List.of(minPos);
        }
        return List.of();
    }

    private int findRepStart(List<ValidFrame> frames, int troughPos, int leftBound) {
        int pos = troughPos;
        while (pos > leftBound && frames.get(pos - 1).work() >= frames.get(pos).work() - 0.5) {
            pos--;
        }
        return pos;
    }

    private int findRepEnd(List<ValidFrame> frames, int troughPos, int rightBound) {
        int pos = troughPos;
        while (pos < rightBound && frames.get(pos + 1).work() >= frames.get(pos).work() - 0.5) {
            pos++;
        }
        return pos;
    }

    private Double kneeToAnkleRatio(Map<Integer, KeypointDto> visible) {
        KeypointDto lk = visible.get(LEFT_KNEE);
        KeypointDto rk = visible.get(RIGHT_KNEE);
        KeypointDto la = visible.get(LEFT_ANKLE);
        KeypointDto ra = visible.get(RIGHT_ANKLE);
        if (lk == null || rk == null || la == null || ra == null) {
            return null;
        }
        double kneeSpan = Math.abs(lk.x() - rk.x());
        double ankleSpan = Math.abs(la.x() - ra.x());
        if (ankleSpan < MIN_ANKLE_SPAN_FOR_VALGUS) {
            return null;
        }
        return kneeSpan / ankleSpan;
    }

    private Double maxTorsoLean(List<ValidFrame> frames, int startPos, int endPos) {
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

    private static double jointAngleDeg(KeypointDto a, KeypointDto b, KeypointDto c) {
        double v1x = a.x() - b.x();
        double v1y = a.y() - b.y();
        double v2x = c.x() - b.x();
        double v2y = c.y() - b.y();
        double mag1 = Math.hypot(v1x, v1y);
        double mag2 = Math.hypot(v2x, v2y);
        if (mag1 < EPSILON || mag2 < EPSILON) {
            return 180.0;
        }
        double cos = (v1x * v2x + v1y * v2y) / (mag1 * mag2);
        cos = Math.max(-1.0, Math.min(1.0, cos));
        return Math.toDegrees(Math.acos(cos));
    }

    private static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private static double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
