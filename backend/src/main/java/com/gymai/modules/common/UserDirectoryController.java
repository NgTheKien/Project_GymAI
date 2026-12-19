package com.gymai.modules.common;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
public class UserDirectoryController {

    private final UserDirectoryService directoryService;
    private final CurrentUserResolver userResolver;

    public UserDirectoryController(
            UserDirectoryService directoryService,
            CurrentUserResolver userResolver
    ) {
        this.directoryService = directoryService;
        this.userResolver = userResolver;
    }

    @GetMapping("/api/v1/pt/members/options")
    public ResponseEntity<?> listMemberOptions(
            Authentication auth,
            @RequestParam(name = "q", required = false) String query
    ) {
        if (!userResolver.isAuthenticated(auth)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        if (!userResolver.isTrainerOrAdmin(auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Forbidden: TRAINER or ADMIN role required"));
        }
        Long callerId = userResolver.resolveUserId(auth).orElse(null);
        if (callerId == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(Map.of("data",
                directoryService.listMemberOptionsForCaller(callerId, userResolver.isAdmin(auth), query)));
    }

    @GetMapping("/api/v1/admin/overview")
    public ResponseEntity<?> getAdminOverview(Authentication auth) {
        if (!userResolver.isAuthenticated(auth)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        if (!userResolver.isAdmin(auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Forbidden: ADMIN role required"));
        }
        return ResponseEntity.ok(Map.of("data", directoryService.getAdminOverview()));
    }
}
