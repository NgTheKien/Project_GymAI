package com.gymai.modules.workout;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class WorkoutIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(10);

    @BeforeEach
    @AfterEach
    void cleanDatabase() {
        jdbcTemplate.execute("DELETE FROM workout_sets");
        jdbcTemplate.execute("DELETE FROM workout_sessions");
        jdbcTemplate.execute("DELETE FROM rep_results");
        jdbcTemplate.execute("DELETE FROM video_analyses");
        jdbcTemplate.execute("DELETE FROM posture_analyses");
        jdbcTemplate.execute("DELETE FROM audit_logs");
        jdbcTemplate.execute("DELETE FROM member_profiles");
        jdbcTemplate.execute("DELETE FROM trainer_profiles");
        jdbcTemplate.execute("DELETE FROM users");
    }

    @Test
    void parseVietnameseWorkoutMasksPiiAndComputesEpley1Rm() throws Exception {
        String token = registerMemberAndGetToken("khang.workout@gymai.vn", "Nguyen Minh Khang");

        String payload = objectMapper.writeValueAsString(Map.of(
                "rawText", "Toi la Nguyen Minh Khang sdt 0912345678 hom nay Squat 80kg 3 hiep 5 cai RPE 8"
        ));

        mockMvc.perform(post("/api/v1/workouts/parse")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.status").value("PARSED"))
                .andExpect(jsonPath("$.data.parseAttempts").value(1))
                .andExpect(jsonPath("$.data.maskedText").value(containsString("[NAME]")))
                .andExpect(jsonPath("$.data.maskedText").value(containsString("[PHONE]")))
                .andExpect(jsonPath("$.data.sets", hasSize(3)))
                .andExpect(jsonPath("$.data.sets[0].exercise").value("SQUAT"))
                .andExpect(jsonPath("$.data.sets[0].weightKg").value(80.0))
                .andExpect(jsonPath("$.data.sets[0].reps").value(5))
                .andExpect(jsonPath("$.data.sets[0].rpe").value(8))
                .andExpect(jsonPath("$.data.sets[0].estimated1Rm").value(93.3));
    }

    @Test
    void unparseableVietnameseTextRetriesTwiceAndReturnsParseFailedWithout503() throws Exception {
        String token = registerMemberAndGetToken("fail.workout@gymai.vn", "Member Fail");

        String payload = objectMapper.writeValueAsString(Map.of(
                "rawText", "Hom nay troi dep qua di dao cong vien uong ca phe"
        ));

        mockMvc.perform(post("/api/v1/workouts/parse")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.status").value("PARSE_FAILED"))
                .andExpect(jsonPath("$.data.parseAttempts").value(2))
                .andExpect(jsonPath("$.data.sets", hasSize(0)));
    }

    @Test
    void fullCrudLifecycleAndOwnershipIsolation() throws Exception {
        String member1Token = registerMemberAndGetToken("crud1@gymai.vn", "Member One");
        String member2Token = registerMemberAndGetToken("crud2@gymai.vn", "Member Two");

        String createPayload = objectMapper.writeValueAsString(Map.of(
                "sessionDate", "2026-12-14",
                "rawText", "Bench Press 60kg 2 hiep 8 lan RPE 7",
                "sets", List.of(
                        Map.of("exercise", "BENCH_PRESS", "setNo", 1, "weightKg", 60.0, "reps", 8, "rpe", 7),
                        Map.of("exercise", "BENCH_PRESS", "setNo", 2, "weightKg", 60.0, "reps", 8, "rpe", 8)
                )
        ));

        MvcResult createResult = mockMvc.perform(post("/api/v1/workouts")
                        .header("Authorization", "Bearer " + member1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.message", containsString("MSG-01")))
                .andExpect(jsonPath("$.data.status").value("AUTO_APPROVED"))
                .andExpect(jsonPath("$.data.sets", hasSize(2)))
                .andExpect(jsonPath("$.data.maxEstimated1RmByExercise.BENCH_PRESS").value(76.0))
                .andReturn();

        JsonNode createdNode = objectMapper.readTree(createResult.getResponse().getContentAsString()).path("data");
        long sessionId = createdNode.path("id").asLong();

        // Member 2 cannot read or update Member 1's workout
        mockMvc.perform(get("/api/v1/workouts/{id}", sessionId)
                        .header("Authorization", "Bearer " + member2Token))
                .andExpect(status().isForbidden());

        // Member 1 lists own workouts
        mockMvc.perform(get("/api/v1/workouts")
                        .header("Authorization", "Bearer " + member1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].id").value(sessionId));

        // Member 1 updates workout sets
        String updatePayload = objectMapper.writeValueAsString(Map.of(
                "sessionDate", "2026-12-14",
                "rawText", "Bench Press 65kg 1 hiep 6 lan RPE 8",
                "sets", List.of(
                        Map.of("exercise", "BENCH_PRESS", "setNo", 1, "weightKg", 65.0, "reps", 6, "rpe", 8)
                )
        ));

        mockMvc.perform(put("/api/v1/workouts/{id}", sessionId)
                        .header("Authorization", "Bearer " + member1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updatePayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sets", hasSize(1)))
                .andExpect(jsonPath("$.data.sets[0].weightKg").value(65.0))
                .andExpect(jsonPath("$.data.maxEstimated1RmByExercise.BENCH_PRESS").value(78.0));

        // Member 1 deletes workout
        mockMvc.perform(delete("/api/v1/workouts/{id}", sessionId)
                        .header("Authorization", "Bearer " + member1Token))
                .andExpect(status().isOk());

        Integer remainingSessions = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM workout_sessions", Integer.class);
        Integer remainingSets = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM workout_sets", Integer.class);
        assertThat(remainingSessions).isZero();
        assertThat(remainingSets).isZero();
    }

    @Test
    void trainerReceives403AndOutOfRangeRpeReturns400() throws Exception {
        jdbcTemplate.update(
                "INSERT INTO users (email, password_hash, full_name, role, status) VALUES (?, ?, ?, 'TRAINER', 'ACTIVE')",
                "pt.workout@gymai.vn", encoder.encode("Secret123"), "Coach Quan"
        );
        MvcResult loginResult = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "pt.workout@gymai.vn",
                                "password", "Secret123"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        String ptToken = objectMapper.readTree(loginResult.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        mockMvc.perform(get("/api/v1/workouts")
                        .header("Authorization", "Bearer " + ptToken))
                .andExpect(status().isForbidden());

        String memberToken = registerMemberAndGetToken("rpe.check@gymai.vn", "Rpe Member");
        String invalidRpePayload = objectMapper.writeValueAsString(Map.of(
                "sessionDate", "2026-12-14",
                "sets", List.of(
                        Map.of("exercise", "DEADLIFT", "setNo", 1, "weightKg", 100.0, "reps", 5, "rpe", 12)
                )
        ));

        mockMvc.perform(post("/api/v1/workouts")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidRpePayload))
                .andExpect(status().isBadRequest());
    }

    private String registerMemberAndGetToken(String email, String fullName) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "Secret123",
                                "fullName", fullName
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
    }
}
