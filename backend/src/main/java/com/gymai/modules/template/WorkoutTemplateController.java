package com.gymai.modules.template;

import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/member/workout-templates")
public class WorkoutTemplateController {

    private final WorkoutTemplateService service;
    private final UserRepository userRepository;

    public WorkoutTemplateController(WorkoutTemplateService service, UserRepository userRepository) {
        this.service = service;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication auth) {
        Long memberId = resolveMemberId(auth);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(Map.of("data", service.listByMember(memberId)));
    }

    @PostMapping
    public ResponseEntity<?> create(
            Authentication auth,
            @RequestBody WorkoutTemplateDtos.CreateTemplateRequest body
    ) {
        Long memberId = resolveMemberId(auth);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of("data", service.create(memberId, body)));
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
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Template not found"));
        }
        return ResponseEntity.ok(Map.of("deleted", true));
    }

    @PostMapping("/progression-check")
    public ResponseEntity<?> checkProgression(
            Authentication auth,
            @RequestBody WorkoutTemplateDtos.ProgressionCheckRequest body
    ) {
        Long memberId = resolveMemberId(auth);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.ok(Map.of("data", service.evaluateProgression(body)));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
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
