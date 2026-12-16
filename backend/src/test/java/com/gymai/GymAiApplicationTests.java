package com.gymai;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class GymAiApplicationTests {

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void flywayCreatesAllElevenSrsTables() {
        List<String> expectedTables = List.of(
                "users",
                "member_profiles",
                "trainer_profiles",
                "posture_analyses",
                "video_analyses",
                "rep_results",
                "workout_sessions",
                "workout_sets",
                "progress_alerts",
                "video_labels",
                "audit_logs"
        );

        List<String> actualTables = jdbcTemplate.queryForList(
                "SELECT LOWER(table_name) FROM information_schema.tables WHERE LOWER(table_schema) = 'public'",
                String.class
        );

        assertThat(actualTables).containsAll(expectedTables);
    }
}
