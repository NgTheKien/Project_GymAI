package com.gymai.modules.admin;

import com.gymai.modules.ai.AiCallLog;
import com.gymai.modules.ai.AiCallLogRepository;
import com.gymai.modules.auditexplorer.SystemAuditEvent;
import com.gymai.modules.auditexplorer.SystemAuditEventRepository;
import com.gymai.modules.common.CurrentUserResolver;
import com.gymai.modules.kb.KbExerciseRepository;
import com.gymai.modules.kb.KbFaultRepository;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AdminKbTelemetryControllerTest {

    @Test
    void rejectsNonAdminWith403AndReturnsTelemetryForAdmin() {
        KbFaultRepository faultRepo = Mockito.mock(KbFaultRepository.class);
        KbExerciseRepository exRepo = Mockito.mock(KbExerciseRepository.class);
        AiCallLogRepository aiRepo = Mockito.mock(AiCallLogRepository.class);
        SystemAuditEventRepository auditRepo = Mockito.mock(SystemAuditEventRepository.class);
        CurrentUserResolver resolver = Mockito.mock(CurrentUserResolver.class);

        Authentication memberAuth = Mockito.mock(Authentication.class);
        when(resolver.isAuthenticated(memberAuth)).thenReturn(true);
        when(resolver.isAdmin(memberAuth)).thenReturn(false);

        AdminKbTelemetryController controller = new AdminKbTelemetryController(
                faultRepo, exRepo, aiRepo, auditRepo, resolver
        );

        ResponseEntity<?> forbidden = controller.getAiTelemetry(memberAuth);
        assertEquals(HttpStatus.FORBIDDEN, forbidden.getStatusCode());

        Authentication adminAuth = Mockito.mock(Authentication.class);
        when(resolver.isAuthenticated(adminAuth)).thenReturn(true);
        when(resolver.isAdmin(adminAuth)).thenReturn(true);
        when(aiRepo.count()).thenReturn(10L);
        when(aiRepo.averageLatencyMs()).thenReturn(420.4);
        when(aiRepo.countByFallbackUsedTrue()).thenReturn(2L);
        when(aiRepo.countByStatusNot("SUCCESS")).thenReturn(1L);
        when(aiRepo.summarizeByFeature()).thenReturn(List.<Object[]>of(
                new Object[]{"coach", 6L, 380.0, 1L}
        ));
        when(aiRepo.findTop15ByOrderByCreatedAtDescIdDesc()).thenReturn(List.of(
                new AiCallLog("coach", "gemini-2.5-flash", 350, "SUCCESS", false)
        ));

        ResponseEntity<?> ok = controller.getAiTelemetry(adminAuth);
        assertEquals(HttpStatus.OK, ok.getStatusCode());
        verify(aiRepo, never()).findAll();
    }

    @Test
    void returnsKbRuleHistoryForAdminAndRejectsNonAdmin() {
        KbFaultRepository faultRepo = Mockito.mock(KbFaultRepository.class);
        KbExerciseRepository exRepo = Mockito.mock(KbExerciseRepository.class);
        AiCallLogRepository aiRepo = Mockito.mock(AiCallLogRepository.class);
        SystemAuditEventRepository auditRepo = Mockito.mock(SystemAuditEventRepository.class);
        CurrentUserResolver resolver = Mockito.mock(CurrentUserResolver.class);

        Authentication memberAuth = Mockito.mock(Authentication.class);
        when(resolver.isAuthenticated(memberAuth)).thenReturn(true);
        when(resolver.isAdmin(memberAuth)).thenReturn(false);

        AdminKbTelemetryController controller = new AdminKbTelemetryController(
                faultRepo, exRepo, aiRepo, auditRepo, resolver
        );

        assertEquals(HttpStatus.FORBIDDEN, controller.listKbRuleHistory(memberAuth, 25).getStatusCode());

        Authentication adminAuth = Mockito.mock(Authentication.class);
        when(resolver.isAuthenticated(adminAuth)).thenReturn(true);
        when(resolver.isAdmin(adminAuth)).thenReturn(true);
        when(auditRepo.findByEntityNameInOrderByCreatedAtDescIdDesc(
                List.of("kb_faults", "kb_exercises"), PageRequest.of(0, 25)
        )).thenReturn(List.of(
                new SystemAuditEvent(1L, "Admin", "UPDATE_KB_THRESHOLD", "kb_exercises", "SQUAT", "INFO", "target=90deg")
        ));

        ResponseEntity<?> ok = controller.listKbRuleHistory(adminAuth, 25);
        assertEquals(HttpStatus.OK, ok.getStatusCode());
        verify(auditRepo, never()).findAll();
    }
}
