package com.gymai.modules.auth;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.notNullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
class AuthIntegrationTest {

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
    void registerSuccessCreatesActiveMemberAndProfile() throws Exception {
        String payload = objectMapper.writeValueAsString(Map.of(
                "email", "member1@gymai.vn",
                "password", "Secret123",
                "fullName", "Nguyen Van A"
        ));

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken", notNullValue()))
                .andExpect(jsonPath("$.data.user.email").value("member1@gymai.vn"))
                .andExpect(jsonPath("$.data.user.role").value("MEMBER"))
                .andExpect(jsonPath("$.data.user.status").value("ACTIVE"));
    }

    @Test
    void registerDuplicateEmailReturns409Msg08() throws Exception {
        String payload = objectMapper.writeValueAsString(Map.of(
                "email", "dup@gymai.vn",
                "password", "Secret123",
                "fullName", "User One"
        ));

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.code").value("CONFLICT"))
                .andExpect(jsonPath("$.message", containsString("MSG-08")));
    }

    @Test
    void registerWeakPasswordReturns400() throws Exception {
        String payload = objectMapper.writeValueAsString(Map.of(
                "email", "weak@gymai.vn",
                "password", "weakpass",
                "fullName", "Weak Pass"
        ));

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(payload))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BAD_REQUEST"));
    }

    @Test
    void loginSuccessReturnsJwtAndWrongPasswordReturns401Msg09() throws Exception {
        String registerPayload = objectMapper.writeValueAsString(Map.of(
                "email", "login@gymai.vn",
                "password", "Secret123",
                "fullName", "Login User"
        ));
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerPayload))
                .andExpect(status().isCreated());

        String validLogin = objectMapper.writeValueAsString(Map.of(
                "email", "login@gymai.vn",
                "password", "Secret123"
        ));
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validLogin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken", notNullValue()))
                .andExpect(jsonPath("$.data.user.email").value("login@gymai.vn"));

        String wrongPassword = objectMapper.writeValueAsString(Map.of(
                "email", "login@gymai.vn",
                "password", "WrongPass1"
        ));
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(wrongPassword))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED"))
                .andExpect(jsonPath("$.message", containsString("MSG-09")));
    }

    @Test
    void lockedAccountCannotLoginAndExistingTokenIsRejectedWith403Msg04() throws Exception {
        String registerPayload = objectMapper.writeValueAsString(Map.of(
                "email", "locked@gymai.vn",
                "password", "Secret123",
                "fullName", "Locked User"
        ));
        MvcResult registerResult = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerPayload))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode json = objectMapper.readTree(registerResult.getResponse().getContentAsString());
        String token = json.path("data").path("accessToken").asText();

        jdbcTemplate.update("UPDATE users SET status = 'LOCKED' WHERE email = ?", "locked@gymai.vn");

        String loginPayload = objectMapper.writeValueAsString(Map.of(
                "email", "locked@gymai.vn",
                "password", "Secret123"
        ));
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginPayload))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"))
                .andExpect(jsonPath("$.message", containsString("MSG-04")));

        mockMvc.perform(get("/api/v1/users/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"))
                .andExpect(jsonPath("$.message", containsString("MSG-04")));
    }
}
