package com.gymai.modules.auditexplorer;

import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class SystemAuditExplorerServiceTest {

    @Test
    void searchNormalizesParametersAndReturnsSeverityCounts() {
        SystemAuditEventRepository repo = Mockito.mock(SystemAuditEventRepository.class);
        SystemAuditEvent ev = new SystemAuditEvent(
                1L, "Quản trị viên", "ASSIGN_TRAINER", "member_profiles", "12", "WARN", "Đổi HLV phụ trách"
        );

        when(repo.search(eq("trainer"), eq("WARN"), eq(PageRequest.of(0, 10))))
                .thenReturn(new PageImpl<>(List.of(ev), PageRequest.of(0, 10), 1));
        when(repo.countBySeverity("INFO")).thenReturn(5L);
        when(repo.countBySeverity("WARN")).thenReturn(2L);
        when(repo.countBySeverity("CRITICAL")).thenReturn(0L);

        SystemAuditExplorerService service = new SystemAuditExplorerService(repo);
        SystemAuditExplorerDtos.AuditPageResponse res = service.search("  trainer ", "warn", -1, 10);

        assertEquals(1, res.items().size());
        assertEquals("ASSIGN_TRAINER", res.items().get(0).actionCode());
        assertEquals(5L, res.infoCount());
        assertEquals(2L, res.warnCount());
    }

    @Test
    void recordRejectsInvalidSeverityAndUppercasesActionCode() {
        SystemAuditEventRepository repo = Mockito.mock(SystemAuditEventRepository.class);
        when(repo.save(any())).thenAnswer(inv -> inv.getArgument(0));

        SystemAuditExplorerService service = new SystemAuditExplorerService(repo);
        SystemAuditExplorerDtos.AuditEventItem saved = service.record(
                1L,
                "Admin",
                new SystemAuditExplorerDtos.CreateAuditEventRequest("update_kb_rule", "kb_faults", "4", "info", "Cập nhật góc gối")
        );
        assertEquals("UPDATE_KB_RULE", saved.actionCode());
        assertEquals("INFO", saved.severity());

        assertThrows(IllegalArgumentException.class, () -> service.record(
                1L,
                "Admin",
                new SystemAuditExplorerDtos.CreateAuditEventRequest("TEST", "sys", null, "UNKNOWN", null)
        ));
    }
}
