package com.gymai.modules.coaching;

import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/coaching-notes")
public class CoachingNoteController {

    private final CoachingNoteService service;
    private final UserRepository userRepository;

    public CoachingNoteController(CoachingNoteService service, UserRepository userRepository) {
        this.service = service;
        this.userRepository = userRepository;
    }

    @GetMapping("/me")
    public ResponseEntity<?> listMine(Authentication auth) {
        Long userId = resolveUserId(auth);
        if (userId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(Map.of("data", service.listForMember(userId)));
    }

    @GetMapping("/trainer")
    public ResponseEntity<?> listByTrainer(
            Authentication auth,
            @RequestParam(name = "memberId", required = false) Long memberId
    ) {
        Long trainerId = resolveUserId(auth);
        if (trainerId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(Map.of("data", service.listForTrainer(trainerId, memberId)));
    }

    @PostMapping
    public ResponseEntity<?> create(
            Authentication auth,
            @RequestBody CoachingNoteDtos.CreateCoachingNoteRequest body
    ) {
        Long trainerId = resolveUserId(auth);
        if (trainerId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            CoachingNoteDtos.CoachingNoteItem saved = service.createNote(trainerId, body);
            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("data", saved));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @PatchMapping("/{id}/acknowledge")
    public ResponseEntity<?> acknowledge(Authentication auth, @PathVariable Long id) {
        Long memberId = resolveUserId(auth);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.ok(Map.of("data", service.acknowledgeByMember(memberId, id)));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", ex.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(Authentication auth, @PathVariable Long id) {
        Long trainerId = resolveUserId(auth);
        if (trainerId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        boolean removed = service.deleteByTrainer(trainerId, id);
        if (!removed) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Note not found"));
        }
        return ResponseEntity.ok(Map.of("deleted", true));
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
