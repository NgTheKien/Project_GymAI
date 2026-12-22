package com.gymai.modules.ai;

import static org.assertj.core.api.Assertions.assertThat;

import com.gymai.modules.video.ExerciseType;
import com.gymai.modules.workout.WorkoutDtos.ParseWorkoutRequest;
import com.gymai.modules.workout.WorkoutDtos.ParseWorkoutResponse;
import com.gymai.modules.workout.WorkoutService;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class WorkoutParserAndTelemetryTest {

    @Autowired private WorkoutService workoutService;
    @Autowired private AiCallLogRepository aiCallLogRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(10);
    private Long memberId;

    @BeforeEach
    void setup() {
        cleanDb();
        jdbcTemplate.update(
                "INSERT INTO users (email, password_hash, full_name, role, status) VALUES (?, ?, ?, 'MEMBER', 'ACTIVE')",
                "parser.member@gymai.vn", encoder.encode("Secret123"), "Trần Minh Tuấn"
        );
        memberId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, "parser.member@gymai.vn");
    }

    @AfterEach
    void cleanDb() {
        aiCallLogRepository.deleteAll();
        jdbcTemplate.execute("DELETE FROM workout_sets");
        jdbcTemplate.execute("DELETE FROM workout_sessions");
        jdbcTemplate.execute("DELETE FROM member_profiles");
        jdbcTemplate.execute("DELETE FROM users");
    }

    @Test
    void parsesVietnameseSlangCommaDecimalsMultiExerciseRpeAndMasksPii() {
        String raw = "Tran Minh Tuan sdt 0912345678 hom nay gánh tạ 82,5kg 3x5 RPE: 8.5, đẩy ngực 60.5kg 2x8 rpe=7 và kéo lưng 110kg 1x5";
        ParseWorkoutResponse res = workoutService.parse(memberId, new ParseWorkoutRequest(raw, null));

        assertThat(res.status()).isEqualTo("PARSED");
        assertThat(res.maskedText())
                .doesNotContain("Tran Minh Tuan")
                .doesNotContain("0912345678")
                .contains("[NAME]")
                .contains("[PHONE]");

        // 3 + 2 + 1 = 6 expanded sets
        assertThat(res.sets()).hasSize(6);
        assertThat(res.sets().get(0).exercise()).isEqualTo(ExerciseType.SQUAT);
        assertThat(res.sets().get(0).weightKg()).isEqualByComparingTo(new BigDecimal("82.50"));
        assertThat(res.sets().get(0).reps()).isEqualTo(5);
        assertThat(res.sets().get(0).rpe()).isEqualTo(9); // 8.5 rounded -> 9

        assertThat(res.sets().get(3).exercise()).isEqualTo(ExerciseType.BENCH_PRESS);
        assertThat(res.sets().get(3).weightKg()).isEqualByComparingTo(new BigDecimal("60.50"));
        assertThat(res.sets().get(3).reps()).isEqualTo(8);
        assertThat(res.sets().get(3).rpe()).isEqualTo(7);

        assertThat(res.sets().get(5).exercise()).isEqualTo(ExerciseType.DEADLIFT);
        assertThat(res.sets().get(5).weightKg()).isEqualByComparingTo(new BigDecimal("110.00"));
        assertThat(res.sets().get(5).reps()).isEqualTo(5);

        List<AiCallLog> logs = aiCallLogRepository.findAll();
        assertThat(logs).isNotEmpty();
        assertThat(logs.get(logs.size() - 1).getFeature()).isEqualTo("workout_parse");
        assertThat(logs.get(logs.size() - 1).getStatus()).isEqualTo("FALLBACK");
    }

    @Test
    void returnsCleanParseFailedAndLogsTelemetryOnUnparseableInput() {
        ParseWorkoutResponse res = workoutService.parse(
                memberId,
                new ParseWorkoutRequest("hom nay di uong ca phe voi ban be khong tap gi", null)
        );

        assertThat(res.status()).isEqualTo("PARSE_FAILED");
        assertThat(res.sets()).isEmpty();
        assertThat(res.parsedJson()).isNull();

        List<AiCallLog> logs = aiCallLogRepository.findAll();
        assertThat(logs).isNotEmpty();
        assertThat(logs.get(logs.size() - 1).getFeature()).isEqualTo("workout_parse");
        assertThat(logs.get(logs.size() - 1).getStatus()).isEqualTo("PARSE_FAILED");
    }
}
