package com.gymai.modules.auth;

import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.auth.AuthDtos.AuthResponse;
import com.gymai.modules.auth.AuthDtos.LoginRequest;
import com.gymai.modules.auth.AuthDtos.RegisterRequest;
import com.gymai.modules.auth.AuthDtos.UserSummary;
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

    public AuthService(
            UserRepository userRepository,
            MemberProfileRepository memberProfileRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.memberProfileRepository = memberProfileRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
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

        // BR-07 & SRS 5.1: public registration always assigns MEMBER + ACTIVE
        User user = new User();
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setFullName(request.fullName().trim());
        user.setRole(Role.MEMBER);
        user.setStatus(UserStatus.ACTIVE);
        User saved = userRepository.save(user);

        memberProfileRepository.save(new MemberProfile(saved.getId()));

        return buildAuthResponse(saved);
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new GymAiException(
                        ErrorCode.UNAUTHORIZED,
                        "MSG-09: Email hoặc mật khẩu không chính xác."
                ));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new GymAiException(
                    ErrorCode.UNAUTHORIZED,
                    "MSG-09: Email hoặc mật khẩu không chính xác."
            );
        }

        if (user.getStatus() == UserStatus.LOCKED) {
            throw new GymAiException(
                    ErrorCode.FORBIDDEN,
                    "MSG-04: Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Quản trị viên."
            );
        }

        return buildAuthResponse(user);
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
