package com.gymai.modules.member;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MemberHardeningIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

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
    void changePasswordRequiresAuthRejectsWrongPasswordAndAllowsNewLogin() throws Exception {
        String token = registerMember("pw.member@gymai.vn", "Secret123", "Password Tester");

        String validBody = objectMapper.writeValueAsString(Map.of(
                "currentPassword", "Secret123",
                "newPassword", "NewSecret456"
        ));

        mockMvc.perform(post("/api/v1/auth/change-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validBody))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "currentPassword", "WrongPass99",
                                "newPassword", "NewSecret456"
                        ))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.changed").value(true));

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "pw.member@gymai.vn",
                                "password", "NewSecret456"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.accessToken").isNotEmpty());
    }

    @Test
    void patchMePersistsPhoneGoalAddressAndBodyMetrics() throws Exception {
        String token = registerMember("contact.member@gymai.vn", "Secret123", "Contact Tester");

        String patchBody = objectMapper.writeValueAsString(Map.of(
                "fullName", "Contact Tester Updated",
                "phone", "0901234567",
                "goal", "Tăng cơ giảm mỡ 4 buổi/tuần",
                "address", "Quận 1, TP.HCM",
                "heightCm", 174,
                "weightKg", 70.5,
                "bodyFatPct", 15.5
        ));

        mockMvc.perform(patch("/api/v1/users/me")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(patchBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.memberProfile.phone").value("0901234567"))
                .andExpect(jsonPath("$.data.memberProfile.goal").value("Tăng cơ giảm mỡ 4 buổi/tuần"))
                .andExpect(jsonPath("$.data.memberProfile.address").value("Quận 1, TP.HCM"))
                .andExpect(jsonPath("$.data.memberProfile.weightKg").value(70.5));

        mockMvc.perform(get("/api/v1/users/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.fullName").value("Contact Tester Updated"))
                .andExpect(jsonPath("$.data.memberProfile.phone").value("0901234567"))
                .andExpect(jsonPath("$.data.memberProfile.goal").value("Tăng cơ giảm mỡ 4 buổi/tuần"))
                .andExpect(jsonPath("$.data.memberProfile.address").value("Quận 1, TP.HCM"));
    }

    @Test
    void getPostureAnalysesReturnsMembersOwnHistory() throws Exception {
        String memberA = registerMember("posture.a@gymai.vn", "Secret123", "Posture A");
        String memberB = registerMember("posture.b@gymai.vn", "Secret123", "Posture B");

        String analyzePayload = objectMapper.writeValueAsString(Map.of(
                "viewType", "FRONT",
                "keypoints", frontKeypoints()
        ));

        mockMvc.perform(post("/api/v1/posture/analyze")
                        .header("Authorization", "Bearer " + memberA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(analyzePayload))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/posture/analyses")
                        .header("Authorization", "Bearer " + memberA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].viewType").value("FRONT"));

        mockMvc.perform(get("/api/v1/posture/analyses")
                        .header("Authorization", "Bearer " + memberB))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));
    }

    private String registerMember(String email, String password, String fullName) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", password,
                                "fullName", fullName
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.path("data").path("accessToken").asText();
    }

    private List<Map<String, Object>> frontKeypoints() {
        return List.of(
                kp(0, "nose", 0.50, 0.12),
                kp(7, "left_ear", 0.46, 0.15),
                kp(8, "right_ear", 0.54, 0.15),
                kp(11, "left_shoulder", 0.38, 0.28),
                kp(12, "right_shoulder", 0.62, 0.33),
                kp(13, "left_elbow", 0.32, 0.43),
                kp(14, "right_elbow", 0.68, 0.45),
                kp(15, "left_wrist", 0.30, 0.56),
                kp(16, "right_wrist", 0.70, 0.58),
                kp(23, "left_hip", 0.43, 0.55),
                kp(24, "right_hip", 0.57, 0.55),
                kp(25, "left_knee", 0.43, 0.74),
                kp(26, "right_knee", 0.57, 0.74),
                kp(27, "left_ankle", 0.43, 0.92),
                kp(28, "right_ankle", 0.57, 0.92)
        );
    }

    private Map<String, Object> kp(int index, String name, double x, double y) {
        return Map.of("index", index, "name", name, "x", x, "y", y, "z", 0.0, "visibility", 0.99);
    }
}
