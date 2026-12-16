package com.gymai.modules.kb;

import com.gymai.modules.video.ExerciseType;

/**
 * Khớp chính dùng để chấm biên độ. Mỗi khớp là bộ 3 điểm MediaPipe Pose (A - B - C), góc đo tại B.
 */
public enum KbJoint {
    KNEE(23, 25, 27, 24, 26, 28, "Góc gối"),
    HIP(11, 23, 25, 12, 24, 26, "Góc hông"),
    ELBOW(11, 13, 15, 12, 14, 16, "Góc khuỷu"),
    SHOULDER(23, 11, 13, 24, 12, 14, "Góc vai"),
    ANKLE(25, 27, 31, 26, 28, 32, "Góc cổ chân");

    private final int leftA;
    private final int leftB;
    private final int leftC;
    private final int rightA;
    private final int rightB;
    private final int rightC;
    private final String labelVi;

    KbJoint(int leftA, int leftB, int leftC, int rightA, int rightB, int rightC, String labelVi) {
        this.leftA = leftA;
        this.leftB = leftB;
        this.leftC = leftC;
        this.rightA = rightA;
        this.rightB = rightB;
        this.rightC = rightC;
        this.labelVi = labelVi;
    }

    public int[] side(boolean left) {
        return left ? new int[]{leftA, leftB, leftC} : new int[]{rightA, rightB, rightC};
    }

    public String labelVi() {
        return labelVi;
    }

    /** Bộ hiển thị khung xương 2D và video mẫu gần nhất với khớp này. */
    public ExerciseType replayProfile() {
        return switch (this) {
            case KNEE, ANKLE -> ExerciseType.SQUAT;
            case HIP -> ExerciseType.DEADLIFT;
            case ELBOW, SHOULDER -> ExerciseType.BENCH_PRESS;
        };
    }
}
