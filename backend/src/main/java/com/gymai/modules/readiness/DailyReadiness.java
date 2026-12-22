package com.gymai.modules.readiness;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "daily_readiness")
public class DailyReadiness {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "member_id", nullable = false)
    private Long memberId;

    @Column(name = "check_date", nullable = false)
    private LocalDate checkDate;

    @Column(name = "sleep_hours", nullable = false, precision = 3, scale = 1)
    private BigDecimal sleepHours;

    @Column(name = "soreness_level", nullable = false)
    private int sorenessLevel;

    @Column(name = "stress_level", nullable = false)
    private int stressLevel;

    @Column(name = "energy_level", nullable = false)
    private int energyLevel;

    @Column(name = "readiness_score", nullable = false)
    private int readinessScore;

    @Column(name = "status_code", nullable = false, length = 24)
    private String statusCode;

    @Column(name = "note", length = 255)
    private String note;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected DailyReadiness() {}

    public DailyReadiness(
            Long memberId,
            LocalDate checkDate,
            BigDecimal sleepHours,
            int sorenessLevel,
            int stressLevel,
            int energyLevel,
            int readinessScore,
            String statusCode,
            String note
    ) {
        this.memberId = memberId;
        this.checkDate = checkDate;
        this.sleepHours = sleepHours;
        this.sorenessLevel = sorenessLevel;
        this.stressLevel = stressLevel;
        this.energyLevel = energyLevel;
        this.readinessScore = readinessScore;
        this.statusCode = statusCode;
        this.note = note;
        this.createdAt = Instant.now();
    }

    public void updateValues(
            BigDecimal sleepHours,
            int sorenessLevel,
            int stressLevel,
            int energyLevel,
            int readinessScore,
            String statusCode,
            String note
    ) {
        this.sleepHours = sleepHours;
        this.sorenessLevel = sorenessLevel;
        this.stressLevel = stressLevel;
        this.energyLevel = energyLevel;
        this.readinessScore = readinessScore;
        this.statusCode = statusCode;
        this.note = note;
    }

    public Long getId() { return id; }
    public Long getMemberId() { return memberId; }
    public LocalDate getCheckDate() { return checkDate; }
    public BigDecimal getSleepHours() { return sleepHours; }
    public int getSorenessLevel() { return sorenessLevel; }
    public int getStressLevel() { return stressLevel; }
    public int getEnergyLevel() { return energyLevel; }
    public int getReadinessScore() { return readinessScore; }
    public String getStatusCode() { return statusCode; }
    public String getNote() { return note; }
    public Instant getCreatedAt() { return createdAt; }
}
