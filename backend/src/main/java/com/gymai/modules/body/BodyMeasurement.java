package com.gymai.modules.body;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "body_measurements")
public class BodyMeasurement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "member_id", nullable = false)
    private Long memberId;

    @Column(name = "measured_date", nullable = false)
    private LocalDate measuredDate;

    @Column(name = "weight_kg", nullable = false, precision = 5, scale = 2)
    private BigDecimal weightKg;

    @Column(name = "height_cm", nullable = false, precision = 5, scale = 2)
    private BigDecimal heightCm;

    @Column(name = "waist_cm", precision = 5, scale = 2)
    private BigDecimal waistCm;

    @Column(name = "body_fat_pct", precision = 4, scale = 1)
    private BigDecimal bodyFatPct;

    @Column(name = "note", length = 255)
    private String note;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected BodyMeasurement() {}

    public BodyMeasurement(
            Long memberId,
            LocalDate measuredDate,
            BigDecimal weightKg,
            BigDecimal heightCm,
            BigDecimal waistCm,
            BigDecimal bodyFatPct,
            String note
    ) {
        this.memberId = memberId;
        this.measuredDate = measuredDate;
        this.weightKg = weightKg;
        this.heightCm = heightCm;
        this.waistCm = waistCm;
        this.bodyFatPct = bodyFatPct;
        this.note = note;
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getMemberId() { return memberId; }
    public LocalDate getMeasuredDate() { return measuredDate; }
    public BigDecimal getWeightKg() { return weightKg; }
    public BigDecimal getHeightCm() { return heightCm; }
    public BigDecimal getWaistCm() { return waistCm; }
    public BigDecimal getBodyFatPct() { return bodyFatPct; }
    public String getNote() { return note; }
    public Instant getCreatedAt() { return createdAt; }
}
