package com.gymai.modules.ai;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "ai_call_logs")
public class AiCallLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "feature", nullable = false, length = 48)
    private String feature;

    @Column(name = "model", nullable = false, length = 64)
    private String model;

    @Column(name = "latency_ms", nullable = false)
    private int latencyMs;

    @Column(name = "status", nullable = false, length = 24)
    private String status;

    @Column(name = "fallback_used", nullable = false)
    private boolean fallbackUsed;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected AiCallLog() {}

    public AiCallLog(String feature, String model, int latencyMs, String status, boolean fallbackUsed) {
        this.feature = feature;
        this.model = model;
        this.latencyMs = Math.max(0, latencyMs);
        this.status = status;
        this.fallbackUsed = fallbackUsed;
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getFeature() { return feature; }
    public String getModel() { return model; }
    public int getLatencyMs() { return latencyMs; }
    public String getStatus() { return status; }
    public boolean isFallbackUsed() { return fallbackUsed; }
    public Instant getCreatedAt() { return createdAt; }
}
