package com.gymai.modules.coaching;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "coaching_notes")
public class CoachingNote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "trainer_id", nullable = false)
    private Long trainerId;

    @Column(name = "member_id", nullable = false)
    private Long memberId;

    @Column(name = "exercise_name", nullable = false, length = 120)
    private String exerciseName;

    @Column(name = "category", nullable = false, length = 32)
    private String category;

    @Column(name = "priority", nullable = false, length = 16)
    private String priority;

    @Column(name = "content", nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(name = "acknowledged_at")
    private Instant acknowledgedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected CoachingNote() {}

    public CoachingNote(
            Long trainerId,
            Long memberId,
            String exerciseName,
            String category,
            String priority,
            String content
    ) {
        this.trainerId = trainerId;
        this.memberId = memberId;
        this.exerciseName = exerciseName;
        this.category = category;
        this.priority = priority;
        this.content = content;
        this.createdAt = Instant.now();
    }

    public void acknowledge() {
        if (this.acknowledgedAt == null) {
            this.acknowledgedAt = Instant.now();
        }
    }

    public Long getId() { return id; }
    public Long getTrainerId() { return trainerId; }
    public Long getMemberId() { return memberId; }
    public String getExerciseName() { return exerciseName; }
    public String getCategory() { return category; }
    public String getPriority() { return priority; }
    public String getContent() { return content; }
    public Instant getAcknowledgedAt() { return acknowledgedAt; }
    public Instant getCreatedAt() { return createdAt; }
}
