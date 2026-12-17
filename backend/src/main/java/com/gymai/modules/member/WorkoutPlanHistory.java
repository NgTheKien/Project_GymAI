package com.gymai.modules.member;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "workout_plan_history")
public class WorkoutPlanHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "member_id", nullable = false)
    private Long memberId;

    @Column(name = "old_plan_name", length = 160)
    private String oldPlanName;

    @Column(name = "new_plan_name", nullable = false, length = 160)
    private String newPlanName;

    @Column(name = "cancelled_future_sessions", nullable = false)
    private int cancelledFutureSessions;

    @Column(name = "note", length = 255)
    private String note;

    @Column(name = "applied_at", nullable = false)
    private Instant appliedAt = Instant.now();

    protected WorkoutPlanHistory() {}

    public WorkoutPlanHistory(
            Long memberId,
            String oldPlanName,
            String newPlanName,
            int cancelledFutureSessions,
            String note
    ) {
        this.memberId = memberId;
        this.oldPlanName = oldPlanName;
        this.newPlanName = newPlanName;
        this.cancelledFutureSessions = Math.max(0, cancelledFutureSessions);
        this.note = note;
        this.appliedAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getMemberId() { return memberId; }
    public String getOldPlanName() { return oldPlanName; }
    public String getNewPlanName() { return newPlanName; }
    public int getCancelledFutureSessions() { return cancelledFutureSessions; }
    public String getNote() { return note; }
    public Instant getAppliedAt() { return appliedAt; }
}
