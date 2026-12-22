package com.gymai.modules.coaching;

import java.time.Instant;
import java.util.List;

public final class CoachingNoteDtos {
    private CoachingNoteDtos() {}

    public record CreateCoachingNoteRequest(
            Long memberId,
            String exerciseName,
            String category,
            String priority,
            String content
    ) {}

    public record CoachingNoteItem(
            Long id,
            Long trainerId,
            String trainerName,
            Long memberId,
            String memberName,
            String exerciseName,
            String category,
            String priority,
            String content,
            Instant acknowledgedAt,
            Instant createdAt
    ) {}

    public record CoachingNoteSummary(
            int total,
            int unacknowledged,
            int highPriority
    ) {}

    public record CoachingNoteListResponse(
            CoachingNoteSummary summary,
            List<CoachingNoteItem> items
    ) {}
}
