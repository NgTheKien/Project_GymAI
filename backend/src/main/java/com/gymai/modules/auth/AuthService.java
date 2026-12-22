package com.gymai.modules.auth;

import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.auth.AuthDtos.AuthResponse;
import com.gymai.modules.auth.AuthDtos.ChangePasswordRequest;
import com.gymai.modules.auth.AuthDtos.LoginRequest;
import com.gymai.modules.auth.AuthDtos.RegisterRequest;
import com.gymai.modules.auth.AuthDtos.UserSummary;
import com.gymai.modules.user.AuditService;
import com.gymai.modules.user.MemberProfile;
import com.gymai.modules.user.MemberProfileRepository;
import com.gymai.modules.user.Role;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import com.gymai.modules.user.UserStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final MemberProfileRepository memberProfileRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuditService auditService;

    public AuthService(
            UserRepository userRepository,
            MemberProfileRepository memberProfileRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuditService auditService
    ) {
        this.userRepository = userRepository;
        this.memberProfileRepository = memberProfileRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.auditService = auditService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new GymAiException(
                    ErrorCode.CONFLICT,
                    "MSG-08: Email này đã được sử dụng. Vui lòng chọn email khác."
            );
        }

        User user = new User();
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setFullName(request.fullName().trim());
        user.setRole(Role.MEMBER);
        user.setStatus(UserStatus.ACTIVE);
        User saved = userRepository.save(user);

        memberProfileRepository.save(new MemberProfile(saved.getId()));
        auditService.log(saved.getId(), "REGISTER_MEMBER", "users", saved.getId());

        return buildAuthResponse(saved);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail).orElse(null);

        if (user == null || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            auditService.logByEmailIfExists(normalizedEmail, "LOGIN_FAILED", "users");
            throw new GymAiException(
                    ErrorCode.UNAUTHORIZED,
                    "MSG-09: Email hoặc mật khẩu không chính xác."
            );
        }

        if (user.getStatus() == UserStatus.LOCKED) {
            auditService.log(user.getId(), "LOGIN_BLOCKED_LOCKED", "users", user.getId());
            throw new GymAiException(
                    ErrorCode.FORBIDDEN,
                    "MSG-04: Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Quản trị viên."
            );
        }

        auditService.log(user.getId(), "LOGIN_SUCCESS", "users", user.getId());
        return buildAuthResponse(user);
    }

    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new GymAiException(ErrorCode.NOT_FOUND, "User not found"));

        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new GymAiException(
                    ErrorCode.BAD_REQUEST,
                    "MSG-09: Mật khẩu hiện tại không chính xác."
            );
        }
        if (passwordEncoder.matches(request.newPassword(), user.getPasswordHash())) {
            throw new GymAiException(
                    ErrorCode.BAD_REQUEST,
                    "Mật khẩu mới phải khác mật khẩu hiện tại."
            );
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        auditService.log(userId, "CHANGE_PASSWORD", "users", userId);
    }

    private AuthResponse buildAuthResponse(User user) {
        String token = jwtService.generateToken(user);
        return new AuthResponse(
                token,
                "Bearer",
                jwtService.getExpirationMs(),
                UserSummary.from(user)
        );
    }
}
