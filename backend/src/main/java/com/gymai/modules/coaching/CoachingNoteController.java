package com.gymai.modules.coaching;

import com.gymai.modules.common.CurrentUserResolver;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/coaching-notes")
public class CoachingNoteController {

    private final CoachingNoteService service;
    private final CurrentUserResolver userResolver;

    public CoachingNoteController(
            CoachingNoteService service,
            CurrentUserResolver userResolver
    ) {
        this.service = service;
        this.userResolver = userResolver;
    }

    @GetMapping("/me")
    public ResponseEntity<?> listMine(Authentication auth) {
        Long userId = userResolver.resolveUserId(auth).orElse(null);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(Map.of("data", service.listForMember(userId)));
    }

    @GetMapping("/trainer")
    public ResponseEntity<?> listByTrainer(
            Authentication auth,
            @RequestParam(name = "memberId", required = false) Long memberId
    ) {
        Long trainerId = userResolver.resolveUserId(auth).orElse(null);
        if (trainerId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!userResolver.isTrainerOrAdmin(auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Forbidden: TRAINER or ADMIN role required"));
        }
        return ResponseEntity.ok(Map.of("data", service.listForTrainer(trainerId, memberId)));
    }

    @PostMapping
    public ResponseEntity<?> create(
            Authentication auth,
            @RequestBody CoachingNoteDtos.CreateCoachingNoteRequest body
    ) {
        Long trainerId = userResolver.resolveUserId(auth).orElse(null);
        if (trainerId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!userResolver.isTrainerOrAdmin(auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Forbidden: TRAINER or ADMIN role required"));
        }
        try {
            CoachingNoteDtos.CoachingNoteItem saved = service.createNote(trainerId, userResolver.isAdmin(auth), body);
            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("data", saved));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @PatchMapping("/{id}/acknowledge")
    public ResponseEntity<?> acknowledge(Authentication auth, @PathVariable Long id) {
        Long memberId = userResolver.resolveUserId(auth).orElse(null);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.ok(Map.of("data", service.acknowledgeByMember(memberId, id)));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(Authentication auth, @PathVariable Long id) {
        Long trainerId = userResolver.resolveUserId(auth).orElse(null);
        if (trainerId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!userResolver.isTrainerOrAdmin(auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Forbidden: TRAINER or ADMIN role required"));
        }
        boolean removed = service.deleteByTrainer(trainerId, id);
        if (!removed) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Note not found"));
        }
        return ResponseEntity.ok(Map.of("deleted", true));
    }
}
