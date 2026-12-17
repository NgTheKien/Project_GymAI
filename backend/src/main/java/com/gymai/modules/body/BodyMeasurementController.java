package com.gymai.modules.body;

import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/member/body-measurements")
public class BodyMeasurementController {

    private final BodyMeasurementService service;
    private final UserRepository userRepository;

    public BodyMeasurementController(BodyMeasurementService service, UserRepository userRepository) {
        this.service = service;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication auth) {
        Long memberId = resolveMemberId(auth);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(Map.of("data", service.getHistory(memberId)));
    }

    @PostMapping
    public ResponseEntity<?> create(
            Authentication auth,
            @RequestBody BodyMeasurementDtos.CreateMeasurementRequest body
    ) {
        Long memberId = resolveMemberId(auth);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            BodyMeasurementDtos.MeasurementItem saved = service.create(memberId, body);
            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("data", saved));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(Authentication auth, @PathVariable Long id) {
        Long memberId = resolveMemberId(auth);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        boolean removed = service.deleteOwned(memberId, id);
        if (!removed) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Measurement not found"));
        }
        return ResponseEntity.ok(Map.of("deleted", true));
    }

    private Long resolveMemberId(Authentication auth) {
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
