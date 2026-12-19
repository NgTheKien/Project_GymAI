package com.gymai.modules.integration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import java.util.ArrayList;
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
class V4ToV10WorkflowIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(10);

    private Long trainer1Id;
    private Long trainer2Id;
    private Long member1Id;
    private Long member2Id;

    private String adminToken;
    private String trainer1Token;
    private String trainer2Token;
    private String member1Token;
    private String member2Token;

    @BeforeEach
    @AfterEach
    void cleanDatabase() {
        jdbcTemplate.execute("DELETE FROM ai_call_logs");
        jdbcTemplate.execute("DELETE FROM system_audit_events");
        jdbcTemplate.execute("DELETE FROM pose_blind_votes");
        jdbcTemplate.execute("DELETE FROM pose_session_metrics");
        jdbcTemplate.execute("DELETE FROM daily_readiness");
        jdbcTemplate.execute("DELETE FROM workout_template_exercises");
        jdbcTemplate.execute("DELETE FROM workout_templates");
        jdbcTemplate.execute("DELETE FROM coaching_notes");
        jdbcTemplate.execute("DELETE FROM body_measurements");
        jdbcTemplate.execute("DELETE FROM workout_plan_history");
        jdbcTemplate.execute("DELETE FROM member_preferred_slots");
        jdbcTemplate.execute("DELETE FROM rep_results");
        jdbcTemplate.execute("DELETE FROM video_analyses");
        jdbcTemplate.execute("DELETE FROM audit_logs");
        jdbcTemplate.execute("DELETE FROM member_profiles");
        jdbcTemplate.execute("DELETE FROM trainer_profiles");
        jdbcTemplate.execute("DELETE FROM users");
    }

    private void seedUsersAndAssignments() throws Exception {
        insertUser("admin.e2e@gymai.vn", "ADMIN", "Admin E2E");
        trainer1Id = insertUser("pt1.e2e@gymai.vn", "TRAINER", "PT One");
        trainer2Id = insertUser("pt2.e2e@gymai.vn", "TRAINER", "PT Two");
        jdbcTemplate.update("INSERT INTO trainer_profiles (user_id, specialty) VALUES (?, ?)", trainer1Id, "Squat");
        jdbcTemplate.update("INSERT INTO trainer_profiles (user_id, specialty) VALUES (?, ?)", trainer2Id, "Deadlift");

        member1Token = registerMemberAndGetToken("m1.e2e@gymai.vn", "Member One");
        member2Token = registerMemberAndGetToken("m2.e2e@gymai.vn", "Member Two");
        member1Id = findUserId("m1.e2e@gymai.vn");
        member2Id = findUserId("m2.e2e@gymai.vn");

        adminToken = loginAndGetToken("admin.e2e@gymai.vn");
        trainer1Token = loginAndGetToken("pt1.e2e@gymai.vn");
        trainer2Token = loginAndGetToken("pt2.e2e@gymai.vn");

        // Assign m1 -> pt1 and m2 -> pt2 via real Admin API (also tests AuditService bridge)
        mockMvc.perform(post("/api/v1/admin/assignments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("memberId", member1Id, "trainerId", trainer1Id))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/admin/assignments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("memberId", member2Id, "trainerId", trainer2Id))))
                .andExpect(status().isOk());
    }

    @Test
    void fullV4ToV10WorkflowEnforcesRbacAntiIdorAndWiresRealData() throws Exception {
        seedUsersAndAssignments();

        // V4: Preferred slots
        mockMvc.perform(put("/api/v1/member/preferred-slots")
                        .header("Authorization", "Bearer " + member1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "weeklySlots", Map.of("MON", List.of("18:00"), "WED", List.of("18:30"))
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.MON[0]").value("18:00"));

        // V5: Body measurements
        mockMvc.perform(post("/api/v1/member/body-measurements")
                        .header("Authorization", "Bearer " + member1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "measuredDate", LocalDate.now().toString(),
                                "weightKg", 70.0,
                                "heightCm", 175.0
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.asianBmi").isNumber());

        // V6: Coaching notes + anti-IDOR across trainers
        MvcResult noteRes = mockMvc.perform(post("/api/v1/coaching-notes")
                        .header("Authorization", "Bearer " + trainer1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "memberId", member1Id,
                                "exerciseName", "Squat",
                                "category", "TECHNIQUE",
                                "priority", "HIGH",
                                "content", "Giữ gối hướng theo mũi chân"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.memberId").value(member1Id))
                .andReturn();
        long noteId = objectMapper.readTree(noteRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(post("/api/v1/coaching-notes")
                        .header("Authorization", "Bearer " + trainer1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "memberId", member2Id,
                                "exerciseName", "Squat",
                                "category", "TECHNIQUE",
                                "priority", "NORMAL",
                                "content", "Cross PT attempt"
                        ))))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/v1/coaching-notes/{id}/acknowledge", noteId)
                        .header("Authorization", "Bearer " + member1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.acknowledgedAt").isNotEmpty());

        // V7: Workout templates
        mockMvc.perform(post("/api/v1/member/workout-templates")
                        .header("Authorization", "Bearer " + member1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Lower Body A",
                                "splitType", "UPPER_LOWER",
                                "exercises", List.of(Map.of(
                                        "exerciseName", "Squat",
                                        "targetSets", 4,
                                        "targetReps", 5,
                                        "targetWeightKg", 100.0,
                                        "restSeconds", 120
                                ))
                        ))))
                .andExpect(status().isCreated());

        // V8: Readiness + PT Radar & PT Member Options isolation
        mockMvc.perform(post("/api/v1/member/readiness")
                        .header("Authorization", "Bearer " + member1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sleepHours", 5.0, "sorenessLevel", 4, "stressLevel", 4, "energyLevel", 2
                        ))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/member/readiness")
                        .header("Authorization", "Bearer " + member2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "sleepHours", 8.0, "sorenessLevel", 1, "stressLevel", 1, "energyLevel", 5
                        ))))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/pt/members/radar")
                        .header("Authorization", "Bearer " + trainer1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.members", hasSize(1)))
                .andExpect(jsonPath("$.data.members[0].memberId").value(member1Id));

        mockMvc.perform(get("/api/v1/pt/members/radar")
                        .header("Authorization", "Bearer " + member1Token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/pt/members/options")
                        .header("Authorization", "Bearer " + trainer1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].id").value(member1Id));

        mockMvc.perform(get("/api/v1/pt/members/options")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(2)));

        // V9: MediaPipe video analyze -> real angles in pose_session_metrics -> compare + blind consensus
        String squatPayload = objectMapper.writeValueAsString(validSquatPayload());
        mockMvc.perform(post("/api/v1/video/analyze")
                        .header("Authorization", "Bearer " + member1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(squatPayload))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/video/analyze")
                        .header("Authorization", "Bearer " + member1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(squatPayload))
                .andExpect(status().isOk());

        MvcResult poseListRes = mockMvc.perform(get("/api/v1/pt/pose-reviews")
                        .param("memberId", String.valueOf(member1Id))
                        .header("Authorization", "Bearer " + trainer1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(2)))
                .andReturn();

        JsonNode sessions = objectMapper.readTree(poseListRes.getResponse().getContentAsString()).path("data");
        long s1 = sessions.get(0).path("id").asLong();
        long s2 = sessions.get(1).path("id").asLong();
        double minAngle = sessions.get(0).path("minAngleDeg").asDouble();
        double maxAngle = sessions.get(0).path("maxAngleDeg").asDouble();
        assertThat(minAngle).isGreaterThan(75.0);
        assertThat(maxAngle).isGreaterThan(165.0);

        mockMvc.perform(get("/api/v1/pt/pose-reviews")
                        .param("memberId", String.valueOf(member1Id))
                        .header("Authorization", "Bearer " + trainer2Token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/pt/pose-reviews/compare")
                        .param("a", String.valueOf(s1))
                        .param("b", String.valueOf(s2))
                        .header("Authorization", "Bearer " + trainer1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.first.id").value(s1))
                .andExpect(jsonPath("$.data.second.id").value(s2));

        mockMvc.perform(get("/api/v1/pt/pose-reviews/compare")
                        .param("a", String.valueOf(s1))
                        .param("b", String.valueOf(s2))
                        .header("Authorization", "Bearer " + trainer2Token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/member/pose-sessions/compare-latest")
                        .header("Authorization", "Bearer " + member1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(true))
                .andExpect(jsonPath("$.data.first.memberId").value(member1Id))
                .andExpect(jsonPath("$.data.second.memberId").value(member1Id));

        mockMvc.perform(get("/api/v1/member/pose-sessions/compare-latest")
                        .header("Authorization", "Bearer " + member2Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.available").value(false));

        mockMvc.perform(post("/api/v1/pt/blind-consensus")
                        .header("Authorization", "Bearer " + trainer1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "clipId", s1,
                                "labelCode", "GOOD_FORM",
                                "confidencePct", 90
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalVotes").value(1));

        // V9/V10 Admin: Audit Explorer bridged from AuditService + KB Rules CMS + AI Telemetry
        mockMvc.perform(get("/api/v1/admin/audit-explorer")
                        .param("keyword", "ASSIGN_TRAINER")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements", greaterThanOrEqualTo(2)));

        MvcResult kbRes = mockMvc.perform(get("/api/v1/admin/kb-rules")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.exercises").isArray())
                .andReturn();
        String firstExCode = objectMapper.readTree(kbRes.getResponse().getContentAsString())
                .path("data").path("exercises").get(0).path("code").asText();

        mockMvc.perform(put("/api/v1/admin/kb-rules/exercises/{code}", firstExCode)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "targetAngleDeg", 92.5,
                                "minRomDeg", 45.0,
                                "torsoLeanMaxDeg", 48.0
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.targetAngleDeg").value(92.5));

        mockMvc.perform(get("/api/v1/admin/kb-rules")
                        .header("Authorization", "Bearer " + trainer1Token))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/v1/admin/ai-telemetry")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalCalls", greaterThanOrEqualTo(2)));
    }

    private Long insertUser(String email, String role, String fullName) {
        jdbcTemplate.update(
                "INSERT INTO users (email, password_hash, full_name, role, status) VALUES (?, ?, ?, ?, 'ACTIVE')",
                email, encoder.encode("Secret123"), fullName, role
        );
        return findUserId(email);
    }

    private Long findUserId(String email) {
        return jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);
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

    private String loginAndGetToken(String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "Secret123"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
    }

    private Map<String, Object> validSquatPayload() {
        double[] kneeAngles = {170, 145, 115, 85, 115, 155, 170, 145, 115, 90, 120, 165};
        List<Map<String, Object>> frames = new ArrayList<>();
        for (int i = 0; i < kneeAngles.length; i++) {
            double rad = Math.toRadians(kneeAngles[i]);
            double leftKneeX = 0.40, rightKneeX = 0.60, kneeY = 0.75;
            double leftHipX = leftKneeX - 0.20 * Math.sin(rad);
            double leftHipY = kneeY + 0.20 * Math.cos(rad);
            double rightHipX = rightKneeX + 0.20 * Math.sin(rad);
            double rightHipY = kneeY + 0.20 * Math.cos(rad);

            List<Map<String, Object>> kps = List.of(
                    kp(11, "left_shoulder", leftHipX + 0.05, leftHipY - 0.24),
                    kp(12, "right_shoulder", rightHipX + 0.05, rightHipY - 0.24),
                    kp(23, "left_hip", leftHipX, leftHipY),
                    kp(24, "right_hip", rightHipX, rightHipY),
                    kp(25, "left_knee", leftKneeX, kneeY),
                    kp(26, "right_knee", rightKneeX, kneeY),
                    kp(27, "left_ankle", 0.40, 0.95),
                    kp(28, "right_ankle", 0.60, 0.95)
            );
            frames.add(Map.of("frameIndex", i, "keypoints", kps));
        }
        return Map.of(
                "exercise", "SQUAT",
                "fps", 10,
                "frameCount", frames.size(),
                "frames", frames
        );
    }

    private Map<String, Object> kp(int index, String name, double x, double y) {
        return Map.of(
                "index", index,
                "name", name,
                "x", x,
                "y", y,
                "z", 0.0,
                "visibility", 0.95
        );
    }
}
