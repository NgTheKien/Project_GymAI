package com.gymai.modules.kb;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.HashMap;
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
class KbIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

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
    void knowledgeBaseIsSeededWithPatternsExercisesFaultsAndSources() {
        Integer patterns = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM kb_movement_patterns", Integer.class);
        Integer exercises = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM kb_exercises WHERE active = TRUE", Integer.class);
        Integer faults = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM kb_faults", Integer.class);
        Integer orphanSources = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM kb_exercises e LEFT JOIN kb_sources s ON s.code = e.technique_source_code WHERE s.code IS NULL",
                Integer.class);

        assertThat(patterns).isGreaterThanOrEqualTo(9);
        assertThat(exercises).isGreaterThanOrEqualTo(50);
        assertThat(faults).isGreaterThanOrEqualTo(30);
        assertThat(orphanSources).isZero();
    }

    @Test
    void memberCanBrowseExercisesAndPatterns() throws Exception {
        String token = registerMemberAndGetToken("kb.member@gymai.vn", "KB Member");

        MvcResult result = mockMvc.perform(get("/api/v1/kb/exercises")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.length()", greaterThanOrEqualTo(50)))
                .andReturn();

        JsonNode data = objectMapper.readTree(result.getResponse().getContentAsString()).path("data");
        JsonNode squat = null;
        for (JsonNode item : data) {
            if ("BARBELL_BACK_SQUAT".equals(item.path("code").asText())) {
                squat = item;
            }
        }
        assertThat(squat).isNotNull();
        assertThat(squat.path("patternCode").asText()).isEqualTo("SQUAT");
        assertThat(squat.path("replayProfile").asText()).isEqualTo("SQUAT");
        assertThat(squat.path("targetAngleDeg").asDouble()).isEqualTo(100.0);
        assertThat(squat.path("techniqueSource").path("title").asText()).isNotBlank();

        mockMvc.perform(get("/api/v1/kb/exercises").param("pattern", "vertical_pull")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].patternCode").value("VERTICAL_PULL"));

        mockMvc.perform(get("/api/v1/kb/patterns")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(9)))
                .andExpect(jsonPath("$.data[0].code").value("SQUAT"))
                .andExpect(jsonPath("$.data[0].faults.length()", greaterThanOrEqualTo(4)));
    }

    @Test
    void anonymousUserCannotReadKnowledgeBase() throws Exception {
        mockMvc.perform(get("/api/v1/kb/exercises"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void analyzeWithExerciseCodeUsesKnowledgeBaseAndPersistsFaults() throws Exception {
        String token = registerMemberAndGetToken("kb.analyze@gymai.vn", "KB Analyze");

        Map<String, Object> payload = new HashMap<>(squatPayload(new double[]{170, 145, 115, 85, 115, 155, 170, 145, 118, 112, 125, 165}));
        payload.put("exerciseCode", "BARBELL_BACK_SQUAT");

        mockMvc.perform(post("/api/v1/video/analyze")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.exercise").value("SQUAT"))
                .andExpect(jsonPath("$.data.exerciseCode").value("BARBELL_BACK_SQUAT"))
                .andExpect(jsonPath("$.data.exerciseNameVi").value("Squat tạ đòn sau gáy"))
                .andExpect(jsonPath("$.data.repCount").value(2))
                .andExpect(jsonPath("$.data.reps[0].faults", hasSize(0)))
                .andExpect(jsonPath("$.data.reps[1].depthOk").value(false))
                .andExpect(jsonPath("$.data.reps[1].faults[0].errorType").value("SHALLOW_DEPTH"))
                .andExpect(jsonPath("$.data.reps[1].faults[0].nameVi").value("Xuống chưa đủ sâu"))
                .andExpect(jsonPath("$.data.aiFeedback").isNotEmpty());

        String storedCode = jdbcTemplate.queryForObject("SELECT exercise_code FROM video_analyses", String.class);
        Integer withFaults = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM rep_results WHERE faults_json IS NOT NULL", Integer.class);
        assertThat(storedCode).isEqualTo("BARBELL_BACK_SQUAT");
        assertThat(withFaults).isEqualTo(2);

        mockMvc.perform(get("/api/v1/video/analyses")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].exerciseNameVi").value("Squat tạ đòn sau gáy"))
                .andExpect(jsonPath("$.data[0].reps[1].faults[0].errorType").value("SHALLOW_DEPTH"))
                .andExpect(jsonPath("$.data[0].reps[1].peakFrameIndex").value(9));
    }

    @Test
    void analyzeWithUnknownExerciseCodeReturns404() throws Exception {
        String token = registerMemberAndGetToken("kb.unknown@gymai.vn", "KB Unknown");
        Map<String, Object> payload = new HashMap<>(squatPayload(new double[]{170, 145, 115, 85, 115, 155, 170}));
        payload.put("exerciseCode", "KHONG_CO_BAI_NAY");

        mockMvc.perform(post("/api/v1/video/analyze")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isNotFound());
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

    private Map<String, Object> squatPayload(double[] kneeAngles) {
        List<Map<String, Object>> frames = new ArrayList<>();
        for (int i = 0; i < kneeAngles.length; i++) {
            double rad = Math.toRadians(kneeAngles[i]);
            double leftKneeX = 0.40, rightKneeX = 0.60, kneeY = 0.75;
            double leftHipX = leftKneeX - 0.20 * Math.sin(rad);
            double leftHipY = kneeY + 0.20 * Math.cos(rad);
            double rightHipX = rightKneeX + 0.20 * Math.sin(rad);
            double rightHipY = kneeY + 0.20 * Math.cos(rad);
            List<Map<String, Object>> kps = List.of(
                    kp(11, leftHipX + 0.05, leftHipY - 0.24),
                    kp(12, rightHipX + 0.05, rightHipY - 0.24),
                    kp(23, leftHipX, leftHipY),
                    kp(24, rightHipX, rightHipY),
                    kp(25, leftKneeX, kneeY),
                    kp(26, rightKneeX, kneeY),
                    kp(27, 0.40, 0.95),
                    kp(28, 0.60, 0.95)
            );
            frames.add(Map.of("frameIndex", i, "keypoints", kps));
        }
        return Map.of("fps", 10, "frameCount", frames.size(), "frames", frames);
    }

    private Map<String, Object> kp(int index, double x, double y) {
        return Map.of("index", index, "name", "kp" + index, "x", x, "y", y, "z", 0.0, "visibility", 0.95);
    }
}
