package com.gymai.modules.progress;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ProgressIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ProgressService progressService;

    @BeforeEach
    @AfterEach
    void cleanDatabase() {
        jdbcTemplate.execute("DELETE FROM progress_alerts");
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
    void returns1RmTimeSeriesAndSummaryAcrossBig3Exercises() throws Exception {
        String token = registerMemberAndGetToken("progress.member@gymai.vn", "Progress Member");

        createWorkout(token, "2026-12-01", "SQUAT", 80.0, 5, 8);
        createWorkout(token, "2026-12-08", "SQUAT", 85.0, 5, 8);
        createWorkout(token, "2026-12-08", "BENCH_PRESS", 60.0, 6, 7);

        mockMvc.perform(get("/api/v1/progress/1rm")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.series", hasSize(3)))
                .andExpect(jsonPath("$.data.summaryByExercise.SQUAT.start1Rm").value(93.3))
                .andExpect(jsonPath("$.data.summaryByExercise.SQUAT.current1Rm").value(99.2))
                .andExpect(jsonPath("$.data.summaryByExercise.SQUAT.deltaKg").value(5.9))
                .andExpect(jsonPath("$.data.summaryByExercise.BENCH_PRESS.current1Rm").value(72.0))
                .andExpect(jsonPath("$.data.big3Total1Rm").value(171.2));

        mockMvc.perform(get("/api/v1/progress/1rm")
                        .param("exercise", "SQUAT")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.series", hasSize(2)));
    }

    @Test
    void ruleEngineGeneratesFastLoadPlateauAndMissedSessionAlertsAndSupportsMarkRead() throws Exception {
        String token = registerMemberAndGetToken("alerts.member@gymai.vn", "Alert Member");

        // Trigger FAST_LOAD_INCREASE on SQUAT (80kg -> 95kg = +18.75% > 10%)
        String oldDate1 = LocalDate.now().minusDays(12).toString();
        String oldDate2 = LocalDate.now().minusDays(7).toString();
        createWorkout(token, oldDate1, "SQUAT", 80.0, 5, 8);
        createWorkout(token, oldDate2, "SQUAT", 95.0, 5, 9);

        // Trigger PLATEAU on BENCH_PRESS (3 sessions at 60kg x 5)
        String d1 = LocalDate.now().minusDays(14).toString();
        String d2 = LocalDate.now().minusDays(10).toString();
        String d3 = LocalDate.now().minusDays(6).toString();
        createWorkout(token, d1, "BENCH_PRESS", 60.0, 5, 8);
        createWorkout(token, d2, "BENCH_PRESS", 60.0, 5, 8);
        createWorkout(token, d3, "BENCH_PRESS", 60.0, 5, 8);

        // Latest session is 6 days ago (>= 5 days) -> also triggers MISSED_SESSION
        MvcResult listRes = mockMvc.perform(get("/api/v1/alerts")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(3)))
                .andExpect(jsonPath("$.data[*].type", hasItem("FAST_LOAD_INCREASE")))
                .andExpect(jsonPath("$.data[*].type", hasItem("PLATEAU")))
                .andExpect(jsonPath("$.data[*].type", hasItem("MISSED_SESSION")))
                .andReturn();

        long firstAlertId = objectMapper.readTree(listRes.getResponse().getContentAsString())
                .path("data").get(0).path("id").asLong();

        mockMvc.perform(patch("/api/v1/alerts/{id}/read", firstAlertId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.isRead").value(true));

        mockMvc.perform(patch("/api/v1/alerts/read-all")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].isRead").value(true))
                .andExpect(jsonPath("$.data[1].isRead").value(true))
                .andExpect(jsonPath("$.data[2].isRead").value(true));
    }

    @Test
    void scheduledDailyAlertScanGeneratesAlertsForActiveMembers() throws Exception {
        String token = registerMemberAndGetToken("cron.member@gymai.vn", "Cron Member");
        String oldDate = LocalDate.now().minusDays(6).toString();
        createWorkout(token, oldDate, "SQUAT", 80.0, 5, 8);

        int scanned = progressService.runDailyAlertScan();
        org.assertj.core.api.Assertions.assertThat(scanned).isEqualTo(1);

        Integer alertCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM progress_alerts WHERE type = 'MISSED_SESSION'",
                Integer.class
        );
        org.assertj.core.api.Assertions.assertThat(alertCount).isEqualTo(1);
    }

    private void createWorkout(
            String token,
            String date,
            String exercise,
            double weightKg,
            int reps,
            int rpe
    ) throws Exception {
        String payload = objectMapper.writeValueAsString(Map.of(
                "sessionDate", date,
                "sets", List.of(
                        Map.of(
                                "exercise", exercise,
                                "setNo", 1,
                                "weightKg", weightKg,
                                "reps", reps,
                                "rpe", rpe
                        )
                )
        ));
        mockMvc.perform(post("/api/v1/workouts")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated());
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
