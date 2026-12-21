package com.gymai.modules.readiness;

import com.gymai.modules.coaching.CoachingNoteRepository;
import com.gymai.modules.user.MemberProfile;
import com.gymai.modules.user.MemberProfileRepository;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import com.gymai.modules.workout.WorkoutSessionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class DailyReadinessService {

    private final DailyReadinessRepository readinessRepository;
    private final CoachingNoteRepository coachingNoteRepository;
    private final UserRepository userRepository;
    private final MemberProfileRepository memberProfileRepository;
    private final WorkoutSessionRepository workoutSessionRepository;

    public DailyReadinessService(
            DailyReadinessRepository readinessRepository,
            CoachingNoteRepository coachingNoteRepository,
            UserRepository userRepository,
            MemberProfileRepository memberProfileRepository,
            WorkoutSessionRepository workoutSessionRepository
    ) {
        this.readinessRepository = readinessRepository;
        this.coachingNoteRepository = coachingNoteRepository;
        this.userRepository = userRepository;
        this.memberProfileRepository = memberProfileRepository;
        this.workoutSessionRepository = workoutSessionRepository;
    }

    @Transactional(readOnly = true)
    public DailyReadinessDtos.ReadinessHistoryResponse getHistory(Long memberId) {
        List<DailyReadinessDtos.ReadinessItem> items = readinessRepository
                .findTop14ByMemberIdOrderByCheckDateDescIdDesc(memberId)
                .stream()
                .map(this::toItem)
                .toList();

        if (items.isEmpty()) {
            return new DailyReadinessDtos.ReadinessHistoryResponse(
                    new DailyReadinessDtos.ReadinessSummary(0, null, null, null, null, null),
                    items
            );
        }

        DailyReadinessDtos.ReadinessItem latest = items.get(0);
        int window = Math.min(7, items.size());
        double avg7 = items.subList(0, window).stream()
                .mapToInt(DailyReadinessDtos.ReadinessItem::readinessScore)
                .average()
                .orElse(latest.readinessScore());
        double roundedAvg = Math.round(avg7 * 10.0) / 10.0;

        DailyReadinessDtos.ReadinessSummary summary = new DailyReadinessDtos.ReadinessSummary(
                items.size(),
                latest.readinessScore(),
                roundedAvg,
                latest.statusCode(),
                latest.adviceVi(),
                latest.adviceEn()
        );
        return new DailyReadinessDtos.ReadinessHistoryResponse(summary, items);
    }

    @Transactional(readOnly = true)
    public DailyReadinessDtos.ReadinessHistoryResponse getHistoryForTrainer(
            Long trainerId,
            boolean isAdmin,
            Long memberId
    ) {
        if (memberId == null) {
            throw new IllegalArgumentException("memberId is required");
        }
        if (!isAdmin) {
            boolean assigned = memberProfileRepository.findByTrainerId(trainerId).stream()
                    .anyMatch(p -> p != null && memberId.equals(p.getUserId()));
            if (!assigned) {
                throw new SecurityException("Forbidden: member is not assigned to this trainer");
            }
        }
        return getHistory(memberId);
    }

    @Transactional
    public DailyReadinessDtos.ReadinessItem upsert(
            Long memberId,
            DailyReadinessDtos.UpsertReadinessRequest req
    ) {
        if (req == null || req.sleepHours() == null
                || req.sorenessLevel() == null
                || req.stressLevel() == null
                || req.energyLevel() == null) {
            throw new IllegalArgumentException("sleepHours, sorenessLevel, stressLevel, and energyLevel are required");
        }

        double sleep = req.sleepHours();
        int soreness = req.sorenessLevel();
        int stress = req.stressLevel();
        int energy = req.energyLevel();

        if (sleep < 0.0 || sleep > 16.0) {
            throw new IllegalArgumentException("sleepHours must be between 0 and 16");
        }
        if (soreness < 1 || soreness > 5 || stress < 1 || stress > 5 || energy < 1 || energy > 5) {
            throw new IllegalArgumentException("soreness, stress, and energy levels must be 1..5");
        }

        LocalDate date = req.checkDate() != null ? req.checkDate() : LocalDate.now();
        int score = computeScore(sleep, soreness, stress, energy);
        String status = classifyStatus(score);
        BigDecimal sleepBd = BigDecimal.valueOf(sleep).setScale(1, RoundingMode.HALF_UP);
        String cleanNote = req.note() == null || req.note().isBlank()
                ? null
                : req.note().trim().substring(0, Math.min(255, req.note().trim().length()));

        DailyReadiness entity = readinessRepository.findByMemberIdAndCheckDate(memberId, date)
                .map(existing -> {
                    existing.updateValues(sleepBd, soreness, stress, energy, score, status, cleanNote);
                    return existing;
                })
                .orElseGet(() -> new DailyReadiness(
                        memberId, date, sleepBd, soreness, stress, energy, score, status, cleanNote
                ));

        return toItem(readinessRepository.save(entity));
    }

    @Transactional(readOnly = true)
    public DailyReadinessDtos.TrainerRadarResponse getTrainerRadar(Long trainerId) {
        Set<Long> memberIds = new LinkedHashSet<>();
        for (MemberProfile profile : memberProfileRepository.findByTrainerId(trainerId)) {
            if (profile != null && profile.getUserId() != null) {
                memberIds.add(profile.getUserId());
            }
        }

        if (memberIds.isEmpty()) {
            return new DailyReadinessDtos.TrainerRadarResponse(
                    new DailyReadinessDtos.TrainerRadarSummary(0, 0, 0, 0),
                    List.of()
            );
        }

        Map<Long, DailyReadiness> latestByMember = new LinkedHashMap<>();
        for (DailyReadiness row : readinessRepository.findByMemberIdInOrderByCheckDateDescIdDesc(memberIds)) {
            latestByMember.putIfAbsent(row.getMemberId(), row);
        }

        Map<Long, Integer> unreadByMember = new HashMap<>();
        for (Object[] row : coachingNoteRepository.countUnreadByMemberIds(memberIds)) {
            if (row != null && row.length >= 2 && row[0] != null && row[1] != null) {
                unreadByMember.put(((Number) row[0]).longValue(), ((Number) row[1]).intValue());
            }
        }

        Map<Long, LocalDate> lastWorkoutByMember = new HashMap<>();
        for (Object[] row : workoutSessionRepository.findLastSessionDateByMemberIds(memberIds)) {
            if (row != null && row.length >= 2 && row[0] != null && row[1] instanceof LocalDate date) {
                lastWorkoutByMember.put(((Number) row[0]).longValue(), date);
            }
        }

        Map<Long, String> memberNames = new HashMap<>();
        for (User u : userRepository.findAllById(memberIds)) {
            if (u != null && u.getId() != null && u.getFullName() != null && !u.getFullName().isBlank()) {
                memberNames.put(u.getId(), u.getFullName());
            }
        }

        LocalDate today = LocalDate.now();
        LocalDate staleCutoff = today.minusDays(4);
        LocalDate missedWorkoutCutoff = today.minusDays(7);
        List<DailyReadinessDtos.MemberRadarItem> radarItems = new ArrayList<>();

        for (Long memberId : memberIds) {
            DailyReadiness latest = latestByMember.get(memberId);
            Integer score = latest != null ? latest.getReadinessScore() : null;
            LocalDate lastDate = latest != null ? latest.getCheckDate() : null;
            LocalDate lastWorkout = lastWorkoutByMember.get(memberId);
            long daysSinceWorkout = lastWorkout != null ? ChronoUnit.DAYS.between(lastWorkout, today) : -1;
            int unreadNotes = unreadByMember.getOrDefault(memberId, 0);

            String risk;
            String reasonVi;
            String reasonEn;

            if ((score != null && score < 55) || unreadNotes >= 3) {
                risk = "HIGH";
                reasonVi = (score != null && score < 55)
                        ? "Chỉ số sẵn sàng thấp (" + score + "/100) — cần giảm tải và kiểm tra phục hồi."
                        : "Có " + unreadNotes + " ghi chú kỹ thuật chưa tiếp thu.";
                reasonEn = (score != null && score < 55)
                        ? "Low readiness score (" + score + "/100) — consider deload and recovery check."
                        : unreadNotes + " unacknowledged coaching notes pending.";
            } else if ((score != null && score < 75)
                    || unreadNotes >= 1
                    || (lastDate != null && lastDate.isBefore(staleCutoff))
                    || (lastWorkout != null && lastWorkout.isBefore(missedWorkoutCutoff))) {
                risk = "WATCH";
                if (lastWorkout != null && lastWorkout.isBefore(missedWorkoutCutoff)) {
                    reasonVi = "Đã " + daysSinceWorkout + " ngày chưa ghi nhật ký buổi tập mới.";
                    reasonEn = "No workout logged for " + daysSinceWorkout + " days.";
                } else if (unreadNotes >= 1) {
                    reasonVi = "Còn " + unreadNotes + " ghi chú HLV chưa xác nhận áp dụng.";
                    reasonEn = unreadNotes + " coaching note(s) awaiting acknowledgement.";
                } else {
                    reasonVi = "Phục hồi trung bình hoặc chưa cập nhật check-in gần đây.";
                    reasonEn = "Moderate readiness or check-in older than 4 days.";
                }
            } else {
                risk = "STABLE";
                reasonVi = "Trạng thái phục hồi ổn định, duy trì giáo án hiện tại.";
                reasonEn = "Recovery and adherence on track; continue current plan.";
            }

            String memberName = memberNames.getOrDefault(memberId, "Hội viên #" + memberId);

            radarItems.add(new DailyReadinessDtos.MemberRadarItem(
                    memberId,
                    memberName,
                    score,
                    lastDate,
                    unreadNotes,
                    risk,
                    reasonVi,
                    reasonEn
            ));
        }

        radarItems.sort(Comparator
                .comparingInt((DailyReadinessDtos.MemberRadarItem i) -> riskRank(i.riskLevel()))
                .thenComparingInt(i -> i.latestReadinessScore() == null ? 999 : i.latestReadinessScore()));

        int high = 0;
        int watch = 0;
        int stable = 0;
        for (DailyReadinessDtos.MemberRadarItem item : radarItems) {
            if ("HIGH".equals(item.riskLevel())) high++;
            else if ("WATCH".equals(item.riskLevel())) watch++;
            else stable++;
        }

        return new DailyReadinessDtos.TrainerRadarResponse(
                new DailyReadinessDtos.TrainerRadarSummary(radarItems.size(), high, watch, stable),
                radarItems
        );
    }

    public static int computeScore(double sleepHours, int sorenessLevel, int stressLevel, int energyLevel) {
        double sleepRatio = Math.min(1.0, Math.max(0.0, (sleepHours - 3.0) / 5.0));
        int sleepPts = (int) Math.round(sleepRatio * 35.0);
        int sorenessPts = (6 - sorenessLevel) * 5;
        int stressPts = (6 - stressLevel) * 4;
        int energyPts = energyLevel * 4;
        return Math.max(0, Math.min(100, sleepPts + sorenessPts + stressPts + energyPts));
    }

    public static String classifyStatus(int score) {
        if (score >= 75) return "READY";
        if (score >= 55) return "MODERATE";
        return "DELOAD";
    }

    private static String[] adviceFor(String status) {
        return switch (status) {
            case "READY" -> new String[]{
                    "Phục hồi tốt — sẵn sàng tập đúng giáo án hoặc tăng nhẹ tải.",
                    "Well recovered — ready for planned intensity or light progression."
            };
            case "MODERATE" -> new String[]{
                    "Phục hồi ở mức vừa — giữ chuẩn kỹ thuật, tránh đẩy RPE quá 8.5.",
                    "Moderate recovery — prioritize form and cap effort around RPE 8.5."
            };
            default -> new String[]{
                    "Nên giảm 10–15% khối lượng (deload nhẹ), ưu tiên giấc ngủ và giãn cơ.",
                    "Consider a 10–15% volume deload; prioritize sleep and mobility."
            };
        };
    }

    private static int riskRank(String risk) {
        if ("HIGH".equals(risk)) return 0;
        if ("WATCH".equals(risk)) return 1;
        return 2;
    }

    private DailyReadinessDtos.ReadinessItem toItem(DailyReadiness e) {
        String[] advice = adviceFor(e.getStatusCode());
        return new DailyReadinessDtos.ReadinessItem(
                e.getId(),
                e.getCheckDate(),
                e.getSleepHours().doubleValue(),
                e.getSorenessLevel(),
                e.getStressLevel(),
                e.getEnergyLevel(),
                e.getReadinessScore(),
                e.getStatusCode(),
                advice[0],
                advice[1],
                e.getNote(),
                e.getCreatedAt()
        );
    }
}
