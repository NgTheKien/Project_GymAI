package com.gymai.modules.common;

public final class UserDirectoryDtos {
    private UserDirectoryDtos() {}

    public record MemberOption(
            Long id,
            String fullName,
            String email,
            String status
    ) {}

    public record AdminOverviewResponse(
            long totalUsers,
            long memberCount,
            long trainerCount,
            long adminCount,
            long activeUsers,
            long auditInfoCount,
            long auditWarnCount,
            long auditCriticalCount
    ) {}
}
