package com.gymai.common;

import com.gymai.modules.auditexplorer.SystemAuditEvent;
import com.gymai.modules.auditexplorer.SystemAuditEventRepository;
import com.gymai.modules.eval.VideoErrorType;
import com.gymai.modules.eval.VideoLabel;
import com.gymai.modules.eval.VideoLabelRepository;
import com.gymai.modules.user.Gender;
import com.gymai.modules.user.MemberProfile;
import com.gymai.modules.user.MemberProfileRepository;
import com.gymai.modules.user.Role;
import com.gymai.modules.user.TrainerProfile;
import com.gymai.modules.user.TrainerProfileRepository;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import com.gymai.modules.user.UserStatus;
import com.gymai.modules.video.ExerciseType;
import com.gymai.modules.video.RepResult;
import com.gymai.modules.video.RepResultRepository;
import com.gymai.modules.video.ReviewStatus;
import com.gymai.modules.video.VideoAnalysis;
import com.gymai.modules.video.VideoAnalysisRepository;
import com.gymai.modules.workout.WorkoutSession;
import com.gymai.modules.workout.WorkoutSessionRepository;
import com.gymai.modules.workout.WorkoutSessionStatus;
import com.gymai.modules.workout.WorkoutSet;
import com.gymai.modules.workout.WorkoutSetRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("!test & !prod")
public class DevDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DevDataSeeder.class);
    private static final String DEFAULT_PASSWORD = "Password123";

    private final UserRepository userRepository;
    private final TrainerProfileRepository trainerProfileRepository;
    private final MemberProfileRepository memberProfileRepository;
    private final VideoAnalysisRepository videoAnalysisRepository;
    private final RepResultRepository repResultRepository;
    private final WorkoutSessionRepository workoutSessionRepository;
    private final WorkoutSetRepository workoutSetRepository;
    private final VideoLabelRepository videoLabelRepository;
    private final SystemAuditEventRepository systemAuditEventRepository;
    private final PasswordEncoder passwordEncoder;

    public DevDataSeeder(
            UserRepository userRepository,
            TrainerProfileRepository trainerProfileRepository,
            MemberProfileRepository memberProfileRepository,
            VideoAnalysisRepository videoAnalysisRepository,
            RepResultRepository repResultRepository,
            WorkoutSessionRepository workoutSessionRepository,
            WorkoutSetRepository workoutSetRepository,
            VideoLabelRepository videoLabelRepository,
            SystemAuditEventRepository systemAuditEventRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.trainerProfileRepository = trainerProfileRepository;
        this.memberProfileRepository = memberProfileRepository;
        this.videoAnalysisRepository = videoAnalysisRepository;
        this.repResultRepository = repResultRepository;
        this.workoutSessionRepository = workoutSessionRepository;
        this.workoutSetRepository = workoutSetRepository;
        this.videoLabelRepository = videoLabelRepository;
        this.systemAuditEventRepository = systemAuditEventRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        User admin = seedUser("admin@gymai.vn", "Nguyễn Thế Kiên", Role.ADMIN);

        User pt = seedUser("pt.quan@gymai.vn", "Trần Minh Quân", Role.TRAINER);
        if (!trainerProfileRepository.existsById(pt.getId())) {
            TrainerProfile trainerProfile = new TrainerProfile(pt.getId());
            trainerProfile.setSpecialty("Sửa kỹ thuật Squat, Bench Press & Deadlift");
            trainerProfile.setBio("Huấn luyện viên sức mạnh 5 năm kinh nghiệm.");
            trainerProfileRepository.save(trainerProfile);
        }

        User ptLan = seedUser("pt.lan@gymai.vn", "Lê Thảo Lan", Role.TRAINER);
        if (!trainerProfileRepository.existsById(ptLan.getId())) {
            TrainerProfile trainerLanProfile = new TrainerProfile(ptLan.getId());
            trainerLanProfile.setSpecialty("Hypertrophy & phục hồi biên độ khớp");
            trainerLanProfile.setBio("Huấn luyện viên kiểm soát chuyển động và tối ưu biên độ ROM.");
            trainerProfileRepository.save(trainerLanProfile);
        }

        User member = seedUser("khang@gymai.vn", "Nguyễn Minh Khang", Role.MEMBER);
        if (!memberProfileRepository.existsById(member.getId())) {
            MemberProfile memberProfile = new MemberProfile(member.getId());
            memberProfile.setHeightCm(174);
            memberProfile.setWeightKg(new BigDecimal("72.50"));
            memberProfile.setBodyFatPct(new BigDecimal("16.50"));
            memberProfile.setGender(Gender.MALE);
            memberProfile.setBirthYear(2003);
            memberProfile.setTrainerId(pt.getId());
            memberProfileRepository.save(memberProfile);
        }

        User member2 = seedUser("linh@gymai.vn", "Phạm Mỹ Linh", Role.MEMBER);
        if (!memberProfileRepository.existsById(member2.getId())) {
            MemberProfile member2Profile = new MemberProfile(member2.getId());
            member2Profile.setHeightCm(162);
            member2Profile.setWeightKg(new BigDecimal("54.00"));
            member2Profile.setBodyFatPct(new BigDecimal("22.00"));
            member2Profile.setGender(Gender.FEMALE);
            member2Profile.setBirthYear(2004);
            member2Profile.setTrainerId(pt.getId());
            memberProfileRepository.save(member2Profile);
        }

        if (workoutSessionRepository.count() == 0) {
            seedSampleWorkouts(member.getId());
        }
        if (videoAnalysisRepository.count() == 0) {
            seedSampleVideosAndEvalLabels(member.getId(), member2.getId(), pt.getId(), ptLan.getId());
        }
        if (systemAuditEventRepository.count() == 0) {
            seedInitialAuditEvents(admin.getId(), admin.getFullName());
        }
    }

    private void seedSampleWorkouts(Long memberId) {
        LocalDate today = LocalDate.now();
        WorkoutSession s1 = new WorkoutSession();
        s1.setMemberId(memberId);
        s1.setSessionDate(today.minusDays(7));
        s1.setRawText("Squat 75kg 3 hiệp 5 cái RPE 7");
        s1.setParseAttempts(1);
        s1.setStatus(WorkoutSessionStatus.APPROVED);
        s1 = workoutSessionRepository.save(s1);

        WorkoutSet set1 = new WorkoutSet();
        set1.setSessionId(s1.getId());
        set1.setExercise(ExerciseType.SQUAT);
        set1.setSetNo(1);
        set1.setWeightKg(new BigDecimal("75.00"));
        set1.setReps(5);
        set1.setRpe(7);
        workoutSetRepository.save(set1);

        WorkoutSession s2 = new WorkoutSession();
        s2.setMemberId(memberId);
        s2.setSessionDate(today.minusDays(1));
        s2.setRawText("Squat 80kg 3 hiệp 5 cái RPE 8, Bench Press 60kg 3 hiệp 8 lần RPE 7");
        s2.setParseAttempts(1);
        s2.setStatus(WorkoutSessionStatus.PENDING_REVIEW);
        s2 = workoutSessionRepository.save(s2);

        WorkoutSet set2 = new WorkoutSet();
        set2.setSessionId(s2.getId());
        set2.setExercise(ExerciseType.SQUAT);
        set2.setSetNo(1);
        set2.setWeightKg(new BigDecimal("80.00"));
        set2.setReps(5);
        set2.setRpe(8);

        WorkoutSet set3 = new WorkoutSet();
        set3.setSessionId(s2.getId());
        set3.setExercise(ExerciseType.BENCH_PRESS);
        set3.setSetNo(2);
        set3.setWeightKg(new BigDecimal("60.00"));
        set3.setReps(8);
        set3.setRpe(7);
        workoutSetRepository.saveAll(List.of(set2, set3));
    }

    private void seedSampleVideosAndEvalLabels(Long member1Id, Long member2Id, Long pt1Id, Long pt2Id) {
        String sampleFramesJson = "["
                + "{\"frameIndex\":0,\"keypoints\":["
                + "{\"index\":11,\"name\":\"left_shoulder\",\"x\":0.42,\"y\":0.25,\"visibility\":0.98},"
                + "{\"index\":12,\"name\":\"right_shoulder\",\"x\":0.58,\"y\":0.25,\"visibility\":0.98},"
                + "{\"index\":23,\"name\":\"left_hip\",\"x\":0.43,\"y\":0.52,\"visibility\":0.98},"
                + "{\"index\":24,\"name\":\"right_hip\",\"x\":0.57,\"y\":0.52,\"visibility\":0.98},"
                + "{\"index\":25,\"name\":\"left_knee\",\"x\":0.42,\"y\":0.74,\"visibility\":0.98},"
                + "{\"index\":26,\"name\":\"right_knee\",\"x\":0.58,\"y\":0.74,\"visibility\":0.98},"
                + "{\"index\":27,\"name\":\"left_ankle\",\"x\":0.42,\"y\":0.95,\"visibility\":0.98},"
                + "{\"index\":28,\"name\":\"right_ankle\",\"x\":0.58,\"y\":0.95,\"visibility\":0.98}"
                + "]},"
                + "{\"frameIndex\":5,\"keypoints\":["
                + "{\"index\":11,\"name\":\"left_shoulder\",\"x\":0.44,\"y\":0.39,\"visibility\":0.98},"
                + "{\"index\":12,\"name\":\"right_shoulder\",\"x\":0.56,\"y\":0.39,\"visibility\":0.98},"
                + "{\"index\":23,\"name\":\"left_hip\",\"x\":0.41,\"y\":0.68,\"visibility\":0.98},"
                + "{\"index\":24,\"name\":\"right_hip\",\"x\":0.59,\"y\":0.68,\"visibility\":0.98},"
                + "{\"index\":25,\"name\":\"left_knee\",\"x\":0.45,\"y\":0.73,\"visibility\":0.98},"
                + "{\"index\":26,\"name\":\"right_knee\",\"x\":0.55,\"y\":0.73,\"visibility\":0.98},"
                + "{\"index\":27,\"name\":\"left_ankle\",\"x\":0.41,\"y\":0.95,\"visibility\":0.98},"
                + "{\"index\":28,\"name\":\"right_ankle\",\"x\":0.59,\"y\":0.95,\"visibility\":0.98}"
                + "]},"
                + "{\"frameIndex\":10,\"keypoints\":["
                + "{\"index\":11,\"name\":\"left_shoulder\",\"x\":0.42,\"y\":0.25,\"visibility\":0.98},"
                + "{\"index\":12,\"name\":\"right_shoulder\",\"x\":0.58,\"y\":0.25,\"visibility\":0.98},"
                + "{\"index\":23,\"name\":\"left_hip\",\"x\":0.43,\"y\":0.52,\"visibility\":0.98},"
                + "{\"index\":24,\"name\":\"right_hip\",\"x\":0.57,\"y\":0.52,\"visibility\":0.98},"
                + "{\"index\":25,\"name\":\"left_knee\",\"x\":0.42,\"y\":0.74,\"visibility\":0.98},"
                + "{\"index\":26,\"name\":\"right_knee\",\"x\":0.58,\"y\":0.74,\"visibility\":0.98},"
                + "{\"index\":27,\"name\":\"left_ankle\",\"x\":0.42,\"y\":0.95,\"visibility\":0.98},"
                + "{\"index\":28,\"name\":\"right_ankle\",\"x\":0.58,\"y\":0.95,\"visibility\":0.98}"
                + "]}]";

        // Video 1: PENDING_REVIEW cho hàng đợi PT & workload count
        VideoAnalysis v1 = new VideoAnalysis();
        v1.setMemberId(member1Id);
        v1.setExercise(ExerciseType.SQUAT);
        v1.setFps(10);
        v1.setFrameCount(11);
        v1.setKeypointsJson(sampleFramesJson);
        v1.setRepCount(2);
        v1.setAiFeedback("Phân tích Rule Engine cho bài SQUAT (2 rep): Rep 1 đạt chuẩn kỹ thuật (2.4s). Rep 2 cần lưu ý: Chụm gối (Knee Valgus).");
        v1.setInEvalSet(false);
        v1.setStatus(ReviewStatus.PENDING_REVIEW);
        v1 = videoAnalysisRepository.save(v1);

        repResultRepository.saveAll(List.of(
                buildRep(v1.getId(), 1, true, false, false, false, 2400, false),
                buildRep(v1.getId(), 2, true, true, false, false, 2800, true)
        ));

        // Video 2: REVISED (PT chỉnh sửa nhận định AI -> aiPtDisagreed = PT_REVIEW)
        VideoAnalysis v2 = new VideoAnalysis();
        v2.setMemberId(member2Id);
        v2.setExercise(ExerciseType.DEADLIFT);
        v2.setFps(10);
        v2.setFrameCount(11);
        v2.setKeypointsJson(sampleFramesJson);
        v2.setRepCount(1);
        v2.setAiFeedback("Deadlift (1 rep): Phát hiện gập lưng nhẹ ở đáy rep.");
        v2.setFinalFeedback("PT điều chỉnh: Góc lưng trong giới hạn an toàn cho tạng người, cần giữ cằm trung tính.");
        v2.setInEvalSet(true);
        v2.setStatus(ReviewStatus.REVISED);
        v2.setReviewedBy(pt1Id);
        v2 = videoAnalysisRepository.save(v2);

        repResultRepository.save(buildRep(v2.getId(), 1, true, false, true, false, 2500, true));

        // Video 3: APPROVED trong Eval Set + 2 PT gắn nhãn ẩn danh (tạo TP & FP/BLIND_EVAL cho Precision/Recall)
        VideoAnalysis v3 = new VideoAnalysis();
        v3.setMemberId(member1Id);
        v3.setExercise(ExerciseType.BENCH_PRESS);
        v3.setFps(10);
        v3.setFrameCount(11);
        v3.setKeypointsJson(sampleFramesJson);
        v3.setRepCount(1);
        v3.setAiFeedback("Bench Press (1 rep): Chưa đủ biên độ hạ tạ và lệch hai bên nhẹ.");
        v3.setFinalFeedback("PT xác nhận cần hạ thanh đòn chạm ngực nhẹ nhàng hơn.");
        v3.setInEvalSet(true);
        v3.setStatus(ReviewStatus.APPROVED);
        v3.setReviewedBy(pt1Id);
        v3 = videoAnalysisRepository.save(v3);

        repResultRepository.save(buildRep(v3.getId(), 1, false, false, false, true, 2200, true));

        videoLabelRepository.saveAll(List.of(
                buildLabel(v3.getId(), pt1Id, 1, VideoErrorType.SHALLOW_DEPTH, true),
                buildLabel(v3.getId(), pt2Id, 1, VideoErrorType.SHALLOW_DEPTH, true),
                buildLabel(v3.getId(), pt1Id, 1, VideoErrorType.ASYMMETRY, false),
                buildLabel(v3.getId(), pt2Id, 1, VideoErrorType.ASYMMETRY, false)
        ));
    }

    private RepResult buildRep(
            Long videoId,
            int repIndex,
            boolean depthOk,
            boolean kneeValgus,
            boolean backRounding,
            boolean asymmetry,
            int durationMs,
            boolean aiFlagged
    ) {
        RepResult r = new RepResult();
        r.setVideoAnalysisId(videoId);
        r.setRepIndex(repIndex);
        r.setDepthOk(depthOk);
        r.setKneeValgus(kneeValgus);
        r.setBackRounding(backRounding);
        r.setAsymmetry(asymmetry);
        r.setDurationMs(durationMs);
        r.setSlow(durationMs > 3500);
        r.setAiFlagged(aiFlagged);
        return r;
    }

    private VideoLabel buildLabel(Long videoId, Long trainerId, int repIndex, VideoErrorType type, boolean isError) {
        VideoLabel l = new VideoLabel();
        l.setVideoAnalysisId(videoId);
        l.setTrainerId(trainerId);
        l.setRepIndex(repIndex);
        l.setErrorType(type);
        l.setError(isError);
        return l;
    }

    private void seedInitialAuditEvents(Long adminId, String adminName) {
        systemAuditEventRepository.saveAll(List.of(
                new SystemAuditEvent(
                        adminId, adminName, "UPDATE_KB_THRESHOLD", "kb_exercises", "SQUAT",
                        "INFO", "target=90.0deg, minRom=55.0deg, torsoMax=45.0deg"
                ),
                new SystemAuditEvent(
                        adminId, adminName, "UPDATE_KB_FAULT", "kb_faults", "1",
                        "INFO", "Synced SQUAT/SHALLOW_DEPTH coaching cue"
                )
        ));
    }

    private User seedUser(String email, String fullName, Role role) {
        return userRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
            User user = new User();
            user.setEmail(email);
            user.setPasswordHash(passwordEncoder.encode(DEFAULT_PASSWORD));
            user.setFullName(fullName);
            user.setRole(role);
            user.setStatus(UserStatus.ACTIVE);
            User saved = userRepository.save(user);
            log.info("Seeded dev {} account: {}", role, email);
            return saved;
        });
    }
}
