package com.gymai.modules.review;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "pose_blind_votes")
public class PoseBlindVote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "clip_id", nullable = false)
    private Long clipId;

    @Column(name = "trainer_id", nullable = false)
    private Long trainerId;

    @Column(name = "label_code", nullable = false, length = 40)
    private String labelCode;

    @Column(name = "confidence_pct", nullable = false)
    private int confidencePct;

    @Column(name = "comment", length = 255)
    private String comment;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected PoseBlindVote() {}

    public PoseBlindVote(Long clipId, Long trainerId, String labelCode, int confidencePct, String comment) {
        this.clipId = clipId;
        this.trainerId = trainerId;
        this.labelCode = labelCode;
        this.confidencePct = confidencePct;
        this.comment = comment;
        this.createdAt = Instant.now();
    }

    public void updateVote(String labelCode, int confidencePct, String comment) {
        this.labelCode = labelCode;
        this.confidencePct = confidencePct;
        this.comment = comment;
    }

    public Long getId() { return id; }
    public Long getClipId() { return clipId; }
    public Long getTrainerId() { return trainerId; }
    public String getLabelCode() { return labelCode; }
    public int getConfidencePct() { return confidencePct; }
    public String getComment() { return comment; }
    public Instant getCreatedAt() { return createdAt; }
}
