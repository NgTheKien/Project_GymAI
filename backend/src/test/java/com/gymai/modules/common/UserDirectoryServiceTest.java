package com.gymai.modules.common;

import com.gymai.modules.auditexplorer.SystemAuditEventRepository;
import com.gymai.modules.user.MemberProfile;
import com.gymai.modules.user.MemberProfileRepository;
import com.gymai.modules.user.Role;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import com.gymai.modules.user.UserStatus;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class UserDirectoryServiceTest {

    @Test
    void mapperUsesDirectUserGettersAndNormalizesRoleCodes() {
        User u = new User();
        u.setId(5L);
        u.setEmail("  member@gymai.vn ");
        u.setRole(Role.TRAINER);
        u.setStatus(UserStatus.LOCKED);

        assertEquals("member@gymai.vn", UserDirectoryMapper.extractEmail(u));
        assertEquals("TRAINER", UserDirectoryMapper.extractRole(u));
        assertEquals("LOCKED", UserDirectoryMapper.extractStatus(u));

        assertEquals("TRAINER", UserDirectoryMapper.normalizeRoleCode("ROLE_PT"));
        assertEquals("ADMIN", UserDirectoryMapper.normalizeRoleCode("ROLE_ADMIN"));
        assertEquals("MEMBER", UserDirectoryMapper.extractRole(null));
        assertEquals("ACTIVE", UserDirectoryMapper.extractStatus(null));
    }

    @Test
    void listMemberOptionsUsesPagedRoleQueryWithNumericIdParsing() {
        UserRepository userRepo = Mockito.mock(UserRepository.class);
        SystemAuditEventRepository auditRepo = Mockito.mock(SystemAuditEventRepository.class);

        User member = new User();
        member.setId(42L);
        member.setFullName("Nguyen Van A");
        member.setEmail("a@gymai.vn");
        member.setRole(Role.MEMBER);
        member.setStatus(UserStatus.ACTIVE);

        when(userRepo.searchByRole(eq(Role.MEMBER), eq("42"), eq(42L), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(member)));

        UserDirectoryService service = new UserDirectoryService(userRepo, auditRepo);
        List<UserDirectoryDtos.MemberOption> options = service.listMemberOptions("42");

        assertEquals(1, options.size());
        assertEquals(42L, options.get(0).id());
        assertEquals("Nguyen Van A", options.get(0).fullName());
        assertEquals("a@gymai.vn", options.get(0).email());
        verify(userRepo, never()).findAll();
    }

    @Test
    void adminOverviewUsesAggregateRoleAndStatusQueries() {
        UserRepository userRepo = Mockito.mock(UserRepository.class);
        SystemAuditEventRepository auditRepo = Mockito.mock(SystemAuditEventRepository.class);

        when(userRepo.countUsersByRole()).thenReturn(List.of(
                new Object[]{Role.MEMBER, 10L},
                new Object[]{Role.TRAINER, 3L},
                new Object[]{Role.ADMIN, 1L}
        ));
        when(userRepo.countByStatus(UserStatus.ACTIVE)).thenReturn(12L);
        when(auditRepo.countBySeverity("INFO")).thenReturn(7L);
        when(auditRepo.countBySeverity("WARN")).thenReturn(2L);
        when(auditRepo.countBySeverity("CRITICAL")).thenReturn(1L);

        UserDirectoryService service = new UserDirectoryService(userRepo, auditRepo);
        UserDirectoryDtos.AdminOverviewResponse overview = service.getAdminOverview();

        assertEquals(14L, overview.totalUsers());
        assertEquals(10L, overview.memberCount());
        assertEquals(3L, overview.trainerCount());
        assertEquals(1L, overview.adminCount());
        assertEquals(12L, overview.activeUsers());
        assertEquals(7L, overview.auditInfoCount());
        assertEquals(2L, overview.auditWarnCount());
        assertEquals(1L, overview.auditCriticalCount());
        verify(userRepo, never()).findAll();
    }

    @Test
    void listMemberOptionsForTrainerFiltersByAssignedMembers() {
        UserRepository userRepo = Mockito.mock(UserRepository.class);
        SystemAuditEventRepository auditRepo = Mockito.mock(SystemAuditEventRepository.class);
        MemberProfileRepository profileRepo = Mockito.mock(MemberProfileRepository.class);

        when(profileRepo.findByTrainerId(10L)).thenReturn(List.of(new MemberProfile(42L)));

        User member = new User();
        member.setId(42L);
        member.setFullName("Assigned Member");
        member.setEmail("m@gymai.vn");
        member.setRole(Role.MEMBER);
        member.setStatus(UserStatus.ACTIVE);

        when(userRepo.searchByRoleAndIdIn(eq(Role.MEMBER), anyCollection(), eq(""), isNull(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(member)));

        UserDirectoryService service = new UserDirectoryService(userRepo, auditRepo, profileRepo);
        List<UserDirectoryDtos.MemberOption> options = service.listMemberOptionsForCaller(10L, false, "");

        assertEquals(1, options.size());
        assertEquals(42L, options.get(0).id());
        verify(userRepo, never()).searchByRole(any(), any(), any(), any());
    }
}
