package com.gymai.modules.review;

import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/pt")
public class PoseReviewController {

    private final PoseReviewService service;
    private final UserRepository userRepository;

    public PoseReviewController(PoseReviewService service, UserRepository userRepository) {
        this.service = service;
        this.userRepository = userRepository;
    }

    @GetMapping("/pose-reviews")
    public ResponseEntity<?> listSessions(
            Authentication auth,
            @RequestParam(name = "memberId", required = false) Long memberId
    ) {
        if (resolveUserId(auth) == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(Map.of("data", service.listSessions(memberId)));
    }

    @PostMapping("/pose-reviews")
    public ResponseEntity<?> createSession(
            Authentication auth,
            @RequestBody PoseReviewDtos.CreatePoseSessionRequest body
    ) {
        if (resolveUserId(auth) == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of("data", service.createSession(body)));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/pose-reviews/compare")
    public ResponseEntity<?> compareSessions(
            Authentication auth,
            @RequestParam(name = "a") Long firstId,
            @RequestParam(name = "b") Long secondId
    ) {
        if (resolveUserId(auth) == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.ok(Map.of("data", service.compareSessions(firstId, secondId)));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/blind-consensus")
    public ResponseEntity<?> getConsensus(Authentication auth) {
        if (resolveUserId(auth) == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(Map.of("data", service.getConsensusOverview()));
    }

    @PostMapping("/blind-consensus")
    public ResponseEntity<?> submitVote(
            Authentication auth,
            @RequestBody PoseReviewDtos.SubmitBlindVoteRequest body
    ) {
        Long trainerId = resolveUserId(auth);
        if (trainerId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.ok(Map.of("data", service.submitBlindVote(trainerId, body)));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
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
