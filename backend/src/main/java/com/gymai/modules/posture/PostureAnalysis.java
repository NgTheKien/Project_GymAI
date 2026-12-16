package com.gymai.modules.posture;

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
@Table(name = "posture_analyses")
public class PostureAnalysis {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "member_id", nullable = false)
    private Long memberId;

    @Enumerated(EnumType.STRING)
    @Column(name = "view_type", nullable = false)
    private PostureViewType viewType;

    @Column(name = "keypoints_json", nullable = false, columnDefinition = "json")
    private String keypointsJson;

    @Column(name = "ratios_json", nullable = false, columnDefinition = "json")
    private String ratiosJson;

    @Column(name = "findings_json", nullable = false, columnDefinition = "json")
    private String findingsJson;

    @Column(name = "ai_feedback", columnDefinition = "text")
    private String aiFeedback;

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

    public PostureViewType getViewType() {
        return viewType;
    }

    public void setViewType(PostureViewType viewType) {
        this.viewType = viewType;
    }

    public String getKeypointsJson() {
        return keypointsJson;
    }

    public void setKeypointsJson(String keypointsJson) {
        this.keypointsJson = keypointsJson;
    }

    public String getRatiosJson() {
        return ratiosJson;
    }

    public void setRatiosJson(String ratiosJson) {
        this.ratiosJson = ratiosJson;
    }

    public String getFindingsJson() {
        return findingsJson;
    }

    public void setFindingsJson(String findingsJson) {
        this.findingsJson = findingsJson;
    }

    public String getAiFeedback() {
        return aiFeedback;
    }

    public void setAiFeedback(String aiFeedback) {
        this.aiFeedback = aiFeedback;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
