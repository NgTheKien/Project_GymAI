package com.gymai.modules.user;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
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
class UserProfileIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(10);

    @BeforeEach
    void cleanDatabase() {
        jdbcTemplate.execute("DELETE FROM audit_logs");
        jdbcTemplate.execute("DELETE FROM member_profiles");
        jdbcTemplate.execute("DELETE FROM trainer_profiles");
        jdbcTemplate.execute("DELETE FROM users");
    }

    @Test
    void memberCanGetAndPatchOwnProfile() throws Exception {
        String registerPayload = objectMapper.writeValueAsString(Map.of(
                "email", "profile@gymai.vn",
                "password", "Secret123",
                "fullName", "Initial Name"
        ));
        MvcResult registerResult = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerPayload))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode registerJson = objectMapper.readTree(registerResult.getResponse().getContentAsString());
        String token = registerJson.path("data").path("accessToken").asText();

        String patchPayload = objectMapper.writeValueAsString(Map.of(
                "fullName", "Updated Member",
                "heightCm", 175,
                "weightKg", 72.5,
                "bodyFatPct", 16.2,
                "gender", "MALE",
                "birthYear", 2001
        ));

        mockMvc.perform(patch("/api/v1/users/me")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(patchPayload))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message", containsString("MSG-01")))
                .andExpect(jsonPath("$.data.fullName").value("Updated Member"))
                .andExpect(jsonPath("$.data.memberProfile.heightCm").value(175))
                .andExpect(jsonPath("$.data.memberProfile.weightKg").value(72.5))
                .andExpect(jsonPath("$.data.memberProfile.bodyFatPct").value(16.2))
                .andExpect(jsonPath("$.data.memberProfile.gender").value("MALE"))
                .andExpect(jsonPath("$.data.memberProfile.birthYear").value(2001));

        mockMvc.perform(get("/api/v1/users/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.email").value("profile@gymai.vn"))
                .andExpect(jsonPath("$.data.fullName").value("Updated Member"))
                .andExpect(jsonPath("$.data.memberProfile.heightCm").value(175));
    }

    @Test
    void trainerCannotPatchMemberProfileEndpoint() throws Exception {
        jdbcTemplate.update(
                "INSERT INTO users (email, password_hash, full_name, role, status) VALUES (?, ?, ?, 'TRAINER', 'ACTIVE')",
                "pt@gymai.vn", encoder.encode("Secret123"), "Coach Minh"
        );
        Long trainerId = jdbcTemplate.queryForObject(
                "SELECT id FROM users WHERE email = ?", Long.class, "pt@gymai.vn"
        );
        jdbcTemplate.update(
                "INSERT INTO trainer_profiles (user_id, specialty, bio) VALUES (?, ?, ?)",
                trainerId, "Strength", "Certified PT"
        );

        MvcResult loginResult = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "pt@gymai.vn",
                                "password", "Secret123"
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        String ptToken = objectMapper.readTree(loginResult.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();

        mockMvc.perform(get("/api/v1/users/me")
                        .header("Authorization", "Bearer " + ptToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.role").value("TRAINER"))
                .andExpect(jsonPath("$.data.trainerProfile.specialty").value("Strength"));

        mockMvc.perform(patch("/api/v1/users/me")
                        .header("Authorization", "Bearer " + ptToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("fullName", "Blocked"))))
                .andExpect(status().isForbidden());
    }
}
