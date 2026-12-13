package com.gymai.modules.video;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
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
class VideoIntegrationTest {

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
        jdbcTemplate.execute("DELETE FROM rep_results");
        jdbcTemplate.execute("DELETE FROM video_analyses");
        jdbcTemplate.execute("DELETE FROM posture_analyses");
        jdbcTemplate.execute("DELETE FROM audit_logs");
        jdbcTemplate.execute("DELETE FROM member_profiles");
        jdbcTemplate.execute("DELETE FROM trainer_profiles");
        jdbcTemplate.execute("DELETE FROM users");
    }

    @Test
    void memberWithAssignedTrainerGetsPendingReviewAndMsg06AndPersistsReps() throws Exception {
        Long trainerId = insertUser("pt.video@gymai.vn", "TRAINER", "Coach Minh");
        String memberToken = registerMemberAndGetToken("member.withpt@gymai.vn", "Member One");
        Long memberId = findUserId("member.withpt@gymai.vn");
        jdbcTemplate.update("UPDATE member_profiles SET trainer_id = ? WHERE user_id = ?", trainerId, memberId);

        String payload = objectMapper.writeValueAsString(validSquatPayload());

        mockMvc.perform(post("/api/v1/video/analyze")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message", containsString("MSG-06")))
                .andExpect(jsonPath("$.data.id").isNumber())
                .andExpect(jsonPath("$.data.memberId").value(memberId))
                .andExpect(jsonPath("$.data.exercise").value("SQUAT"))
                .andExpect(jsonPath("$.data.repCount").value(2))
                .andExpect(jsonPath("$.data.status").value("PENDING_REVIEW"))
                .andExpect(jsonPath("$.data.aiFeedback").isNotEmpty())
                .andExpect(jsonPath("$.data.reps", hasSize(2)))
                .andExpect(jsonPath("$.data.reps[0].repIndex").value(1))
                .andExpect(jsonPath("$.data.reps[0].depthOk").value(true))
                .andExpect(jsonPath("$.data.createdAt").isNotEmpty());

        Integer videoCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM video_analyses", Integer.class);
        Integer repCount = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM rep_results", Integer.class);
        assertThat(videoCount).isEqualTo(1);
        assertThat(repCount).isEqualTo(2);
    }

    @Test
    void memberWithoutAssignedTrainerGetsAutoApprovedAndMsg10() throws Exception {
        String memberToken = registerMemberAndGetToken("member.nopt@gymai.vn", "Solo Member");

        String payload = objectMapper.writeValueAsString(validSquatPayload());

        mockMvc.perform(post("/api/v1/video/analyze")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message", containsString("MSG-10")))
                .andExpect(jsonPath("$.data.status").value("AUTO_APPROVED"))
                .andExpect(jsonPath("$.data.repCount").value(2));
    }

    @Test
    void getAnalysesEnforcesRbacForMemberAssignedTrainerUnassignedTrainerAndAdmin() throws Exception {
        Long trainerAId = insertUser("pt.a@gymai.vn", "TRAINER", "PT A");
        insertUser("pt.b@gymai.vn", "TRAINER", "PT B");
        insertUser("admin.video@gymai.vn", "ADMIN", "Admin Video");

        String member1Token = registerMemberAndGetToken("member1@gymai.vn", "Member 1");
        String member2Token = registerMemberAndGetToken("member2@gymai.vn", "Member 2");
        Long member1Id = findUserId("member1@gymai.vn");
        Long member2Id = findUserId("member2@gymai.vn");

        // Assign member1 to trainerA; member2 has no trainer
        jdbcTemplate.update("UPDATE member_profiles SET trainer_id = ? WHERE user_id = ?", trainerAId, member1Id);

        String payload = objectMapper.writeValueAsString(validSquatPayload());

        // Both members submit one analysis
        mockMvc.perform(post("/api/v1/video/analyze")
                        .header("Authorization", "Bearer " + member1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/video/analyze")
                        .header("Authorization", "Bearer " + member2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk());

        // Member 1 sees only own analysis
        mockMvc.perform(get("/api/v1/video/analyses")
                        .header("Authorization", "Bearer " + member1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].memberId").value(member1Id))
                .andExpect(jsonPath("$.data[0].reps", hasSize(2)));

        // Member 2 sees only own analysis
        mockMvc.perform(get("/api/v1/video/analyses")
                        .header("Authorization", "Bearer " + member2Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].memberId").value(member2Id));

        // Assigned Trainer A sees only member 1's analysis
        String trainerAToken = loginAndGetToken("pt.a@gymai.vn");
        mockMvc.perform(get("/api/v1/video/analyses")
                        .header("Authorization", "Bearer " + trainerAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].memberId").value(member1Id))
                .andExpect(jsonPath("$.data[0].reps", hasSize(2)));

        // Unassigned Trainer B sees empty list
        String trainerBToken = loginAndGetToken("pt.b@gymai.vn");
        mockMvc.perform(get("/api/v1/video/analyses")
                        .header("Authorization", "Bearer " + trainerBToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));

        // ADMIN gets 403 Forbidden
        String adminToken = loginAndGetToken("admin.video@gymai.vn");
        mockMvc.perform(get("/api/v1/video/analyses")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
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
