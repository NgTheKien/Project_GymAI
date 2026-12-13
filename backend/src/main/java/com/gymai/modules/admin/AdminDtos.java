package com.gymai.modules.admin;

import com.gymai.modules.user.Role;
import com.gymai.modules.user.UserStatus;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;

public final class AdminDtos {

    private AdminDtos() {
    }

    public record AdminUserSummary(
            Long id,
            String email,
            String fullName,
            Role role,
            UserStatus status,
            Long trainerId,
            Instant createdAt
    ) {
    }

    public record UpdateUserStatusRequest(
            @NotNull UserStatus status
    ) {
    }

    public record AssignTrainerRequest(
            @NotNull Long memberId,
            @NotNull Long trainerId
    ) {
    }

    public record AssignmentResponse(
            Long memberId,
            Long trainerId,
            String trainerName
    ) {
    }
}
