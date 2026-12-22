package com.gymai.modules.member;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "member_preferred_slots")
public class MemberPreferredSlot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "member_id", nullable = false)
    private Long memberId;

    @Column(name = "day_of_week", nullable = false, length = 8)
    private String dayOfWeek;

    @Column(name = "slot_time", nullable = false, length = 5)
    private String slotTime;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    protected MemberPreferredSlot() {}

    public MemberPreferredSlot(Long memberId, String dayOfWeek, String slotTime) {
        this.memberId = memberId;
        this.dayOfWeek = dayOfWeek;
        this.slotTime = slotTime;
        this.createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public Long getMemberId() { return memberId; }
    public String getDayOfWeek() { return dayOfWeek; }
    public String getSlotTime() { return slotTime; }
    public Instant getCreatedAt() { return createdAt; }
}
