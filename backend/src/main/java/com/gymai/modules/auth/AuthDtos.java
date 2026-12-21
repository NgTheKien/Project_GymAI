package com.gymai.modules.auth;

import com.gymai.modules.user.Role;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegisterRequest(
            @NotBlank @Email @Size(max = 150) String email,
            @NotBlank
            @Pattern(
                    regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$",
                    message = "Password must be at least 8 characters with uppercase, lowercase, and a digit (BR-11)"
            )
            String password,
            @NotBlank @Size(max = 120) String fullName
    ) {
    }

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {
    }

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank
            @Pattern(
                    regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$",
                    message = "Password must be at least 8 characters with uppercase, lowercase, and a digit (BR-11)"
            )
            String newPassword
    ) {
    }

    public record UserSummary(
            Long id,
            String email,
            String fullName,
            Role role,
            UserStatus status
    ) {
        public static UserSummary from(User user) {
            return new UserSummary(
                    user.getId(),
                    user.getEmail(),
                    user.getFullName(),
                    user.getRole(),
                    user.getStatus()
            );
        }
    }

    public record AuthResponse(
            String accessToken,
            String tokenType,
            long expiresIn,
            UserSummary user
    ) {
    }
}
