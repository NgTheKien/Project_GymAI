package com.gymai.modules.auditexplorer;

import com.gymai.modules.common.CurrentUserResolver;
import com.gymai.modules.user.User;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin/audit-explorer")
public class SystemAuditExplorerController {

    private final SystemAuditExplorerService service;
    private final CurrentUserResolver userResolver;

    public SystemAuditExplorerController(
            SystemAuditExplorerService service,
            CurrentUserResolver userResolver
    ) {
        this.service = service;
        this.userResolver = userResolver;
    }

    @GetMapping
    public ResponseEntity<?> search(
            Authentication auth,
            @RequestParam(name = "keyword", required = false) String keyword,
            @RequestParam(name = "severity", required = false) String severity,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size
    ) {
        if (!userResolver.isAuthenticated(auth)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        if (!userResolver.isAdmin(auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Forbidden: ADMIN role required"));
        }
        return ResponseEntity.ok(Map.of("data", service.search(keyword, severity, page, size)));
    }

    @PostMapping
    public ResponseEntity<?> record(
            Authentication auth,
            @RequestBody SystemAuditExplorerDtos.CreateAuditEventRequest body
    ) {
        if (!userResolver.isAuthenticated(auth)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        if (!userResolver.isAdmin(auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Forbidden: ADMIN role required"));
        }
        User actor = userResolver.resolveUser(auth).orElse(null);
        Long actorId = actor != null ? actor.getId() : userResolver.resolveUserId(auth).orElse(null);
        String actorName = actor != null && actor.getFullName() != null ? actor.getFullName() : auth.getName();
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of("data", service.record(actorId, actorName, body)));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }
}
