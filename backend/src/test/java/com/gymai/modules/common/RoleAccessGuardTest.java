package com.gymai.modules.common;

import com.gymai.modules.auditexplorer.SystemAuditExplorerController;
import com.gymai.modules.auditexplorer.SystemAuditExplorerDtos;
import com.gymai.modules.auditexplorer.SystemAuditExplorerService;
import com.gymai.modules.coaching.CoachingNoteController;
import com.gymai.modules.coaching.CoachingNoteService;
import com.gymai.modules.readiness.DailyReadinessController;
import com.gymai.modules.readiness.DailyReadinessDtos;
import com.gymai.modules.readiness.DailyReadinessService;
import com.gymai.modules.review.PoseReviewController;
import com.gymai.modules.review.PoseReviewService;
import com.gymai.modules.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class RoleAccessGuardTest {

    private static Authentication authAs(String id, String role) {
        return new UsernamePasswordAuthenticationToken(
                id, null, List.of(new SimpleGrantedAuthority("ROLE_" + role))
        );
    }

    @Test
    void enforces401And403OnTrainerAndAdminEndpoints() {
        CurrentUserResolver resolver = new CurrentUserResolver(Mockito.mock(UserRepository.class));

        CoachingNoteController coachingCtrl = new CoachingNoteController(Mockito.mock(CoachingNoteService.class), resolver);
        DailyReadinessService readinessSvc = Mockito.mock(DailyReadinessService.class);
        when(readinessSvc.getTrainerRadar(2L)).thenReturn(
                new DailyReadinessDtos.TrainerRadarResponse(
                        new DailyReadinessDtos.TrainerRadarSummary(0, 0, 0, 0), List.of()
                )
        );
        DailyReadinessController readinessCtrl = new DailyReadinessController(readinessSvc, resolver);
        PoseReviewController poseCtrl = new PoseReviewController(Mockito.mock(PoseReviewService.class), resolver);

        SystemAuditExplorerService auditSvc = Mockito.mock(SystemAuditExplorerService.class);
        when(auditSvc.search(null, null, 0, 10)).thenReturn(
                new SystemAuditExplorerDtos.AuditPageResponse(List.of(), 0, 10, 0, 0, 0, 0, 0)
        );
        SystemAuditExplorerController auditCtrl = new SystemAuditExplorerController(auditSvc, resolver);

        UserDirectoryService dirSvc = Mockito.mock(UserDirectoryService.class);
        when(dirSvc.getAdminOverview()).thenReturn(new UserDirectoryDtos.AdminOverviewResponse(3, 1, 1, 1, 3, 2, 1, 0));
        UserDirectoryController dirCtrl = new UserDirectoryController(dirSvc, resolver);

        Authentication member = authAs("1", "MEMBER");
        Authentication trainer = authAs("2", "TRAINER");
        Authentication admin = authAs("3", "ADMIN");

        // Unauthenticated -> 401
        assertEquals(HttpStatus.UNAUTHORIZED, readinessCtrl.getTrainerRadar(null).getStatusCode());
        assertEquals(HttpStatus.UNAUTHORIZED, poseCtrl.listSessions(null, null).getStatusCode());
        assertEquals(HttpStatus.UNAUTHORIZED, auditCtrl.search(null, null, null, 0, 10).getStatusCode());
        assertEquals(HttpStatus.UNAUTHORIZED, dirCtrl.getAdminOverview(null).getStatusCode());

        // Member hitting PT/Admin -> 403
        assertEquals(HttpStatus.FORBIDDEN, coachingCtrl.listByTrainer(member, null).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, readinessCtrl.getTrainerRadar(member).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, poseCtrl.listSessions(member, null).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, dirCtrl.listMemberOptions(member, null).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, auditCtrl.search(member, null, null, 0, 10).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, dirCtrl.getAdminOverview(member).getStatusCode());

        // Trainer hitting PT -> 200; hitting Admin -> 403
        assertEquals(HttpStatus.OK, readinessCtrl.getTrainerRadar(trainer).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, auditCtrl.search(trainer, null, null, 0, 10).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, dirCtrl.getAdminOverview(trainer).getStatusCode());

        // Admin hitting Admin -> 200
        assertEquals(HttpStatus.OK, auditCtrl.search(admin, null, null, 0, 10).getStatusCode());
        assertEquals(HttpStatus.OK, dirCtrl.getAdminOverview(admin).getStatusCode());
    }
}
