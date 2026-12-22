package com.gymai.modules.review;

import com.gymai.modules.user.MemberProfile;
import com.gymai.modules.user.MemberProfileRepository;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.*;

@Service
public class PoseReviewService {

    private static final Set<String> VALID_LABELS = Set.of(
            "GOOD_FORM", "KNEE_VALGUS", "SHALLOW_DEPTH", "ROUNDED_BACK", "BAR_DRIFT"
    );

    private final PoseSessionMetricRepository sessionRepository;
    private final PoseBlindVoteRepository voteRepository;
    private final UserRepository userRepository;
    private final MemberProfileRepository memberProfileRepository;

    public PoseReviewService(
            PoseSessionMetricRepository sessionRepository,
            PoseBlindVoteRepository voteRepository,
            UserRepository userRepository,
            MemberProfileRepository memberProfileRepository
    ) {
        this.sessionRepository = sessionRepository;
        this.voteRepository = voteRepository;
        this.userRepository = userRepository;
        this.memberProfileRepository = memberProfileRepository;
    }

    @Transactional(readOnly = true)
    public List<PoseReviewDtos.PoseSessionItem> listSessionsForCaller(Long callerId, boolean isAdmin, Long memberId) {
        if (isAdmin) {
            return listSessions(memberId);
        }
        Set<Long> assignedIds = assignedMemberIds(callerId);
        if (memberId != null) {
            if (!assignedIds.contains(memberId)) {
                throw new SecurityException("Forbidden: member is not assigned to this trainer");
            }
            return listSessions(memberId);
        }
        if (assignedIds.isEmpty()) {
            return List.of();
        }
        List<PoseSessionMetric> rows = sessionRepository.findTop30ByMemberIdInOrderBySessionDateDescIdDesc(assignedIds);
        if (rows.isEmpty()) return List.of();
        Map<Long, String> names = loadUserNames(assignedIds);
        return rows.stream().map(e -> toItem(e, names)).toList();
    }

    @Transactional
    public PoseReviewDtos.PoseSessionItem createSessionForCaller(
            Long callerId,
            boolean isAdmin,
            PoseReviewDtos.CreatePoseSessionRequest req
    ) {
        if (req == null || req.memberId() == null) {
            throw new IllegalArgumentException("memberId is required");
        }
        if (!isAdmin && !isAssignedToTrainer(callerId, req.memberId())) {
            throw new SecurityException("Forbidden: member is not assigned to this trainer");
        }
        return createSession(req);
    }

    @Transactional(readOnly = true)
    public PoseReviewDtos.PoseCompareResponse compareSessionsForCaller(
            Long callerId,
            boolean isAdmin,
            Long firstId,
            Long secondId
    ) {
        if (firstId == null || secondId == null) {
            throw new IllegalArgumentException("Both session IDs a and b are required");
        }
        if (firstId.equals(secondId)) {
            throw new IllegalArgumentException("Cannot compare a session with itself");
        }
        PoseSessionMetric firstEntity = sessionRepository.findById(firstId)
                .orElseThrow(() -> new IllegalArgumentException("Session not found: " + firstId));
        PoseSessionMetric secondEntity = sessionRepository.findById(secondId)
                .orElseThrow(() -> new IllegalArgumentException("Session not found: " + secondId));
        if (!isAdmin) {
            Set<Long> assignedIds = assignedMemberIds(callerId);
            if (!assignedIds.contains(firstEntity.getMemberId()) || !assignedIds.contains(secondEntity.getMemberId())) {
                throw new SecurityException("Forbidden: compared sessions must belong to assigned members");
            }
        }
        return compareSessions(firstId, secondId);
    }

    @Transactional(readOnly = true)
    public Optional<PoseReviewDtos.PoseCompareResponse> compareLatestForMember(Long memberId, String exerciseName) {
        if (memberId == null) {
            return Optional.empty();
        }
        List<PoseSessionMetric> rows = (exerciseName != null && !exerciseName.isBlank())
                ? sessionRepository.findTop2ByMemberIdAndExerciseNameIgnoreCaseOrderBySessionDateDescIdDesc(
                        memberId, exerciseName.trim())
                : sessionRepository.findTop2ByMemberIdOrderBySessionDateDescIdDesc(memberId);
        if (rows.size() < 2) {
            return Optional.empty();
        }
        // rows.get(0) is latest, rows.get(1) is previous
        return Optional.of(compareSessions(rows.get(1).getId(), rows.get(0).getId()));
    }

