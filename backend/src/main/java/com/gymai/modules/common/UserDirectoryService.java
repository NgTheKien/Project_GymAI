package com.gymai.modules.common;

import com.gymai.modules.auditexplorer.SystemAuditEventRepository;
import com.gymai.modules.user.MemberProfile;
import com.gymai.modules.user.MemberProfileRepository;
import com.gymai.modules.user.Role;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import com.gymai.modules.user.UserStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Service
public class UserDirectoryService {

    private static final int MAX_MEMBER_OPTIONS = 200;

    private final UserRepository userRepository;
    private final SystemAuditEventRepository auditRepository;
    private final MemberProfileRepository memberProfileRepository;

    public UserDirectoryService(
            UserRepository userRepository,
            SystemAuditEventRepository auditRepository
    ) {
        this(userRepository, auditRepository, null);
    }

    @Autowired
    public UserDirectoryService(
            UserRepository userRepository,
            SystemAuditEventRepository auditRepository,
            MemberProfileRepository memberProfileRepository
    ) {
        this.userRepository = userRepository;
        this.auditRepository = auditRepository;
        this.memberProfileRepository = memberProfileRepository;
    }

    @Transactional(readOnly = true)
    public List<UserDirectoryDtos.MemberOption> listMemberOptionsForCaller(
            Long callerId,
            boolean isAdmin,
            String query
    ) {
        if (isAdmin) {
            return listMemberOptions(query);
        }
        if (callerId == null || memberProfileRepository == null) {
            return List.of();
        }
        Set<Long> assignedIds = new LinkedHashSet<>();
        for (MemberProfile profile : memberProfileRepository.findByTrainerId(callerId)) {
            if (profile != null && profile.getUserId() != null) {
                assignedIds.add(profile.getUserId());
            }
        }
        if (assignedIds.isEmpty()) {
            return List.of();
        }
        String q = query == null ? "" : query.trim();
        Long numericId = parseLongOrNull(q);
        return userRepository
                .searchByRoleAndIdIn(Role.MEMBER, assignedIds, q, numericId, PageRequest.of(0, MAX_MEMBER_OPTIONS))
                .getContent()
                .stream()
                .map(this::toMemberOption)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<UserDirectoryDtos.MemberOption> listMemberOptions(String query) {
        String q = query == null ? "" : query.trim();
        Long numericId = parseLongOrNull(q);
        return userRepository
                .searchByRole(Role.MEMBER, q, numericId, PageRequest.of(0, MAX_MEMBER_OPTIONS))
                .getContent()
                .stream()
                .map(this::toMemberOption)
                .toList();
    }

    @Transactional(readOnly = true)
    public UserDirectoryDtos.AdminOverviewResponse getAdminOverview() {
        long members = 0;
        long trainers = 0;
        long admins = 0;

        for (Object[] row : userRepository.countUsersByRole()) {
            if (row == null || row.length < 2 || row[0] == null || row[1] == null) {
                continue;
            }
            Role role = row[0] instanceof Role r ? r : Role.valueOf(String.valueOf(row[0]));
            long count = ((Number) row[1]).longValue();
            if (role == Role.ADMIN) admins += count;
            else if (role == Role.TRAINER) trainers += count;
            else members += count;
        }

        long totalUsers = members + trainers + admins;
        long active = userRepository.countByStatus(UserStatus.ACTIVE);

        return new UserDirectoryDtos.AdminOverviewResponse(
                totalUsers,
                members,
                trainers,
                admins,
                active,
                auditRepository.countBySeverity("INFO"),
                auditRepository.countBySeverity("WARN"),
                auditRepository.countBySeverity("CRITICAL")
        );
    }

    private UserDirectoryDtos.MemberOption toMemberOption(User u) {
        String name = u.getFullName() == null || u.getFullName().isBlank()
                ? "Hội viên #" + u.getId()
                : u.getFullName().trim();
        return new UserDirectoryDtos.MemberOption(
                u.getId(),
                name,
                UserDirectoryMapper.extractEmail(u),
                UserDirectoryMapper.extractStatus(u)
        );
    }

    private static Long parseLongOrNull(String value) {
        if (value == null || value.isEmpty()) {
            return null;
        }
        try {
            return Long.parseLong(value);
        } catch (NumberFormatException ignored) {
            return null;
        }
    }
}
