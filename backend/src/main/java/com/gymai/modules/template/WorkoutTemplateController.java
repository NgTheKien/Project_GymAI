package com.gymai.modules.template;

import com.gymai.modules.common.CurrentUserResolver;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/member/workout-templates")
public class WorkoutTemplateController {

    private final WorkoutTemplateService service;
    private final CurrentUserResolver userResolver;

    public WorkoutTemplateController(
            WorkoutTemplateService service,
            CurrentUserResolver userResolver
    ) {
        this.service = service;
        this.userResolver = userResolver;
    }

    @GetMapping
    public ResponseEntity<?> list(Authentication auth) {
        Long memberId = userResolver.resolveUserId(auth).orElse(null);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(Map.of("data", service.listByMember(memberId)));
    }

    @PostMapping
    public ResponseEntity<?> create(
            Authentication auth,
            @RequestBody WorkoutTemplateDtos.CreateTemplateRequest body
    ) {
        Long memberId = userResolver.resolveUserId(auth).orElse(null);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of("data", service.create(memberId, body)));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(
            Authentication auth,
            @PathVariable Long id,
            @RequestBody WorkoutTemplateDtos.CreateTemplateRequest body
    ) {
        Long memberId = userResolver.resolveUserId(auth).orElse(null);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return service.updateOwned(memberId, id, body)
                    .<ResponseEntity<?>>map(updated -> ResponseEntity.ok(Map.of("data", updated)))
                    .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                            .body(Map.of("message", "Template not found")));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(Authentication auth, @PathVariable Long id) {
        Long memberId = userResolver.resolveUserId(auth).orElse(null);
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
        Long memberId = userResolver.resolveUserId(auth).orElse(null);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.ok(Map.of("data", service.evaluateProgression(body)));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }
}
