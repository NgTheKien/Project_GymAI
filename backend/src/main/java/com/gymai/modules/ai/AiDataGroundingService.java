package com.gymai.modules.ai;

import com.gymai.modules.auth.AuthenticatedUser;
import com.gymai.modules.kb.KbExercise;
import com.gymai.modules.kb.KbExerciseRepository;
import com.gymai.modules.progress.ProgressAlert;
import com.gymai.modules.progress.ProgressAlertRepository;
import com.gymai.modules.user.MemberProfile;
import com.gymai.modules.user.MemberProfileRepository;
import com.gymai.modules.user.Role;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import com.gymai.modules.video.ExerciseType;
import com.gymai.modules.video.RepResult;
import com.gymai.modules.video.RepResultRepository;
import com.gymai.modules.video.VideoAnalysis;
import com.gymai.modules.video.VideoAnalysisRepository;
import com.gymai.modules.video.VideoRuleEngine;
import com.gymai.modules.workout.WorkoutService;
import com.gymai.modules.workout.WorkoutSession;
import com.gymai.modules.workout.WorkoutSessionRepository;
import com.gymai.modules.workout.WorkoutSessionStatus;
import com.gymai.modules.workout.WorkoutSet;
import com.gymai.modules.workout.WorkoutSetRepository;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AiDataGroundingService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final UserRepository userRepository;
    private final MemberProfileRepository memberProfileRepository;
    private final WorkoutSessionRepository workoutSessionRepository;
    private final WorkoutSetRepository workoutSetRepository;
    private final VideoAnalysisRepository videoAnalysisRepository;
    private final RepResultRepository repResultRepository;
    private final ProgressAlertRepository progressAlertRepository;
    private final PiiMaskingService piiMaskingService;
    private final KbExerciseRepository kbExerciseRepository;

    public AiDataGroundingService(
            UserRepository userRepository,
            MemberProfileRepository memberProfileRepository,
            WorkoutSessionRepository workoutSessionRepository,
            WorkoutSetRepository workoutSetRepository,
            VideoAnalysisRepository videoAnalysisRepository,
            RepResultRepository repResultRepository,
            ProgressAlertRepository progressAlertRepository,
            PiiMaskingService piiMaskingService,
            KbExerciseRepository kbExerciseRepository
    ) {
        this.userRepository = userRepository;
        this.memberProfileRepository = memberProfileRepository;
        this.workoutSessionRepository = workoutSessionRepository;
        this.workoutSetRepository = workoutSetRepository;
        this.videoAnalysisRepository = videoAnalysisRepository;
        this.repResultRepository = repResultRepository;
        this.progressAlertRepository = progressAlertRepository;
        this.piiMaskingService = piiMaskingService;
        this.kbExerciseRepository = kbExerciseRepository;
    }

    public record GroundedContext(
            String structuredFactBlock,
            String deterministicReplyVi,
            Set<String> piiTokensToMask
    ) {
    }

    @Transactional(readOnly = true)
    public GroundedContext buildMemberContext(AuthenticatedUser principal, String question) {
        User user = userRepository.findById(principal.id()).orElse(null);
        if (user == null || principal.role() != Role.MEMBER) {
            String msg = "Trợ lý cá nhân hóa chỉ áp dụng cho tài khoản Hội viên (MEMBER).";
            return new GroundedContext(msg, msg, Set.of());
        }

        Set<String> piiTokens = new java.util.LinkedHashSet<>();
        if (user.getFullName() != null && !user.getFullName().isBlank()) {
            piiTokens.add(user.getFullName());
        }
        if (user.getEmail() != null && !user.getEmail().isBlank()) {
            piiTokens.add(user.getEmail());
        }

        StringBuilder facts = new StringBuilder();
        LocalDate today = LocalDate.now(VN_ZONE);
        facts.append("Ngày hiện tại: ").append(today).append('\n');

        MemberProfile profile = memberProfileRepository.findById(user.getId()).orElse(null);
        if (profile != null) {
            facts.append("- Chỉ số cơ thể: ");
            facts.append(profile.getHeightCm() != null ? profile.getHeightCm() + " cm, " : "");
            facts.append(profile.getWeightKg() != null ? profile.getWeightKg() + " kg. " : "chưa cập nhật cân nặng. ");
            facts.append(profile.getTrainerId() != null ? "Đã có PT phụ trách.\n" : "Chưa có PT phụ trách (tự duyệt tự động).\n");
        }

        List<WorkoutSession> sessions = workoutSessionRepository
                .findByMemberIdOrderBySessionDateDescCreatedAtDesc(user.getId())
                .stream()
                .filter(s -> s.getStatus() != WorkoutSessionStatus.PARSE_FAILED)
                .toList();

        LocalDate sevenDaysAgo = today.minusDays(7);
        long sessionsLast7Days = sessions.stream()
                .filter(s -> !s.getSessionDate().isBefore(sevenDaysAgo))
                .count();

        Map<ExerciseType, Double> best1Rm = new LinkedHashMap<>();
        if (!sessions.isEmpty()) {
            List<Long> sessionIds = sessions.stream().map(WorkoutSession::getId).toList();
            List<WorkoutSet> allSets = workoutSetRepository.findBySessionIdInOrderBySessionIdAscSetNoAscIdAsc(sessionIds);
            for (WorkoutSet set : allSets) {
                double est = WorkoutService.calculateEpley1Rm(set.getWeightKg(), set.getReps());
                best1Rm.merge(set.getExercise(), est, Math::max);
            }
        }

        facts.append(String.format(Locale.US,
                "- Nhật ký tập luyện: tổng %d buổi đã lưu (%d buổi trong 7 ngày qua). ",
                sessions.size(), sessionsLast7Days));
        if (best1Rm.isEmpty()) {
            facts.append("Chưa có dữ liệu 1RM Epley.\n");
        } else {
            String oneRmSummary = best1Rm.entrySet().stream()
                    .map(e -> e.getKey().name() + ": " + e.getValue() + " kg")
                    .collect(Collectors.joining(", "));
            facts.append("1RM Epley cao nhất: ").append(oneRmSummary).append(".\n");
        }

        List<VideoAnalysis> videos = videoAnalysisRepository.findByMemberIdOrderByCreatedAtDesc(user.getId());
        String latestVideoSummary = "Chưa có video phân tích kỹ thuật nào.";
        if (!videos.isEmpty()) {
            VideoAnalysis latest = videos.get(0);
            String exLabel = latest.getExerciseNameVi() != null ? latest.getExerciseNameVi() : latest.getExercise().name();
            List<RepResult> reps = repResultRepository.findByVideoAnalysisIdOrderByRepIndexAsc(latest.getId());
            List<String> repNotes = reps.stream()
                    .map(r -> VideoRuleEngine.buildRepSummaryVi(
                            r.getRepIndex(), r.isDepthOk(), r.isKneeValgus(),
                            r.isBackRounding(), r.isAsymmetry(), r.getDurationMs(), r.isSlow()))
                    .toList();
            latestVideoSummary = String.format(Locale.US,
                    "Phiên video gần nhất (%s, %d rep, trạng thái %s): %s%s",
                    exLabel,
                    latest.getRepCount(),
                    latest.getStatus().name(),
                    String.join(" ", repNotes),
                    latest.getFinalFeedback() != null && !latest.getFinalFeedback().isBlank()
                            ? " | Ghi chú PT: " + latest.getFinalFeedback()
                            : ""
            );
            facts.append("- ").append(latestVideoSummary).append('\n');
        } else {
            facts.append("- Video kỹ thuật: ").append(latestVideoSummary).append('\n');
        }

        List<ProgressAlert> alerts = progressAlertRepository.findByMemberIdOrderByCreatedAtDescIdDesc(user.getId());
        long unreadAlerts = alerts.stream().filter(a -> !a.isRead()).count();
        String alertSummary = alerts.isEmpty()
                ? "Không có cảnh báo bất thường."
                : String.format(Locale.US, "Có %d cảnh báo (%d chưa đọc): %s",
                        alerts.size(), unreadAlerts, alerts.get(0).getMessage());
        facts.append("- Cảnh báo tập luyện: ").append(alertSummary).append('\n');

        String safeFacts = piiMaskingService.mask(facts.toString(), piiTokens);
        String fallbackReply = buildDirectVietnameseReply(
                question, sessions.size(), sessionsLast7Days, best1Rm, latestVideoSummary, alertSummary
        );
        return new GroundedContext(safeFacts, fallbackReply, piiTokens);
    }

    private String buildDirectVietnameseReply(
            String question,
            int totalSessions,
            long sessionsLast7Days,
            Map<ExerciseType, Double> best1Rm,
            String latestVideoSummary,
            String alertSummary
    ) {
        String q = question == null ? "" : question.toLowerCase(Locale.ROOT);
        StringBuilder sb = new StringBuilder();

        if (q.contains("lỗi") || q.contains("squat") || q.contains("bench") || q.contains("deadlift") || q.contains("video")) {
            sb.append(latestVideoSummary).append(' ');
            if (!best1Rm.isEmpty()) {
                sb.append("Chỉ số 1RM Epley hiện tại: ")
                        .append(best1Rm.entrySet().stream()
                                .map(e -> e.getKey().name() + " " + e.getValue() + " kg")
                                .collect(Collectors.joining(", ")))
                        .append(". ");
            }
            sb.append(alertSummary);
            return sb.toString().trim();
        }

        sb.append(String.format(Locale.US,
                "Trong 7 ngày qua bạn đã hoàn thành %d buổi tập (tổng %d buổi đã lưu). ",
                sessionsLast7Days, totalSessions));
        if (!best1Rm.isEmpty()) {
            sb.append("1RM Epley cao nhất: ")
                    .append(best1Rm.entrySet().stream()
                            .map(e -> e.getKey().name() + " " + e.getValue() + " kg")
                            .collect(Collectors.joining(", ")))
                    .append(". ");
        }
        sb.append(latestVideoSummary).append(' ').append(alertSummary);
        return sb.toString().trim();
    }
}
