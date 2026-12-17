package com.gymai.modules.auditexplorer;

import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin/audit-explorer")
public class SystemAuditExplorerController {

    private final SystemAuditExplorerService service;
    private final UserRepository userRepository;

    public SystemAuditExplorerController(SystemAuditExplorerService service, UserRepository userRepository) {
        this.service = service;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<?> search(
            Authentication auth,
            @RequestParam(name = "keyword", required = false) String keyword,
            @RequestParam(name = "severity", required = false) String severity,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "10") int size
    ) {
        if (resolveUser(auth) == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(Map.of("data", service.search(keyword, severity, page, size)));
    }

    @PostMapping
    public ResponseEntity<?> record(
            Authentication auth,
            @RequestBody SystemAuditExplorerDtos.CreateAuditEventRequest body
    ) {
        User actor = resolveUser(auth);
        if (actor == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        try {
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of("data", service.record(actor.getId(), actor.getFullName(), body)));
        } catch (IllegalArgumentException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", ex.getMessage()));
        }
    }

    private User resolveUser(Authentication auth) {
        if (auth == null || !auth.isAuthenticated()) return null;
        String name = auth.getName();
        if (name == null || name.isBlank()) return null;
        try {
            Long id = Long.parseLong(name.trim());
            return userRepository.findById(id).orElse(null);
        } catch (NumberFormatException ignored) {
            return userRepository.findByEmailIgnoreCase(name.trim()).orElse(null);
        }
    }
}
