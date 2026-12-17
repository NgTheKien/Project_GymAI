package com.gymai.modules.common;

import com.gymai.modules.auditexplorer.SystemAuditEventRepository;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

@Service
public class UserDirectoryService {

    private final UserRepository userRepository;
    private final SystemAuditEventRepository auditRepository;

    public UserDirectoryService(
            UserRepository userRepository,
            SystemAuditEventRepository auditRepository
    ) {
        this.userRepository = userRepository;
        this.auditRepository = auditRepository;
    }

    @Transactional(readOnly = true)
    public List<UserDirectoryDtos.MemberOption> listMemberOptions(String query) {
        String q = query == null ? "" : query.trim().toLowerCase();
        return userRepository.findAll()
                .stream()
                .filter(u -> "MEMBER".equals(UserDirectoryMapper.extractRole(u)))
                .map(this::toMemberOption)
                .filter(opt -> q.isEmpty()
                        || opt.fullName().toLowerCase().contains(q)
                        || opt.email().toLowerCase().contains(q)
                        || String.valueOf(opt.id()).equals(q))
                .sorted(Comparator.comparing(UserDirectoryDtos.MemberOption::fullName, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    @Transactional(readOnly = true)
    public UserDirectoryDtos.AdminOverviewResponse getAdminOverview() {
        List<User> users = userRepository.findAll();
        long members = 0;
        long trainers = 0;
        long admins = 0;
        long active = 0;

        for (User u : users) {
            String role = UserDirectoryMapper.extractRole(u);
            if ("ADMIN".equals(role)) admins++;
            else if ("TRAINER".equals(role)) trainers++;
            else members++;

            String status = UserDirectoryMapper.extractStatus(u);
            if ("ACTIVE".equals(status)) {
                active++;
            }
        }

        return new UserDirectoryDtos.AdminOverviewResponse(
                users.size(),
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
}