    private Set<Long> assignedMemberIds(Long trainerId) {
        Set<Long> ids = new LinkedHashSet<>();
        for (MemberProfile p : memberProfileRepository.findByTrainerId(trainerId)) {
            if (p != null && p.getUserId() != null) ids.add(p.getUserId());
        }
        return ids;
    }

    private boolean isAssignedToTrainer(Long trainerId, Long memberId) {
        MemberProfile profile = memberProfileRepository.findById(memberId).orElse(null);
        return profile != null && trainerId.equals(profile.getTrainerId());
    }

    @Transactional(readOnly = true)
    public List<PoseReviewDtos.PoseSessionItem> listSessions(Long memberId) {
        List<PoseSessionMetric> rows = memberId != null
                ? sessionRepository.findTop30ByMemberIdOrderBySessionDateDescIdDesc(memberId)
                : sessionRepository.findTop30ByOrderBySessionDateDescIdDesc();
        if (rows.isEmpty()) {
            return List.of();
        }
        Set<Long> memberIds = new HashSet<>();
        for (PoseSessionMetric row : rows) {
            memberIds.add(row.getMemberId());
        }
        Map<Long, String> names = loadUserNames(memberIds);
        return rows.stream().map(e -> toItem(e, names)).toList();
    }

    @Transactional
    public PoseReviewDtos.PoseSessionItem createSession(PoseReviewDtos.CreatePoseSessionRequest req) {
        if (req == null || req.memberId() == null) {
            throw new IllegalArgumentException("memberId is required");
        }
        if (!userRepository.existsById(req.memberId())) {
            throw new IllegalArgumentException("Member not found: " + req.memberId());
        }
        String exercise = req.exerciseName() == null ? "" : req.exerciseName().trim();
        if (exercise.isEmpty() || exercise.length() > 120) {
            throw new IllegalArgumentException("exerciseName must be 1..120 chars");
        }
        if (req.minAngleDeg() == null || req.maxAngleDeg() == null
                || req.minAngleDeg() < 0 || req.maxAngleDeg() > 200
                || req.minAngleDeg() > req.maxAngleDeg()) {
            throw new IllegalArgumentException("Invalid joint angle range");
        }
        int reps = req.repCount() == null ? 0 : req.repCount();
        int faulty = req.faultyReps() == null ? 0 : req.faultyReps();
        if (reps < 1 || reps > 200 || faulty < 0 || faulty > reps) {
            throw new IllegalArgumentException("Invalid repCount or faultyReps");
        }
        int score = req.overallScore() == null ? 0 : req.overallScore();
        if (score < 0 || score > 100) {
            throw new IllegalArgumentException("overallScore must be 0..100");
        }

        LocalDate date = req.sessionDate() != null ? req.sessionDate() : LocalDate.now();
        String faults = req.faultCodes() == null || req.faultCodes().isBlank()
                ? null
                : req.faultCodes().trim().substring(0, Math.min(255, req.faultCodes().trim().length()));

        PoseSessionMetric saved = sessionRepository.save(new PoseSessionMetric(
                req.memberId(),
                exercise,
                date,
                BigDecimal.valueOf(req.minAngleDeg()).setScale(1, RoundingMode.HALF_UP),
                BigDecimal.valueOf(req.maxAngleDeg()).setScale(1, RoundingMode.HALF_UP),
                reps,
                faulty,
                faults,
                score
        ));
        Map<Long, String> names = loadUserNames(List.of(saved.getMemberId()));
        return toItem(saved, names);
    }

