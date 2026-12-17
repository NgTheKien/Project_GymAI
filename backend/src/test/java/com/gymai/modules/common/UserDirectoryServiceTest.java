package com.gymai.modules.common;

import com.gymai.modules.auditexplorer.SystemAuditEventRepository;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class UserDirectoryServiceTest {

    enum SampleRole { MEMBER, TRAINER, ADMIN }

    record FakeRoleObj(String code) {
        public String getCode() { return code; }
    }

    record FakeUserWithStringRole(String email, String role, String status) {
        public String getEmail() { return email; }
        public String getRole() { return role; }
        public String getStatus() { return status; }
    }

    record FakeUserWithEnumRole(String email, SampleRole role, boolean active) {
        public String getEmail() { return email; }
        public SampleRole getRole() { return role; }
        public boolean isActive() { return active; }
    }

    record FakeUserWithNestedRole(String username, FakeRoleObj role) {
        public String getUsername() { return username; }
        public FakeRoleObj getRole() { return role; }
    }

    @Test
    void mapperHandlesStringEnumAndNestedRoleRepresentations() {
        assertEquals("TRAINER", UserDirectoryMapper.extractRole(new FakeUserWithStringRole("a@b.vn", "ROLE_PT", "ACTIVE")));
        assertEquals("a@b.vn", UserDirectoryMapper.extractEmail(new FakeUserWithStringRole("a@b.vn", "ROLE_PT", "ACTIVE")));
        assertEquals("ACTIVE", UserDirectoryMapper.extractStatus(new FakeUserWithStringRole("a@b.vn", "ROLE_PT", "ACTIVE")));

        assertEquals("ADMIN", UserDirectoryMapper.extractRole(new FakeUserWithEnumRole("adm@b.vn", SampleRole.ADMIN, false)));
        assertEquals("INACTIVE", UserDirectoryMapper.extractStatus(new FakeUserWithEnumRole("adm@b.vn", SampleRole.ADMIN, false)));

        assertEquals("MEMBER", UserDirectoryMapper.extractRole(new FakeUserWithNestedRole("m@b.vn", new FakeRoleObj("ROLE_MEMBER"))));
    }

    @Test
    void adminOverviewCombinesUserAndAuditCounts() {
        UserRepository userRepo = Mockito.mock(UserRepository.class);
        SystemAuditEventRepository auditRepo = Mockito.mock(SystemAuditEventRepository.class);
        User u1 = Mockito.mock(User.class);
        when(userRepo.findAll()).thenReturn(List.of(u1));
        when(auditRepo.countBySeverity("INFO")).thenReturn(7L);
        when(auditRepo.countBySeverity("WARN")).thenReturn(2L);
        when(auditRepo.countBySeverity("CRITICAL")).thenReturn(1L);

        UserDirectoryService service = new UserDirectoryService(userRepo, auditRepo);
        UserDirectoryDtos.AdminOverviewResponse overview = service.getAdminOverview();

        assertEquals(1L, overview.totalUsers());
        assertEquals(7L, overview.auditInfoCount());
        assertEquals(2L, overview.auditWarnCount());
        assertEquals(1L, overview.auditCriticalCount());
    }
}
