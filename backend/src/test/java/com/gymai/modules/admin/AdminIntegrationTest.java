package com.gymai.modules.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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
class AdminIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(10);

    private Long adminId;
    private Long trainerId;
    private Long memberId;
    private String adminToken;
    private String memberToken;

    @BeforeEach
    void setUp() throws Exception {
        jdbcTemplate.execute("DELETE FROM system_audit_events");
        jdbcTemplate.execute("DELETE FROM video_labels");
        jdbcTemplate.execute("DELETE FROM rep_results");
        jdbcTemplate.execute("DELETE FROM video_analyses");
        jdbcTemplate.execute("DELETE FROM audit_logs");
        jdbcTemplate.execute("DELETE FROM member_profiles");
        jdbcTemplate.execute("DELETE FROM trainer_profiles");
        jdbcTemplate.execute("DELETE FROM users");

        String hash = encoder.encode("Secret123");
        jdbcTemplate.update(
                "INSERT INTO users (email, password_hash, full_name, role, status) VALUES (?, ?, ?, 'ADMIN', 'ACTIVE')",
                "admin@gymai.vn", hash, "System Admin"
        );
        adminId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, "admin@gymai.vn");

        jdbcTemplate.update(
                "INSERT INTO users (email, password_hash, full_name, role, status) VALUES (?, ?, ?, 'TRAINER', 'ACTIVE')",
                "trainer@gymai.vn", hash, "PT Hung"
        );
        trainerId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, "trainer@gymai.vn");
        jdbcTemplate.update("INSERT INTO trainer_profiles (user_id, specialty) VALUES (?, ?)", trainerId, "Powerlifting");

        jdbcTemplate.update(
                "INSERT INTO users (email, password_hash, full_name, role, status) VALUES (?, ?, ?, 'MEMBER', 'ACTIVE')",
                "member@gymai.vn", hash, "Member Nam"
        );
        memberId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, "member@gymai.vn");
        jdbcTemplate.update("INSERT INTO member_profiles (user_id) VALUES (?)", memberId);

        adminToken = loginAndGetToken("admin@gymai.vn", "Secret123");
        memberToken = loginAndGetToken("member@gymai.vn", "Secret123");
    }

    private String loginAndGetToken(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
    }

    @Test
    void memberCannotAccessAdminEndpoints() throws Exception {
        mockMvc.perform(get("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }

    @Test
    void adminCanListUsersWithFilters() throws Exception {
        mockMvc.perform(get("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(3));

        mockMvc.perform(get("/api/v1/admin/users")
                        .param("role", "TRAINER")
                        .param("status", "ACTIVE")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].email").value("trainer@gymai.vn"));
    }

    @Test
    void adminCanLockAndUnlockUserAndWritesAuditLogs() throws Exception {
        mockMvc.perform(patch("/api/v1/admin/users/{id}/status", memberId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "LOCKED"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("LOCKED"));

        mockMvc.perform(get("/api/v1/users/me")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(patch("/api/v1/admin/users/{id}/status", memberId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "ACTIVE"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ACTIVE"));

        Integer auditCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM audit_logs WHERE actor_id = ? AND entity = 'users' AND entity_id = ?",
                Integer.class, adminId, memberId
        );
        assertThat(auditCount).isEqualTo(2);
    }

    @Test
    void adminCanAssignTrainerToMemberAndWritesAuditLog() throws Exception {
        mockMvc.perform(post("/api/v1/admin/assignments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "memberId", memberId,
                                "trainerId", trainerId
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.memberId").value(memberId))
                .andExpect(jsonPath("$.data.trainerId").value(trainerId));

        mockMvc.perform(get("/api/v1/users/me")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.memberProfile.trainerId").value(trainerId))
                .andExpect(jsonPath("$.data.memberProfile.trainerName").value("PT Hung"));

        Integer auditCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM audit_logs WHERE actor_id = ? AND action = 'ASSIGN_TRAINER' AND entity_id = ?",
                Integer.class, adminId, memberId
        );
        assertThat(auditCount).isEqualTo(1);
    }

    @Test
    void assignNonTrainerReturns400() throws Exception {
        mockMvc.perform(post("/api/v1/admin/assignments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "memberId", memberId,
                                "trainerId", adminId
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BAD_REQUEST"));
    }

    @Test
    void adminListUsersReturnsTrainerWorkloadCounts() throws Exception {
        jdbcTemplate.update("UPDATE member_profiles SET trainer_id = ? WHERE user_id = ?", trainerId, memberId);
        jdbcTemplate.update(
                "INSERT INTO video_analyses (member_id, exercise, fps, frame_count, keypoints_json, rep_count, in_eval_set, status) VALUES (?, 'SQUAT', 30, 10, '[]', 2, false, 'PENDING_REVIEW')",
                memberId
        );

        mockMvc.perform(get("/api/v1/admin/users")
                        .param("role", "TRAINER")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].assignedMemberCount").value(1))
                .andExpect(jsonPath("$.data[0].pendingVideoReviewCount").value(1));

        mockMvc.perform(get("/api/v1/admin/users")
                        .param("role", "MEMBER")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].trainerName").value("PT Hung"));
    }

    @Test
    void lockingTrainerWithAssignedMembersReturns409AndBulkTransferLocksAtomically() throws Exception {
        jdbcTemplate.update("UPDATE member_profiles SET trainer_id = ? WHERE user_id = ?", trainerId, memberId);

        String hash = encoder.encode("Secret123");
        jdbcTemplate.update(
                "INSERT INTO users (email, password_hash, full_name, role, status) VALUES (?, ?, ?, 'TRAINER', 'ACTIVE')",
                "trainer2@gymai.vn", hash, "PT Lan"
        );
        Long trainer2Id = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = ?", Long.class, "trainer2@gymai.vn");
        jdbcTemplate.update("INSERT INTO trainer_profiles (user_id, specialty) VALUES (?, ?)", trainer2Id, "Hypertrophy");

        mockMvc.perform(patch("/api/v1/admin/users/{id}/status", trainerId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "LOCKED"))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"));

        mockMvc.perform(post("/api/v1/admin/trainers/{id}/transfer-members", trainerId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "targetTrainerId", trainer2Id,
                                "lockSourceTrainer", true
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.transferredMemberCount").value(1))
                .andExpect(jsonPath("$.data.sourceTrainerStatus").value("LOCKED"))
                .andExpect(jsonPath("$.data.targetTrainerId").value(trainer2Id));

        Long updatedTrainerId = jdbcTemplate.queryForObject(
                "SELECT trainer_id FROM member_profiles WHERE user_id = ?",
                Long.class,
                memberId
        );
        assertThat(updatedTrainerId).isEqualTo(trainer2Id);
    }

    @Test
    void dashboardFlagsAiPtDisagreedVideos() throws Exception {
        jdbcTemplate.update(
                "INSERT INTO video_analyses (member_id, exercise, fps, frame_count, keypoints_json, rep_count, in_eval_set, status) VALUES (?, 'SQUAT', 30, 10, '[]', 2, false, 'REVISED')",
                memberId
        );

        mockMvc.perform(get("/api/v1/admin/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.videos[0].aiPtDisagreed").value(true))
                .andExpect(jsonPath("$.data.videos[0].disagreementSource").value("PT_REVIEW"));
    }
}
