package com.gymai.modules.progress;

import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.progress.ProgressDtos.ExerciseProgressSummary;
import com.gymai.modules.progress.ProgressDtos.OneRmDataPoint;
import com.gymai.modules.progress.ProgressDtos.OneRmProgressResponse;
import com.gymai.modules.progress.ProgressDtos.ProgressAlertDto;
import com.gymai.modules.user.Role;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import com.gymai.modules.user.UserStatus;
import com.gymai.modules.video.ExerciseType;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import com.gymai.modules.workout.WorkoutService;
import com.gymai.modules.workout.WorkoutSession;
import com.gymai.modules.workout.WorkoutSessionRepository;
import com.gymai.modules.workout.WorkoutSessionStatus;
import com.gymai.modules.workout.WorkoutSet;
import com.gymai.modules.workout.WorkoutSetRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProgressService {

    private static final Logger log = LoggerFactory.getLogger(ProgressService.class);

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final int MISSED_SESSION_DAYS_THRESHOLD = 5;
    private static final double FAST_LOAD_PCT_THRESHOLD = 10.0;
    private static final double PLATEAU_DELTA_KG_THRESHOLD = 1.0;

    private final WorkoutSessionRepository sessionRepository;
    private final WorkoutSetRepository setRepository;
    private final ProgressAlertRepository alertRepository;
    private final UserRepository userRepository;

    public ProgressService(
            WorkoutSessionRepository sessionRepository,
            WorkoutSetRepository setRepository,
            ProgressAlertRepository alertRepository,
            UserRepository userRepository
    ) {
        this.sessionRepository = sessionRepository;
        this.setRepository = setRepository;
        this.alertRepository = alertRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public OneRmProgressResponse getOneRmProgress(Long memberId, ExerciseType filterExercise) {
        List<OneRmDataPoint> allPoints = computeTimelinePoints(memberId);

        Map<String, ExerciseProgressSummary> summaries = new LinkedHashMap<>();
        double big3Total = 0.0;

        for (ExerciseType ex : ExerciseType.values()) {
            List<OneRmDataPoint> exPoints = allPoints.stream()
                    .filter(p -> p.exercise() == ex)
                    .toList();

            if (exPoints.isEmpty()) {
                summaries.put(ex.name(), new ExerciseProgressSummary(ex, null, null, 0.0, 0.0, null, 0));
                continue;
            }

            double start1Rm = exPoints.get(0).estimated1Rm();
            double current1Rm = exPoints.get(exPoints.size() - 1).estimated1Rm();
            double bestWeight = exPoints.stream()
                    .mapToDouble(OneRmDataPoint::topWeightKg)
                    .max()
                    .orElse(0.0);
            double deltaKg = round1(current1Rm - start1Rm);
            double deltaPct = start1Rm > 0 ? round1((deltaKg / start1Rm) * 100.0) : 0.0;
            big3Total += current1Rm;

            summaries.put(ex.name(), new ExerciseProgressSummary(
                    ex,
                    current1Rm,
                    start1Rm,
                    deltaKg,
                    deltaPct,
                    bestWeight,
                    exPoints.size()
            ));
        }

        List<OneRmDataPoint> filteredSeries = filterExercise == null
                ? allPoints
                : allPoints.stream().filter(p -> p.exercise() == filterExercise).toList();

        return new OneRmProgressResponse(
                List.copyOf(filteredSeries),
                Map.copyOf(summaries),
                round1(big3Total)
        );
    }

    @Scheduled(cron = "0 0 0 * * *", zone = "Asia/Ho_Chi_Minh")
    @Transactional
    public int runDailyAlertScan() {
        List<User> activeMembers = userRepository.findByRoleAndStatus(Role.MEMBER, UserStatus.ACTIVE);
        for (User member : activeMembers) {
            evaluateRulesAndPersistNewAlerts(member.getId());
        }
        log.info("daily_alert_scan completed activeMembersScanned={}", activeMembers.size());
        return activeMembers.size();
    }

    @Transactional
    public List<ProgressAlertDto> evaluateAndListAlerts(Long memberId) {
        evaluateRulesAndPersistNewAlerts(memberId);
        return alertRepository.findByMemberIdOrderByCreatedAtDescIdDesc(memberId)
                .stream()
                .map(this::toAlertDto)
                .toList();
    }

    @Transactional
    public ProgressAlertDto markAlertRead(Long memberId, Long alertId) {
        ProgressAlert alert = alertRepository.findById(alertId)
                .orElseThrow(() -> new GymAiException(ErrorCode.NOT_FOUND, "Không tìm thấy cảnh báo."));
        if (!alert.getMemberId().equals(memberId)) {
            throw new GymAiException(ErrorCode.FORBIDDEN, "Access denied");
        }
        alert.setRead(true);
        return toAlertDto(alertRepository.save(alert));
    }

    @Transactional
    public List<ProgressAlertDto> markAllAlertsRead(Long memberId) {
        List<ProgressAlert> alerts = alertRepository.findByMemberIdOrderByCreatedAtDescIdDesc(memberId);
        for (ProgressAlert alert : alerts) {
            if (!alert.isRead()) {
                alert.setRead(true);
            }
        }
        alertRepository.saveAll(alerts);
        return alerts.stream().map(this::toAlertDto).toList();
    }

    private void evaluateRulesAndPersistNewAlerts(Long memberId) {
        List<WorkoutSession> validSessions = sessionRepository
                .findByMemberIdOrderBySessionDateDescCreatedAtDesc(memberId)
                .stream()
                .filter(s -> s.getStatus() != WorkoutSessionStatus.PARSE_FAILED)
                .toList();

        if (validSessions.isEmpty()) {
            return;
        }

        Instant dedupWindow = Instant.now().minus(3, ChronoUnit.DAYS);

        // Rule 1: MISSED_SESSION (>= 5 days since last logged workout)
        LocalDate latestDate = validSessions.get(0).getSessionDate();
        LocalDate today = LocalDate.now(VN_ZONE);
        long daysSinceLast = ChronoUnit.DAYS.between(latestDate, today);
        if (daysSinceLast >= MISSED_SESSION_DAYS_THRESHOLD
                && !alertRepository.existsByMemberIdAndTypeAndCreatedAtAfter(memberId, AlertType.MISSED_SESSION, dedupWindow)) {
            ProgressAlert alert = new ProgressAlert();
            alert.setMemberId(memberId);
            alert.setType(AlertType.MISSED_SESSION);
            alert.setMessage(String.format(
                    Locale.US,
                    "Bạn đã nghỉ %d ngày kể từ buổi tập gần nhất (%s). Hãy lên lịch 1 buổi nhẹ 50–65%% 1RM để duy trì cảm giác khớp và nhịp độ.",
                    daysSinceLast,
                    latestDate
            ));
            alertRepository.save(alert);
        }

        List<OneRmDataPoint> points = computeTimelinePoints(memberId);

        // Rule 2: FAST_LOAD_INCREASE (> 10% jump between two consecutive sessions of same exercise)
        for (ExerciseType ex : ExerciseType.values()) {
            List<OneRmDataPoint> exPoints = points.stream().filter(p -> p.exercise() == ex).toList();
            if (exPoints.size() >= 2) {
                OneRmDataPoint prev = exPoints.get(exPoints.size() - 2);
                OneRmDataPoint curr = exPoints.get(exPoints.size() - 1);
                if (prev.estimated1Rm() > 0) {
                    double jumpPct = ((curr.estimated1Rm() - prev.estimated1Rm()) / prev.estimated1Rm()) * 100.0;
                    if (jumpPct > FAST_LOAD_PCT_THRESHOLD
                            && !alertRepository.existsByMemberIdAndTypeAndCreatedAtAfter(
                                    memberId, AlertType.FAST_LOAD_INCREASE, dedupWindow)) {
                        ProgressAlert alert = new ProgressAlert();
                        alert.setMemberId(memberId);
                        alert.setType(AlertType.FAST_LOAD_INCREASE);
                        alert.setMessage(String.format(
                                Locale.US,
                                "1RM ước tính bài %s tăng %.1f%% (từ %.1f kg lên %.1f kg) chỉ sau 1 buổi. Mức tăng vượt ngưỡng an toàn 10%% — hãy quay video kiểm tra form và giữ mức tăng 2,5–5%% mỗi tuần.",
                                formatExerciseVi(ex),
                                jumpPct,
                                prev.estimated1Rm(),
                                curr.estimated1Rm()
                        ));
                        alertRepository.save(alert);
                        break;
                    }
                }
            }
        }

        // Rule 3: PLATEAU (3 consecutive sessions with <= 1.0 kg net 1RM gain)
        for (ExerciseType ex : ExerciseType.values()) {
            List<OneRmDataPoint> exPoints = points.stream().filter(p -> p.exercise() == ex).toList();
            if (exPoints.size() >= 3) {
                OneRmDataPoint p1 = exPoints.get(exPoints.size() - 3);
                OneRmDataPoint p2 = exPoints.get(exPoints.size() - 2);
                OneRmDataPoint p3 = exPoints.get(exPoints.size() - 1);
                double span = Math.max(p1.estimated1Rm(), Math.max(p2.estimated1Rm(), p3.estimated1Rm()))
                        - Math.min(p1.estimated1Rm(), Math.min(p2.estimated1Rm(), p3.estimated1Rm()));
                if (span <= PLATEAU_DELTA_KG_THRESHOLD
                        && !alertRepository.existsByMemberIdAndTypeAndCreatedAtAfter(
                                memberId, AlertType.PLATEAU, dedupWindow)) {
                    ProgressAlert alert = new ProgressAlert();
                    alert.setMemberId(memberId);
                    alert.setType(AlertType.PLATEAU);
                    alert.setMessage(String.format(
                            Locale.US,
                            "Chỉ số 1RM bài %s đang đi ngang quanh mức %.1f kg qua 3 buổi gần nhất. Gợi ý: giảm tải nhẹ 10%% trong 1 tuần (deload) hoặc tập chậm pha hạ tạ 3 giây để vượt ngưỡng.",
                            formatExerciseVi(ex),
                            p3.estimated1Rm()
                    ));
                    alertRepository.save(alert);
                    break;
                }
            }
        }
    }

    private List<OneRmDataPoint> computeTimelinePoints(Long memberId) {
        List<WorkoutSession> sessions = sessionRepository
                .findByMemberIdOrderBySessionDateDescCreatedAtDesc(memberId)
                .stream()
                .filter(s -> s.getStatus() != WorkoutSessionStatus.PARSE_FAILED)
                .toList();

        if (sessions.isEmpty()) {
            return List.of();
        }

        List<Long> sessionIds = sessions.stream().map(WorkoutSession::getId).toList();
        Map<Long, LocalDate> dateBySessionId = sessions.stream()
                .collect(Collectors.toMap(WorkoutSession::getId, WorkoutSession::getSessionDate));

        List<WorkoutSet> allSets = setRepository.findBySessionIdInOrderBySessionIdAscSetNoAscIdAsc(sessionIds);
        if (allSets.isEmpty()) {
            return List.of();
        }

        record DateExerciseKey(LocalDate date, ExerciseType exercise) {
        }

        Map<DateExerciseKey, List<WorkoutSet>> grouped = new LinkedHashMap<>();
        for (WorkoutSet set : allSets) {
            LocalDate date = dateBySessionId.get(set.getSessionId());
            if (date == null) {
                continue;
            }
            grouped.computeIfAbsent(new DateExerciseKey(date, set.getExercise()), k -> new ArrayList<>())
                    .add(set);
        }

        return grouped.entrySet().stream()
                .sorted(Comparator
                        .comparing((Map.Entry<DateExerciseKey, List<WorkoutSet>> e) -> e.getKey().date())
                        .thenComparing(e -> e.getKey().exercise().ordinal()))
                .map(entry -> {
                    DateExerciseKey key = entry.getKey();
                    List<WorkoutSet> sets = entry.getValue();
                    double max1Rm = sets.stream()
                            .mapToDouble(s -> WorkoutService.calculateEpley1Rm(s.getWeightKg(), s.getReps()))
                            .max()
                            .orElse(0.0);
                    double topWeight = sets.stream()
                            .mapToDouble(s -> s.getWeightKg().doubleValue())
                            .max()
                            .orElse(0.0);
                    double volume = sets.stream()
                            .mapToDouble(s -> s.getWeightKg().doubleValue() * s.getReps())
                            .sum();
                    double avgRpe = sets.stream()
                            .mapToInt(WorkoutSet::getRpe)
                            .average()
                            .orElse(0.0);

                    return new OneRmDataPoint(
                            key.date(),
                            key.exercise(),
                            round1(max1Rm),
                            round1(topWeight),
                            round1(volume),
                            round1(avgRpe)
                    );
                })
                .toList();
    }

    private ProgressAlertDto toAlertDto(ProgressAlert alert) {
        return switch (alert.getType()) {
            case FAST_LOAD_INCREASE -> new ProgressAlertDto(
                    alert.getId(),
                    alert.getType(),
                    "HIGH",
                    "Cảnh báo tăng tải nhanh (>10%)",
                    alert.getMessage(),
                    "Quay video kiểm tra kỹ thuật trước khi tăng thêm tạ",
                    alert.isRead(),
                    alert.getCreatedAt()
            );
            case PLATEAU -> new ProgressAlertDto(
                    alert.getId(),
                    alert.getType(),
                    "MEDIUM",
                    "Chững mức tạ (Plateau 3 buổi)",
                    alert.getMessage(),
                    "Điều chỉnh tempo hoặc thực hiện 1 tuần giảm tải nhẹ",
                    alert.isRead(),
                    alert.getCreatedAt()
            );
            case MISSED_SESSION -> new ProgressAlertDto(
                    alert.getId(),
                    alert.getType(),
                    "LOW",
                    "Nhắc nhở duy trì lịch tập",
                    alert.getMessage(),
                    "Ghi lại buổi tập hôm nay để giữ chuỗi tiến độ",
                    alert.isRead(),
                    alert.getCreatedAt()
            );
        };
    }

    private String formatExerciseVi(ExerciseType ex) {
        return switch (ex) {
            case SQUAT -> "Squat";
            case BENCH_PRESS -> "Bench Press";
            case DEADLIFT -> "Deadlift";
        };
    }

    private double round1(double val) {
        return Math.round(val * 10.0) / 10.0;
    }
}
