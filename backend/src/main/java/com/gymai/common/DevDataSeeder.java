package com.gymai.common;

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
    private final PasswordEncoder passwordEncoder;

    public DevDataSeeder(
            UserRepository userRepository,
            TrainerProfileRepository trainerProfileRepository,
            MemberProfileRepository memberProfileRepository,
            VideoAnalysisRepository videoAnalysisRepository,
            RepResultRepository repResultRepository,
            WorkoutSessionRepository workoutSessionRepository,
            WorkoutSetRepository workoutSetRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.trainerProfileRepository = trainerProfileRepository;
        this.memberProfileRepository = memberProfileRepository;
        this.videoAnalysisRepository = videoAnalysisRepository;
        this.repResultRepository = repResultRepository;
        this.workoutSessionRepository = workoutSessionRepository;
        this.workoutSetRepository = workoutSetRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        seedUser("admin@gymai.vn", "Nguyễn Thế Kiên", Role.ADMIN);

        User pt = seedUser("pt.quan@gymai.vn", "Trần Minh Quân", Role.TRAINER);
        if (!trainerProfileRepository.existsById(pt.getId())) {
            TrainerProfile trainerProfile = new TrainerProfile(pt.getId());
            trainerProfile.setSpecialty("Sửa kỹ thuật Squat, Bench Press & Deadlift");
            trainerProfile.setBio("Huấn luyện viên sức mạnh 5 năm kinh nghiệm.");
            trainerProfileRepository.save(trainerProfile);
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

        if (workoutSessionRepository.count() == 0) {
            seedSampleWorkouts(member.getId());
        }
        if (videoAnalysisRepository.count() == 0) {
            seedSampleVideo(member.getId());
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

    private void seedSampleVideo(Long memberId) {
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

        VideoAnalysis video = new VideoAnalysis();
        video.setMemberId(memberId);
        video.setExercise(ExerciseType.SQUAT);
        video.setFps(10);
        video.setFrameCount(11);
        video.setKeypointsJson(sampleFramesJson);
        video.setRepCount(2);
        video.setAiFeedback("Phân tích Rule Engine cho bài SQUAT (2 rep): Rep 1 đạt chuẩn kỹ thuật (2.4s). Rep 2 cần lưu ý: Chụm gối (Knee Valgus).");
        video.setInEvalSet(true);
        video.setStatus(ReviewStatus.PENDING_REVIEW);
        video = videoAnalysisRepository.save(video);

        RepResult r1 = new RepResult();
        r1.setVideoAnalysisId(video.getId());
        r1.setRepIndex(1);
        r1.setDepthOk(true);
        r1.setKneeValgus(false);
        r1.setBackRounding(false);
        r1.setAsymmetry(false);
        r1.setDurationMs(2400);
        r1.setSlow(false);
        r1.setAiFlagged(false);

        RepResult r2 = new RepResult();
        r2.setVideoAnalysisId(video.getId());
        r2.setRepIndex(2);
        r2.setDepthOk(true);
        r2.setKneeValgus(true);
        r2.setBackRounding(false);
        r2.setAsymmetry(false);
        r2.setDurationMs(2800);
        r2.setSlow(false);
        r2.setAiFlagged(true);

        repResultRepository.saveAll(List.of(r1, r2));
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
