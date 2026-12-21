package com.gymai.modules.readiness;

import com.gymai.modules.common.CurrentUserResolver;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
public class DailyReadinessController {

    private final DailyReadinessService service;
    private final CurrentUserResolver userResolver;

    public DailyReadinessController(
            DailyReadinessService service,
            CurrentUserResolver userResolver
    ) {
        this.service = service;
        this.userResolver = userResolver;
    }

    @GetMapping("/api/v1/member/readiness")
    public ResponseEntity<?> getMyReadiness(Authentication auth) {
        Long memberId = userResolver.resolveUserId(auth).orElse(null);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(Map.of("data", service.getHistory(memberId)));
    }

    @PostMapping("/api/v1/member/readiness")
    public ResponseEntity<?> upsertMyReadiness(
            Authentication auth,
            @RequestBody DailyReadinessDtos.UpsertReadinessRequest body
    ) {
        Long memberId = userResolver.resolveUserId(auth).orElse(null);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.ok(Map.of("data", service.upsert(memberId, body)));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    @GetMapping("/api/v1/pt/members/radar")
    public ResponseEntity<?> getTrainerRadar(Authentication auth) {
        Long trainerId = userResolver.resolveUserId(auth).orElse(null);
        if (trainerId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!userResolver.isTrainerOrAdmin(auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Forbidden: TRAINER or ADMIN role required"));
        }
        return ResponseEntity.ok(Map.of("data", service.getTrainerRadar(trainerId)));
    }

    @GetMapping("/api/v1/pt/members/{memberId}/readiness")
    public ResponseEntity<?> getMemberReadinessForTrainer(
            Authentication auth,
            @PathVariable Long memberId
    ) {
        Long trainerId = userResolver.resolveUserId(auth).orElse(null);
        if (trainerId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (!userResolver.isTrainerOrAdmin(auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Forbidden: TRAINER or ADMIN role required"));
        }
        try {
            return ResponseEntity.ok(Map.of(
                    "data",
                    service.getHistoryForTrainer(trainerId, userResolver.isAdmin(auth), memberId)
            ));
        } catch (SecurityException ex) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", ex.getMessage()));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }
}
