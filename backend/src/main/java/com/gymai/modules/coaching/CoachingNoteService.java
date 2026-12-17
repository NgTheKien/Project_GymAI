package com.gymai.modules.coaching;

import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
public class CoachingNoteService {

    private static final Set<String> VALID_CATEGORIES = Set.of(
            "TECHNIQUE", "LOAD_ADJUSTMENT", "RECOVERY", "POSTURE"
    );
    private static final Set<String> VALID_PRIORITIES = Set.of("NORMAL", "HIGH");

    private final CoachingNoteRepository noteRepository;
    private final UserRepository userRepository;

    public CoachingNoteService(CoachingNoteRepository noteRepository, UserRepository userRepository) {
        this.noteRepository = noteRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public CoachingNoteDtos.CoachingNoteItem createNote(
            Long trainerId,
            CoachingNoteDtos.CreateCoachingNoteRequest req
    ) {
        if (req == null || req.memberId() == null) {
            throw new IllegalArgumentException("memberId is required");
        }
        String exercise = req.exerciseName() == null ? "" : req.exerciseName().trim();
        if (exercise.isEmpty() || exercise.length() > 120) {
            throw new IllegalArgumentException("exerciseName must be 1..120 characters");
        }
        String content = req.content() == null ? "" : req.content().trim();
        if (content.isEmpty() || content.length() > 1000) {
            throw new IllegalArgumentException("content must be 1..1000 characters");
        }

        String category = req.category() == null ? "TECHNIQUE" : req.category().trim().toUpperCase();
        if (!VALID_CATEGORIES.contains(category)) {
            throw new IllegalArgumentException("Invalid category: " + category);
        }

        String priority = req.priority() == null ? "NORMAL" : req.priority().trim().toUpperCase();
        if (!VALID_PRIORITIES.contains(priority)) {
            throw new IllegalArgumentException("Invalid priority: " + priority);
        }

        if (!userRepository.existsById(req.memberId())) {
            throw new IllegalArgumentException("Member not found: " + req.memberId());
        }

        CoachingNote saved = noteRepository.save(
                new CoachingNote(trainerId, req.memberId(), exercise, category, priority, content)
        );
        return toItem(saved);
    }

    @Transactional(readOnly = true)
    public CoachingNoteDtos.CoachingNoteListResponse listForMember(Long memberId) {
        List<CoachingNoteDtos.CoachingNoteItem> items = noteRepository
                .findTop30ByMemberIdOrderByCreatedAtDescIdDesc(memberId)
                .stream()
                .map(this::toItem)
                .toList();
        return new CoachingNoteDtos.CoachingNoteListResponse(buildSummary(items), items);
    }

    @Transactional(readOnly = true)
    public CoachingNoteDtos.CoachingNoteListResponse listForTrainer(Long trainerId, Long memberId) {
        List<CoachingNote> rows = memberId != null
                ? noteRepository.findTop30ByTrainerIdAndMemberIdOrderByCreatedAtDescIdDesc(trainerId, memberId)
                : noteRepository.findTop30ByTrainerIdOrderByCreatedAtDescIdDesc(trainerId);
        List<CoachingNoteDtos.CoachingNoteItem> items = rows.stream().map(this::toItem).toList();
        return new CoachingNoteDtos.CoachingNoteListResponse(buildSummary(items), items);
    }

    @Transactional
    public CoachingNoteDtos.CoachingNoteItem acknowledgeByMember(Long memberId, Long noteId) {
        CoachingNote note = noteRepository.findByIdAndMemberId(noteId, memberId)
                .orElseThrow(() -> new IllegalArgumentException("Note not found for member"));
        note.acknowledge();
        return toItem(noteRepository.save(note));
    }

    @Transactional
    public boolean deleteByTrainer(Long trainerId, Long noteId) {
        return noteRepository.findByIdAndTrainerId(noteId, trainerId)
                .map(found -> {
                    noteRepository.delete(found);
                    return true;
                })
                .orElse(false);
    }

    private CoachingNoteDtos.CoachingNoteSummary buildSummary(List<CoachingNoteDtos.CoachingNoteItem> items) {
        int unack = 0;
        int high = 0;
        for (CoachingNoteDtos.CoachingNoteItem i : items) {
            if (i.acknowledgedAt() == null) unack++;
            if ("HIGH".equals(i.priority())) high++;
        }
        return new CoachingNoteDtos.CoachingNoteSummary(items.size(), unack, high);
    }

    private CoachingNoteDtos.CoachingNoteItem toItem(CoachingNote e) {
        String trainerName = userRepository.findById(e.getTrainerId())
                .map(User::getFullName)
                .orElse("HLV #" + e.getTrainerId());
        String memberName = userRepository.findById(e.getMemberId())
                .map(User::getFullName)
                .orElse("Hội viên #" + e.getMemberId());
        return new CoachingNoteDtos.CoachingNoteItem(
                e.getId(),
                e.getTrainerId(),
                trainerName,
                e.getMemberId(),
                memberName,
                e.getExerciseName(),
                e.getCategory(),
                e.getPriority(),
                e.getContent(),
                e.getAcknowledgedAt(),
                e.getCreatedAt()
        );
    }
}
