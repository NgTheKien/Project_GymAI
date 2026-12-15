package com.gymai.modules.eval;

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
@Table(name = "video_labels")
public class VideoLabel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "video_analysis_id", nullable = false)
    private Long videoAnalysisId;

    @Column(name = "trainer_id", nullable = false)
    private Long trainerId;

    @Column(name = "rep_index", nullable = false)
    private int repIndex;

    @Enumerated(EnumType.STRING)
    @Column(name = "error_type", nullable = false)
    private VideoErrorType errorType;

    @Column(name = "is_error", nullable = false)
    private boolean error;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getVideoAnalysisId() { return videoAnalysisId; }
    public void setVideoAnalysisId(Long videoAnalysisId) { this.videoAnalysisId = videoAnalysisId; }
    public Long getTrainerId() { return trainerId; }
    public void setTrainerId(Long trainerId) { this.trainerId = trainerId; }
    public int getRepIndex() { return repIndex; }
    public void setRepIndex(int repIndex) { this.repIndex = repIndex; }
    public VideoErrorType getErrorType() { return errorType; }
    public void setErrorType(VideoErrorType errorType) { this.errorType = errorType; }
    public boolean isError() { return error; }
    public void setError(boolean error) { this.error = error; }
    public Instant getCreatedAt() { return createdAt; }
}
