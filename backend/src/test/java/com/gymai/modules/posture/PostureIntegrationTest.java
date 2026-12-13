package com.gymai.modules.posture;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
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
class PostureIntegrationTest {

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
        jdbcTemplate.execute("DELETE FROM posture_analyses");
        jdbcTemplate.execute("DELETE FROM audit_logs");
        jdbcTemplate.execute("DELETE FROM member_profiles");
        jdbcTemplate.execute("DELETE FROM trainer_profiles");
        jdbcTemplate.execute("DELETE FROM users");
    }

    @Test
    void memberCanAnalyzePostureAndPersistToDatabase() throws Exception {
        String memberToken = registerMemberAndGetToken("posture.member@gymai.vn");

        String payload = objectMapper.writeValueAsString(Map.of(
                "viewType", "FRONT",
                "keypoints", validFrontUnevenKeypoints()
        ));

        mockMvc.perform(post("/api/v1/posture/analyze")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message", containsString("MSG-01")))
                .andExpect(jsonPath("$.data.id").isNumber())
                .andExpect(jsonPath("$.data.viewType").value("FRONT"))
                .andExpect(jsonPath("$.data.ratios.shoulderToHipRatio").isNumber())
                .andExpect(jsonPath("$.data.ratios.shoulderTiltDeg").isNumber())
                .andExpect(jsonPath("$.data.findings[0].code").value("UNEVEN_SHOULDER"))
                .andExpect(jsonPath("$.data.aiFeedback").isNotEmpty())
                .andExpect(jsonPath("$.data.createdAt").isNotEmpty());

        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM posture_analyses", Integer.class);
        assertThat(count).isEqualTo(1);
    }

    @Test
    void invalidKeypointsReturns422WithMsg02() throws Exception {
        String memberToken = registerMemberAndGetToken("posture.invalid@gymai.vn");

        String payload = objectMapper.writeValueAsString(Map.of(
                "viewType", "SIDE",
                "keypoints", List.of(
                        Map.of("index", 11, "name", "left_shoulder", "x", 0.5, "y", 0.3, "z", 0.0, "visibility", 0.1)
                )
        ));

        mockMvc.perform(post("/api/v1/posture/analyze")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.code").value("UNPROCESSABLE_ENTITY"))
                .andExpect(jsonPath("$.message", containsString("MSG-02")));
    }

    @Test
    void trainerReceives403Forbidden() throws Exception {
        jdbcTemplate.update(
                "INSERT INTO users (email, password_hash, full_name, role, status) VALUES (?, ?, ?, 'TRAINER', 'ACTIVE')",
                "pt.posture@gymai.vn", encoder.encode("Secret123"), "Coach Nam"
        );

        MvcResult loginResult = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "pt.posture@gymai.vn",
                                "password", "Secret123"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        String ptToken = objectMapper.readTree(loginResult.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        String payload = objectMapper.writeValueAsString(Map.of(
                "viewType", "FRONT",
                "keypoints", validFrontUnevenKeypoints()
        ));

        mockMvc.perform(post("/api/v1/posture/analyze")
                        .header("Authorization", "Bearer " + ptToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }

    private String registerMemberAndGetToken(String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", "Secret123",
                                "fullName", "Member Posture"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();

        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
    }

    private List<Map<String, Object>> validFrontUnevenKeypoints() {
        return List.of(
                kp(0, "nose", 0.50, 0.15),
                kp(7, "left_ear", 0.46, 0.15),
                kp(8, "right_ear", 0.54, 0.15),
                kp(11, "left_shoulder", 0.35, 0.25),
                kp(12, "right_shoulder", 0.65, 0.29),
                kp(13, "left_elbow", 0.30, 0.42),
                kp(14, "right_elbow", 0.70, 0.44),
                kp(15, "left_wrist", 0.28, 0.58),
                kp(16, "right_wrist", 0.72, 0.60),
                kp(23, "left_hip", 0.40, 0.55),
                kp(24, "right_hip", 0.60, 0.55),
                kp(25, "left_knee", 0.40, 0.75),
                kp(26, "right_knee", 0.60, 0.75),
                kp(27, "left_ankle", 0.40, 0.95),
                kp(28, "right_ankle", 0.60, 0.95)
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