    @Transactional(readOnly = true)
    public PoseReviewDtos.PoseCompareResponse compareSessions(Long firstId, Long secondId) {
        if (firstId == null || secondId == null) {
            throw new IllegalArgumentException("Both session IDs a and b are required");
        }
        PoseSessionMetric firstEntity = sessionRepository.findById(firstId)
                .orElseThrow(() -> new IllegalArgumentException("Session not found: " + firstId));
        PoseSessionMetric secondEntity = sessionRepository.findById(secondId)
                .orElseThrow(() -> new IllegalArgumentException("Session not found: " + secondId));

        Set<Long> comparedMemberIds = new LinkedHashSet<>();
        comparedMemberIds.add(firstEntity.getMemberId());
        comparedMemberIds.add(secondEntity.getMemberId());
        Map<Long, String> names = loadUserNames(comparedMemberIds);
        PoseReviewDtos.PoseSessionItem first = toItem(firstEntity, names);
        PoseReviewDtos.PoseSessionItem second = toItem(secondEntity, names);

        int scoreDelta = second.overallScore() - first.overallScore();
        double faultRateDelta = round1(second.faultRatePct() - first.faultRatePct());
        double minAngleDelta = round1(second.minAngleDeg() - first.minAngleDeg());
        double maxAngleDelta = round1(second.maxAngleDeg() - first.maxAngleDeg());

        String summaryVi;
        String summaryEn;
        if (scoreDelta > 0 && faultRateDelta <= 0) {
            summaryVi = "Kỹ thuật cải thiện rõ: tăng " + scoreDelta + " điểm và giảm "
                    + Math.abs(faultRateDelta) + "% tỷ lệ rep lỗi.";
            summaryEn = "Clear form improvement: +" + scoreDelta + " score and "
                    + Math.abs(faultRateDelta) + "% lower fault rate.";
        } else if (scoreDelta < 0 || faultRateDelta > 0) {
            summaryVi = "Biến động kỹ thuật cần lưu ý: điểm đổi " + scoreDelta
                    + " và tỷ lệ lỗi tăng " + Math.max(0.0, faultRateDelta) + "%.";
            summaryEn = "Form regression detected: score delta " + scoreDelta
                    + " with fault rate change +" + Math.max(0.0, faultRateDelta) + "%.";
        } else {
            summaryVi = "Độ ổn định kỹ thuật giữa 2 buổi tương đương nhau.";
            summaryEn = "Form consistency remains steady across both sessions.";
        }

        return new PoseReviewDtos.PoseCompareResponse(
                first, second, scoreDelta, faultRateDelta, minAngleDelta, maxAngleDelta, summaryVi, summaryEn
        );
    }

    @Transactional
    public PoseReviewDtos.ConsensusOverviewResponse submitBlindVote(
            Long trainerId,
            PoseReviewDtos.SubmitBlindVoteRequest req
    ) {
        if (req == null || req.clipId() == null) {
            throw new IllegalArgumentException("clipId is required");
        }
        if (!sessionRepository.existsById(req.clipId())) {
            throw new IllegalArgumentException("Clip not found: " + req.clipId());
        }
        String label = req.labelCode() == null ? "" : req.labelCode().trim().toUpperCase();
        if (!VALID_LABELS.contains(label)) {
            throw new IllegalArgumentException("Invalid labelCode: " + label);
        }
        int confidence = req.confidencePct() == null ? 80 : req.confidencePct();
        if (confidence < 1 || confidence > 100) {
            throw new IllegalArgumentException("confidencePct must be 1..100");
        }
        String comment = req.comment() == null || req.comment().isBlank()
                ? null
                : req.comment().trim().substring(0, Math.min(255, req.comment().trim().length()));

        PoseBlindVote vote = voteRepository.findByClipIdAndTrainerId(req.clipId(), trainerId)
                .map(existing -> {
                    existing.updateVote(label, confidence, comment);
                    return existing;
                })
                .orElseGet(() -> new PoseBlindVote(req.clipId(), trainerId, label, confidence, comment));

        voteRepository.save(vote);
        return getConsensusOverview(trainerId, false);
    }

    @Transactional(readOnly = true)
    public PoseReviewDtos.ConsensusOverviewResponse getConsensusOverview() {
        return getConsensusOverview(null, true);
    }

