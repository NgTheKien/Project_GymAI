package com.gymai.modules.pt;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
class PtAndEvalIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JdbcTemplate jdbcTemplate;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(10);

    @BeforeEach
    @AfterEach
    void cleanDatabase() {
        jdbcTemplate.execute("DELETE FROM video_labels");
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
    void trainerReviewsAssignedMemberVideoAndAdminComputesMajorityPrecisionRecall() throws Exception {
        insertUser("admin.eval@gymai.vn", "ADMIN", "Admin Eval");
        Long pt1Id = insertUser("pt1.eval@gymai.vn", "TRAINER", "PT One");
        insertUser("pt2.eval@gymai.vn", "TRAINER", "PT Two");
        Long memberId = insertUser("member.eval@gymai.vn", "MEMBER", "Member Secret Name");
        jdbcTemplate.update("INSERT INTO member_profiles (user_id, trainer_id) VALUES (?, ?)", memberId, pt1Id);

        jdbcTemplate.update(
                "INSERT INTO video_analyses (member_id, exercise, fps, frame_count, keypoints_json, rep_count, ai_feedback, in_eval_set, status) "
                        + "VALUES (?, 'SQUAT', 10, 10, '[]', 1, 'AI detected knee valgus', FALSE, 'PENDING_REVIEW')",
                memberId
        );
        Long videoId = jdbcTemplate.queryForObject("SELECT MAX(id) FROM video_analyses", Long.class);
        jdbcTemplate.update(
                "INSERT INTO rep_results (video_analysis_id, rep_index, depth_ok, knee_valgus, back_rounding, asymmetry, duration_ms, is_slow, ai_flagged) "
                        + "VALUES (?, 1, TRUE, TRUE, FALSE, FALSE, 2400, FALSE, TRUE)",
                videoId
        );

        String pt1Token = loginAndGetToken("pt1.eval@gymai.vn");
        String pt2Token = loginAndGetToken("pt2.eval@gymai.vn");
        String adminToken = loginAndGetToken("admin.eval@gymai.vn");

        mockMvc.perform(get("/api/v1/pt/members").header("Authorization", "Bearer " + pt1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)));

        mockMvc.perform(patch("/api/v1/pt/reviews/{id}", videoId)
                        .header("Authorization", "Bearer " + pt2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "APPROVED", "finalFeedback", "OK"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/v1/pt/reviews/{id}", videoId)
                        .header("Authorization", "Bearer " + pt1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "status", "REJECTED",
                                "finalFeedback", "Gối đổ vào trong ở rep 1, cần quay lại góc chính diện."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("REJECTED"));

        mockMvc.perform(patch("/api/v1/admin/videos/{id}/eval-set", videoId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("inEvalSet", true))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.inEvalSet").value(true));

        mockMvc.perform(get("/api/v1/eval/tasks").header("Authorization", "Bearer " + pt1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].memberName").doesNotExist())
                .andExpect(jsonPath("$.data[0].aiFeedback").doesNotExist());

        String labelPayload = objectMapper.writeValueAsString(Map.of(
                "videoAnalysisId", videoId,
                "labels", List.of(Map.of("repIndex", 1, "errorType", "KNEE_VALGUS", "isError", true))
        ));

        mockMvc.perform(post("/api/v1/eval/labels")
                        .header("Authorization", "Bearer " + pt1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(labelPayload))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/eval/labels")
                        .header("Authorization", "Bearer " + pt2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(labelPayload))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/admin/dashboard").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.evalSetVideoCount").value(1))
                .andExpect(jsonPath("$.data.accuracyMetrics[1].errorType").value("KNEE_VALGUS"))
                .andExpect(jsonPath("$.data.accuracyMetrics[1].precisionPct").value(100.0))
                .andExpect(jsonPath("$.data.accuracyMetrics[1].recallPct").value(100.0));
    }

    @Test
    void evalMetricsRequireMajorityFromAtLeastTwoTrainersAndIgnoreTies() throws Exception {
        insertUser("admin.tie@gymai.vn", "ADMIN", "Admin Tie");
        insertUser("pt1.tie@gymai.vn", "TRAINER", "PT 1");
        insertUser("pt2.tie@gymai.vn", "TRAINER", "PT 2");
        insertUser("pt3.tie@gymai.vn", "TRAINER", "PT 3");
        Long memberId = insertUser("member.tie@gymai.vn", "MEMBER", "Member Tie");

        jdbcTemplate.update(
                "INSERT INTO video_analyses (member_id, exercise, fps, frame_count, keypoints_json, rep_count, ai_feedback, in_eval_set, status) "
                        + "VALUES (?, 'SQUAT', 10, 10, '[]', 1, 'AI detected knee valgus', TRUE, 'AUTO_APPROVED')",
                memberId
        );
        Long videoId = jdbcTemplate.queryForObject("SELECT MAX(id) FROM video_analyses", Long.class);
        jdbcTemplate.update(
                "INSERT INTO rep_results (video_analysis_id, rep_index, depth_ok, knee_valgus, back_rounding, asymmetry, duration_ms, is_slow, ai_flagged) "
                        + "VALUES (?, 1, TRUE, TRUE, FALSE, FALSE, 2200, FALSE, TRUE)",
                videoId
        );

        String adminToken = loginAndGetToken("admin.tie@gymai.vn");
        String pt1Token = loginAndGetToken("pt1.tie@gymai.vn");
        String pt2Token = loginAndGetToken("pt2.tie@gymai.vn");
        String pt3Token = loginAndGetToken("pt3.tie@gymai.vn");

        String truePayload = objectMapper.writeValueAsString(Map.of(
                "videoAnalysisId", videoId,
                "labels", List.of(Map.of("repIndex", 1, "errorType", "KNEE_VALGUS", "isError", true))
        ));
        String falsePayload = objectMapper.writeValueAsString(Map.of(
                "videoAnalysisId", videoId,
                "labels", List.of(Map.of("repIndex", 1, "errorType", "KNEE_VALGUS", "isError", false))
        ));

        // 1 PT chấm -> chưa đủ 2 PT theo BR-13
        mockMvc.perform(post("/api/v1/eval/labels")
                        .header("Authorization", "Bearer " + pt1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(truePayload))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/admin/dashboard").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accuracyMetrics[1].evaluatedSamples").value(0));

        // 2 PT chấm hòa (1 true, 1 false) -> bỏ qua chưa tính
        mockMvc.perform(post("/api/v1/eval/labels")
                        .header("Authorization", "Bearer " + pt2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(falsePayload))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/admin/dashboard").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accuracyMetrics[1].evaluatedSamples").value(0));

        // PT thứ 3 chấm true (2-1) -> đạt đa số, tính Precision/Recall 100%
        mockMvc.perform(post("/api/v1/eval/labels")
                        .header("Authorization", "Bearer " + pt3Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(truePayload))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/admin/dashboard").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accuracyMetrics[1].evaluatedSamples").value(1))
                .andExpect(jsonPath("$.data.accuracyMetrics[1].precisionPct").value(100.0))
                .andExpect(jsonPath("$.data.accuracyMetrics[1].recallPct").value(100.0));
    }

    private Long insertUser(String email, String role, String fullName) {
        jdbcTemplate.update(
                "INSERT INTO users (email, password_hash, full_name, role, status) VALUES (?, ?, ?, ?, 'ACTIVE')",
                email, encoder.encode("Secret123"), fullName, role
        );
        return jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, email);
    }

    private String loginAndGetToken(String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", "Secret123"))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
    }
}
