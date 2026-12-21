package com.gymai.modules.user;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public final class UserDtos {

    private UserDtos() {
    }

    public record MemberProfileView(
            Integer heightCm,
            BigDecimal weightKg,
            BigDecimal bodyFatPct,
            Gender gender,
            Integer birthYear,
            Long trainerId,
            String trainerName,
            String trainerEmail,
            String phone,
            String goal,
            String address
    ) {
    }

    public record TrainerProfileView(
            String specialty,
            String bio
    ) {
    }

    public record UserMeResponse(
            Long id,
            String email,
            String fullName,
            Role role,
            UserStatus status,
            MemberProfileView memberProfile,
            TrainerProfileView trainerProfile
    ) {
    }

    public record UpdateMemberProfileRequest(
            @Size(min = 1, max = 120) String fullName,
            @Min(50) @Max(280) Integer heightCm,
            @DecimalMin("20.0") @DecimalMax("400.0") BigDecimal weightKg,
            @DecimalMin("1.0") @DecimalMax("80.0") BigDecimal bodyFatPct,
            Gender gender,
            @Min(1900) @Max(2100) Integer birthYear,
            @Size(max = 32) String phone,
            @Size(max = 255) String goal,
            @Size(max = 255) String address
    ) {
    }
}
