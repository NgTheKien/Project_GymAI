package com.gymai.modules.review;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "pose_session_metrics")
public class PoseSessionMetric {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "member_id", nullable = false)
    private Long memberId;

    @Column(name = "exercise_name", nullable = false, length = 120)
    private String exerciseName;

    @Column(name = "session_date", nullable = false)
    private LocalDate sessionDate;

    @Column(name = "min_angle_deg", nullable = false, precision = 5, scale = 1)
    private BigDecimal minAngleDeg;

    @Column(name = "max_angle_deg", nullable = false, precision = 5, scale = 1)
    private BigDecimal maxAngleDeg;

    @Column(name = "rep_count", nullable = false)
    private int repCount;

    @Column(name = "faulty_reps", nullable = false)
    private int faultyReps;

    @Column(name = "fault_codes", length = 255)
    private String faultCodes;

    @Column(name = "overall_score", nullable = false)
    private int overallScore;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected PoseSessionMetric() {}

    public PoseSessionMetric(
            Long memberId,
            String exerciseName,
            LocalDate sessionDate,
            BigDecimal minAngleDeg,
            BigDecimal maxAngleDeg,
            int repCount,
            int faultyReps,
            String faultCodes,
            int overallScore
    ) {
        this.memberId = memberId;
        this.exerciseName = exerciseName;
        this.sessionDate = sessionDate;
        this.minAngleDeg = minAngleDeg;
        this.maxAngleDeg = maxAngleDeg;
        this.repCount = repCount;
        this.faultyReps = faultyReps;
        this.faultCodes = faultCodes;
        this.overallScore = overallScore;
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getMemberId() { return memberId; }
    public String getExerciseName() { return exerciseName; }
    public LocalDate getSessionDate() { return sessionDate; }
    public BigDecimal getMinAngleDeg() { return minAngleDeg; }
    public BigDecimal getMaxAngleDeg() { return maxAngleDeg; }
    public int getRepCount() { return repCount; }
    public int getFaultyReps() { return faultyReps; }
    public String getFaultCodes() { return faultCodes; }
    public int getOverallScore() { return overallScore; }
    public Instant getCreatedAt() { return createdAt; }
}
