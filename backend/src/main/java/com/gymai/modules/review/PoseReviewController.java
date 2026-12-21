package com.gymai.modules.review;

import com.gymai.modules.common.CurrentUserResolver;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
public class PoseReviewController {

    private final PoseReviewService service;
    private final CurrentUserResolver userResolver;

    public PoseReviewController(
            PoseReviewService service,
            CurrentUserResolver userResolver
    ) {
        this.service = service;
        this.userResolver = userResolver;
    }

    @GetMapping("/api/v1/pt/pose-reviews")
    public ResponseEntity<?> listSessions(
            Authentication auth,
            @RequestParam(name = "memberId", required = false) Long memberId
    ) {
        ResponseEntity<?> denied = guardTrainerOrAdmin(auth);
        if (denied != null) return denied;
        Long callerId = userResolver.resolveUserId(auth).orElse(null);
        if (callerId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.ok(Map.of("data", service.listSessionsForCaller(callerId, userResolver.isAdmin(auth), memberId)));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        }
    }

    @PostMapping("/api/v1/pt/pose-reviews")
    public ResponseEntity<?> createSession(
            Authentication auth,
            @RequestBody PoseReviewDtos.CreatePoseSessionRequest body
    ) {
        ResponseEntity<?> denied = guardTrainerOrAdmin(auth);
        if (denied != null) return denied;
        Long callerId = userResolver.resolveUserId(auth).orElse(null);
        if (callerId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of("data", service.createSessionForCaller(callerId, userResolver.isAdmin(auth), body)));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/api/v1/pt/pose-reviews/compare")
    public ResponseEntity<?> compareSessions(
            Authentication auth,
            @RequestParam(name = "a") Long firstId,
            @RequestParam(name = "b") Long secondId
    ) {
        ResponseEntity<?> denied = guardTrainerOrAdmin(auth);
        if (denied != null) return denied;
        Long callerId = userResolver.resolveUserId(auth).orElse(null);
        if (callerId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.ok(Map.of("data", service.compareSessionsForCaller(callerId, userResolver.isAdmin(auth), firstId, secondId)));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/api/v1/pt/blind-consensus")
    public ResponseEntity<?> getConsensus(Authentication auth) {
        ResponseEntity<?> denied = guardTrainerOrAdmin(auth);
        if (denied != null) return denied;
        Long callerId = userResolver.resolveUserId(auth).orElse(null);
        if (callerId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(Map.of("data", service.getConsensusOverview(callerId, userResolver.isAdmin(auth))));
    }

    @PostMapping("/api/v1/pt/blind-consensus")
    public ResponseEntity<?> submitVote(
            Authentication auth,
            @RequestBody PoseReviewDtos.SubmitBlindVoteRequest body
    ) {
        ResponseEntity<?> denied = guardTrainerOrAdmin(auth);
        if (denied != null) return denied;
        Long trainerId = userResolver.resolveUserId(auth).orElse(null);
        if (trainerId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.ok(Map.of("data", service.submitBlindVote(trainerId, body)));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/api/v1/member/pose-sessions/compare-latest")
    public ResponseEntity<?> compareLatestForMember(
            Authentication auth,
            @RequestParam(name = "exercise", required = false) String exercise
    ) {
        Long memberId = userResolver.resolveUserId(auth).orElse(null);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(service.compareLatestForMember(memberId, exercise)
                .<Map<String, Object>>map(res -> Map.of("available", true, "data", res))
                .orElseGet(() -> Map.of("available", false)));
    }

    private ResponseEntity<?> guardTrainerOrAdmin(Authentication auth) {
        if (!userResolver.isAuthenticated(auth)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        if (!userResolver.isTrainerOrAdmin(auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Forbidden: TRAINER or ADMIN role required"));
        }
        return null;
    }
}