    @Transactional(readOnly = true)
    public PoseReviewDtos.ConsensusOverviewResponse getConsensusOverview(Long trainerId, boolean isAdmin) {
        List<PoseBlindVote> allVotes = voteRepository.findTop200ByOrderByCreatedAtDescIdDesc();
        if (allVotes.isEmpty()) {
            return new PoseReviewDtos.ConsensusOverviewResponse(0, 0, 0.0, List.of());
        }

        Map<Long, String> myVotesByClip = new HashMap<>();
        if (!isAdmin && trainerId != null) {
            for (PoseBlindVote mv : voteRepository.findByTrainerId(trainerId)) {
                if (mv != null && mv.getClipId() != null) {
                    myVotesByClip.put(mv.getClipId(), mv.getLabelCode());
                }
            }
        }

        Map<Long, List<PoseBlindVote>> byClip = new LinkedHashMap<>();
        for (PoseBlindVote v : allVotes) {
            byClip.computeIfAbsent(v.getClipId(), k -> new ArrayList<>()).add(v);
        }

        // Batch-load all clip metadata in 1 query (eliminates N+1)
        Map<Long, PoseSessionMetric> clipMap = new HashMap<>();
        for (PoseSessionMetric clip : sessionRepository.findAllById(byClip.keySet())) {
            if (clip != null && clip.getId() != null) {
                clipMap.put(clip.getId(), clip);
            }
        }

        List<PoseReviewDtos.ClipConsensusItem> clipItems = new ArrayList<>();
        double revealedAgreementSum = 0.0;
        int revealedCount = 0;

        for (Map.Entry<Long, List<PoseBlindVote>> entry : byClip.entrySet()) {
            Long clipId = entry.getKey();
            List<PoseBlindVote> votes = entry.getValue();
            boolean revealed = isAdmin || (trainerId != null && myVotesByClip.containsKey(clipId));

            PoseSessionMetric clip = clipMap.get(clipId);
            String exName = clip != null ? clip.getExerciseName() : "Clip #" + clipId;
            LocalDate date = clip != null ? clip.getSessionDate() : LocalDate.now();

            if (!revealed) {
                clipItems.add(new PoseReviewDtos.ClipConsensusItem(
                        clipId, exName, date, votes.size(), null, 0.0, Map.of(), false, null
                ));
                continue;
            }

            Map<String, Long> counts = new LinkedHashMap<>();
            for (PoseBlindVote v : votes) {
                counts.merge(v.getLabelCode(), 1L, Long::sum);
            }

            String majority = counts.entrySet().stream()
                    .max(Map.Entry.comparingByValue())
                    .map(Map.Entry::getKey)
                    .orElse("GOOD_FORM");
            long topVotes = counts.getOrDefault(majority, 0L);
            double agreement = round1((topVotes * 100.0) / votes.size());
            revealedAgreementSum += agreement;
            revealedCount++;

            clipItems.add(new PoseReviewDtos.ClipConsensusItem(
                    clipId, exName, date, votes.size(), majority, agreement, counts, true, myVotesByClip.get(clipId)
            ));
        }

        double avgAgreement = revealedCount > 0 ? round1(revealedAgreementSum / revealedCount) : 0.0;
        return new PoseReviewDtos.ConsensusOverviewResponse(
                allVotes.size(),
                clipItems.size(),
                avgAgreement,
                clipItems
        );
    }

    private Map<Long, String> loadUserNames(Collection<Long> memberIds) {
        if (memberIds == null || memberIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, String> map = new HashMap<>();
        for (User u : userRepository.findAllById(memberIds)) {
            if (u != null && u.getId() != null && u.getFullName() != null && !u.getFullName().isBlank()) {
                map.put(u.getId(), u.getFullName());
            }
        }
        return map;
    }

    private PoseReviewDtos.PoseSessionItem toItem(PoseSessionMetric e, Map<Long, String> names) {
        String memberName = names.getOrDefault(e.getMemberId(), "Hội viên #" + e.getMemberId());
        double faultRate = e.getRepCount() > 0
                ? round1((e.getFaultyReps() * 100.0) / e.getRepCount())
                : 0.0;
        return new PoseReviewDtos.PoseSessionItem(
                e.getId(),
                e.getMemberId(),
                memberName,
                e.getExerciseName(),
                e.getSessionDate(),
                e.getMinAngleDeg().doubleValue(),
                e.getMaxAngleDeg().doubleValue(),
                e.getRepCount(),
                e.getFaultyReps(),
                faultRate,
                e.getFaultCodes(),
                e.getOverallScore(),
                e.getCreatedAt()
        );
    }

    private static double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
