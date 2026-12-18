package com.gymai.modules.coaching;

import com.gymai.modules.user.MemberProfile;
import com.gymai.modules.user.MemberProfileRepository;
import com.gymai.modules.user.Role;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class CoachingNoteService {

    private static final Set<String> VALID_CATEGORIES = Set.of(
            "TECHNIQUE", "LOAD_ADJUSTMENT", "RECOVERY", "POSTURE"
    );
    private static final Set<String> VALID_PRIORITIES = Set.of("NORMAL", "HIGH");

    private final CoachingNoteRepository noteRepository;
    private final UserRepository userRepository;
    private final MemberProfileRepository memberProfileRepository;

    public CoachingNoteService(
            CoachingNoteRepository noteRepository,
            UserRepository userRepository,
            MemberProfileRepository memberProfileRepository
    ) {
        this.noteRepository = noteRepository;
        this.userRepository = userRepository;
        this.memberProfileRepository = memberProfileRepository;
    }

    @Transactional
    public CoachingNoteDtos.CoachingNoteItem createNote(
            Long trainerId,
            CoachingNoteDtos.CreateCoachingNoteRequest req
    ) {
        return createNote(trainerId, false, req);
    }

    @Transactional
    public CoachingNoteDtos.CoachingNoteItem createNote(
            Long trainerId,
            boolean isAdmin,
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

        User target = userRepository.findById(req.memberId())
                .orElseThrow(() -> new IllegalArgumentException("Member not found: " + req.memberId()));
        if (target.getRole() != Role.MEMBER) {
            throw new IllegalArgumentException("Target user is not a MEMBER: " + req.memberId());
        }
        if (!isAdmin) {
            MemberProfile profile = memberProfileRepository.findById(req.memberId()).orElse(null);
            if (profile == null || !trainerId.equals(profile.getTrainerId())) {
                throw new SecurityException("Forbidden: member is not assigned to this trainer");
            }
        }

        CoachingNote saved = noteRepository.save(
                new CoachingNote(trainerId, req.memberId(), exercise, category, priority, content)
        );
        Map<Long, String> names = loadUserNames(List.of(saved.getTrainerId(), saved.getMemberId()));
        return toItem(saved, names);
    }

    @Transactional(readOnly = true)
    public CoachingNoteDtos.CoachingNoteListResponse listForMember(Long memberId) {
        List<CoachingNote> rows = noteRepository.findTop30ByMemberIdOrderByCreatedAtDescIdDesc(memberId);
        List<CoachingNoteDtos.CoachingNoteItem> items = mapBatch(rows);
        return new CoachingNoteDtos.CoachingNoteListResponse(buildSummary(items), items);
    }

    @Transactional(readOnly = true)
    public CoachingNoteDtos.CoachingNoteListResponse listForTrainer(Long trainerId, Long memberId) {
        List<CoachingNote> rows = memberId != null
                ? noteRepository.findTop30ByTrainerIdAndMemberIdOrderByCreatedAtDescIdDesc(trainerId, memberId)
                : noteRepository.findTop30ByTrainerIdOrderByCreatedAtDescIdDesc(trainerId);
        List<CoachingNoteDtos.CoachingNoteItem> items = mapBatch(rows);
        return new CoachingNoteDtos.CoachingNoteListResponse(buildSummary(items), items);
    }

    @Transactional
    public CoachingNoteDtos.CoachingNoteItem acknowledgeByMember(Long memberId, Long noteId) {
        CoachingNote note = noteRepository.findByIdAndMemberId(noteId, memberId)
                .orElseThrow(() -> new IllegalArgumentException("Note not found for member"));
        note.acknowledge();
        CoachingNote saved = noteRepository.save(note);
        Map<Long, String> names = loadUserNames(List.of(saved.getTrainerId(), saved.getMemberId()));
        return toItem(saved, names);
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

    private List<CoachingNoteDtos.CoachingNoteItem> mapBatch(List<CoachingNote> rows) {
        if (rows.isEmpty()) {
            return List.of();
        }
        Set<Long> userIds = new HashSet<>();
        for (CoachingNote row : rows) {
            userIds.add(row.getTrainerId());
            userIds.add(row.getMemberId());
        }
        Map<Long, String> names = loadUserNames(userIds);
        return rows.stream().map(e -> toItem(e, names)).toList();
    }

    private Map<Long, String> loadUserNames(Collection<Long> userIds) {
        if (userIds == null || userIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, String> map = new HashMap<>();
        for (User u : userRepository.findAllById(userIds)) {
            if (u != null && u.getId() != null && u.getFullName() != null && !u.getFullName().isBlank()) {
                map.put(u.getId(), u.getFullName());
            }
        }
        return map;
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

    private CoachingNoteDtos.CoachingNoteItem toItem(CoachingNote e, Map<Long, String> names) {
        String trainerName = names.getOrDefault(e.getTrainerId(), "HLV #" + e.getTrainerId());
        String memberName = names.getOrDefault(e.getMemberId(), "Hội viên #" + e.getMemberId());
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
