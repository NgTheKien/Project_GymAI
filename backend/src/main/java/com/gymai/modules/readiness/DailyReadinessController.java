package com.gymai.modules.readiness;

import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
public class DailyReadinessController {

    private final DailyReadinessService service;
    private final UserRepository userRepository;

    public DailyReadinessController(DailyReadinessService service, UserRepository userRepository) {
        this.service = service;
        this.userRepository = userRepository;
    }

    @GetMapping("/api/v1/member/readiness")
    public ResponseEntity<?> getMyReadiness(Authentication auth) {
        Long memberId = resolveUserId(auth);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(Map.of("data", service.getHistory(memberId)));
    }

    @PostMapping("/api/v1/member/readiness")
    public ResponseEntity<?> upsertMyReadiness(
            Authentication auth,
            @RequestBody DailyReadinessDtos.UpsertReadinessRequest body
    ) {
        Long memberId = resolveUserId(auth);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.ok(Map.of("data", service.upsert(memberId, body)));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/api/v1/pt/members/radar")
    public ResponseEntity<?> getTrainerRadar(Authentication auth) {
        Long trainerId = resolveUserId(auth);
        if (trainerId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(Map.of("data", service.getTrainerRadar(trainerId)));
    }

    private Long resolveUserId(Authentication auth) {
        if (auth == null || !auth.isAuthenticated()) return null;
        String name = auth.getName();
        if (name == null || name.isBlank()) return null;
        try {
            return Long.parseLong(name.trim());
        } catch (NumberFormatException ignored) {
            return userRepository.findByEmailIgnoreCase(name.trim()).map(User::getId).orElse(null);
        }
    }
}
