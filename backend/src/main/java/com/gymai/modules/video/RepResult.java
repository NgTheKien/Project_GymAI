package com.gymai.modules.video;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "rep_results")
public class RepResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "video_analysis_id", nullable = false)
    private Long videoAnalysisId;

    @Column(name = "rep_index", nullable = false)
    private int repIndex;

    @Column(name = "depth_ok", nullable = false)
    private boolean depthOk;

    @Column(name = "knee_valgus", nullable = false)
    private boolean kneeValgus;

    @Column(name = "back_rounding", nullable = false)
    private boolean backRounding;

    @Column(name = "asymmetry", nullable = false)
    private boolean asymmetry;

    @Column(name = "duration_ms", nullable = false)
    private int durationMs;

    @Column(name = "is_slow", nullable = false)
    private boolean isSlow;

    @Column(name = "ai_flagged", nullable = false)
    private boolean aiFlagged;

    /** JSON: tóm tắt, khung hình đỉnh lỗi và danh sách lỗi chi tiết (xem RepFaultCodec). */
    @Column(name = "faults_json", columnDefinition = "text")
    private String faultsJson;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getVideoAnalysisId() {
        return videoAnalysisId;
    }

    public void setVideoAnalysisId(Long videoAnalysisId) {
        this.videoAnalysisId = videoAnalysisId;
    }

    public int getRepIndex() {
        return repIndex;
    }

    public void setRepIndex(int repIndex) {
        this.repIndex = repIndex;
    }

    public boolean isDepthOk() {
        return depthOk;
    }

    public void setDepthOk(boolean depthOk) {
        this.depthOk = depthOk;
    }

    public boolean isKneeValgus() {
        return kneeValgus;
    }

    public void setKneeValgus(boolean kneeValgus) {
        this.kneeValgus = kneeValgus;
    }

    public boolean isBackRounding() {
        return backRounding;
    }

    public void setBackRounding(boolean backRounding) {
        this.backRounding = backRounding;
    }

    public boolean isAsymmetry() {
        return asymmetry;
    }

    public void setAsymmetry(boolean asymmetry) {
        this.asymmetry = asymmetry;
    }

    public int getDurationMs() {
        return durationMs;
    }

    public void setDurationMs(int durationMs) {
        this.durationMs = durationMs;
    }

    public boolean isSlow() {
        return isSlow;
    }

    public void setSlow(boolean slow) {
        isSlow = slow;
    }

    public boolean isAiFlagged() {
        return aiFlagged;
    }

    public void setAiFlagged(boolean aiFlagged) {
        this.aiFlagged = aiFlagged;
    }

    public String getFaultsJson() {
        return faultsJson;
    }

    public void setFaultsJson(String faultsJson) {
        this.faultsJson = faultsJson;
    }
}
