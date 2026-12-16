package com.gymai.modules.video;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "video_analyses")
public class VideoAnalysis {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "member_id", nullable = false)
    private Long memberId;

    /** Bộ hiển thị khung xương (SQUAT / BENCH_PRESS / DEADLIFT). Bài cụ thể nằm ở exerciseCode. */
    @Enumerated(EnumType.STRING)
    @Column(name = "exercise", nullable = false)
    private ExerciseType exercise;

    @Column(name = "exercise_code")
    private String exerciseCode;

    @Column(name = "exercise_name_vi")
    private String exerciseNameVi;

    @Column(name = "fps", nullable = false)
    private int fps;

    @Column(name = "frame_count", nullable = false)
    private int frameCount;

    @Column(name = "keypoints_json", nullable = false, columnDefinition = "longtext")
    private String keypointsJson;

    @Column(name = "rep_count", nullable = false)
    private int repCount;

    @Column(name = "ai_feedback", columnDefinition = "text")
    private String aiFeedback;

    @Column(name = "final_feedback", columnDefinition = "text")
    private String finalFeedback;

    @Column(name = "in_eval_set", nullable = false)
    private boolean inEvalSet;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private ReviewStatus status;

    @Column(name = "reviewed_by")
    private Long reviewedBy;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getMemberId() {
        return memberId;
    }

    public void setMemberId(Long memberId) {
        this.memberId = memberId;
    }

    public ExerciseType getExercise() {
        return exercise;
    }

    public void setExercise(ExerciseType exercise) {
        this.exercise = exercise;
    }

    public String getExerciseCode() {
        return exerciseCode;
    }

    public void setExerciseCode(String exerciseCode) {
        this.exerciseCode = exerciseCode;
    }

    public String getExerciseNameVi() {
        return exerciseNameVi;
    }

    public void setExerciseNameVi(String exerciseNameVi) {
        this.exerciseNameVi = exerciseNameVi;
    }

    public int getFps() {
        return fps;
    }

    public void setFps(int fps) {
        this.fps = fps;
    }

    public int getFrameCount() {
        return frameCount;
    }

    public void setFrameCount(int frameCount) {
        this.frameCount = frameCount;
    }

    public String getKeypointsJson() {
        return keypointsJson;
    }

    public void setKeypointsJson(String keypointsJson) {
        this.keypointsJson = keypointsJson;
    }

    public int getRepCount() {
        return repCount;
    }

    public void setRepCount(int repCount) {
        this.repCount = repCount;
    }

    public String getAiFeedback() {
        return aiFeedback;
    }

    public void setAiFeedback(String aiFeedback) {
        this.aiFeedback = aiFeedback;
    }

    public String getFinalFeedback() {
        return finalFeedback;
    }

    public void setFinalFeedback(String finalFeedback) {
        this.finalFeedback = finalFeedback;
    }

    public boolean isInEvalSet() {
        return inEvalSet;
    }

    public void setInEvalSet(boolean inEvalSet) {
        this.inEvalSet = inEvalSet;
    }

    public ReviewStatus getStatus() {
        return status;
    }

    public void setStatus(ReviewStatus status) {
        this.status = status;
    }

    public Long getReviewedBy() {
        return reviewedBy;
    }

    public void setReviewedBy(Long reviewedBy) {
        this.reviewedBy = reviewedBy;
    }

    public Instant getReviewedAt() {
        return reviewedAt;
    }

    public void setReviewedAt(Instant reviewedAt) {
        this.reviewedAt = reviewedAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
