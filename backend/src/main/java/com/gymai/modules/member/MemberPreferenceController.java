package com.gymai.modules.member;

import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/member")
public class MemberPreferenceController {

    private final MemberPreferenceService service;
    private final UserRepository userRepository;

    public MemberPreferenceController(MemberPreferenceService service, UserRepository userRepository) {
        this.service = service;
        this.userRepository = userRepository;
    }

    @GetMapping("/preferred-slots")
    public ResponseEntity<?> getPreferredSlots(Authentication auth) {
        Long memberId = resolveMemberId(auth);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(Map.of("data", service.getWeeklySlots(memberId)));
    }

    @PutMapping("/preferred-slots")
    public ResponseEntity<?> updatePreferredSlots(
            Authentication auth,
            @RequestBody MemberPreferenceDtos.UpdatePreferredSlotsRequest body
    ) {
        Long memberId = resolveMemberId(auth);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        Map<String, List<String>> saved = service.replaceWeeklySlots(
                memberId,
                body == null ? null : body.weeklySlots()
        );
        return ResponseEntity.ok(Map.of("data", saved));
    }

    @GetMapping("/plan-switches")
    public ResponseEntity<?> listPlanSwitches(Authentication auth) {
        Long memberId = resolveMemberId(auth);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        return ResponseEntity.ok(Map.of("data", service.listPlanHistory(memberId)));
    }

    @PostMapping("/plan-switches")
    public ResponseEntity<?> createPlanSwitch(
            Authentication auth,
            @RequestBody MemberPreferenceDtos.CreatePlanSwitchRequest body
    ) {
        Long memberId = resolveMemberId(auth);
        if (memberId == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        if (body == null || body.newPlanName() == null || body.newPlanName().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "newPlanName is required"));
        }
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("data", service.recordPlanSwitch(memberId, body)));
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
