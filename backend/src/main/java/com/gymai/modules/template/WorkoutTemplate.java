package com.gymai.modules.template;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "workout_templates")
public class WorkoutTemplate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "member_id", nullable = false)
    private Long memberId;

    @Column(name = "name", nullable = false, length = 120)
    private String name;

    @Column(name = "split_type", nullable = false, length = 32)
    private String splitType;

    @Column(name = "description", length = 255)
    private String description;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected WorkoutTemplate() {}

    public WorkoutTemplate(Long memberId, String name, String splitType, String description) {
        this.memberId = memberId;
        this.name = name;
        this.splitType = splitType;
        this.description = description;
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getMemberId() { return memberId; }
    public String getName() { return name; }
    public String getSplitType() { return splitType; }
    public String getDescription() { return description; }
    public Instant getCreatedAt() { return createdAt; }

    public void updateMetadata(String name, String splitType, String description) {
        this.name = name;
        this.splitType = splitType;
        this.description = description;
    }
}
