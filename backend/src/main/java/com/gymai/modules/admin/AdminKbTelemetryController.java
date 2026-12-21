package com.gymai.modules.admin;

import com.gymai.modules.ai.AiCallLog;
import com.gymai.modules.ai.AiCallLogRepository;
import com.gymai.modules.auditexplorer.SystemAuditEvent;
import com.gymai.modules.auditexplorer.SystemAuditEventRepository;
import com.gymai.modules.common.CurrentUserResolver;
import com.gymai.modules.kb.KbExercise;
import com.gymai.modules.kb.KbExerciseRepository;
import com.gymai.modules.kb.KbFault;
import com.gymai.modules.kb.KbFaultRepository;
import com.gymai.modules.user.User;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminKbTelemetryController {

    private final KbFaultRepository faultRepository;
    private final KbExerciseRepository exerciseRepository;
    private final AiCallLogRepository aiCallLogRepository;
    private final SystemAuditEventRepository auditRepository;
    private final CurrentUserResolver userResolver;

    public AdminKbTelemetryController(
            KbFaultRepository faultRepository,
            KbExerciseRepository exerciseRepository,
            AiCallLogRepository aiCallLogRepository,
            SystemAuditEventRepository auditRepository,
            CurrentUserResolver userResolver
    ) {
        this.faultRepository = faultRepository;
        this.exerciseRepository = exerciseRepository;
        this.aiCallLogRepository = aiCallLogRepository;
        this.auditRepository = auditRepository;
        this.userResolver = userResolver;
    }

    public record FaultRuleItem(
            Long id,
            String patternCode,
            String errorType,
            String nameVi,
            String nameEn,
            String fixVi,
            String fixEn,
            String sourceCode
    ) {}

    public record ExerciseThresholdItem(
            String code,
            String nameVi,
            String nameEn,
            String patternCode,
            String primaryJoint,
            String repPeak,
            Double targetAngleDeg,
            Double minRomDeg,
            Double torsoLeanMaxDeg
    ) {}

    public record KbAuditHistoryItem(
            Long id,
            String actorName,
            String actionCode,
            String entityName,
            String entityId,
            String detail,
            Instant createdAt
    ) {}

    public record UpdateFaultRuleRequest(String nameVi, String nameEn, String fixVi, String fixEn) {}

    public record UpdateExerciseThresholdRequest(Double targetAngleDeg, Double minRomDeg, Double torsoLeanMaxDeg) {}

    public record FeatureTelemetryItem(String feature, long callCount, int avgLatencyMs, double fallbackRatePct) {}

    public record RecentAiLogItem(Long id, String feature, String model, int latencyMs, String status, boolean fallbackUsed, Instant createdAt) {}

    public record AiTelemetryResponse(
            long totalCalls,
            int avgLatencyMs,
            double fallbackRatePct,
            double errorRatePct,
            List<FeatureTelemetryItem> byFeature,
            List<RecentAiLogItem> recentLogs
    ) {}

    @GetMapping("/kb-rules")
    @Transactional(readOnly = true)
    public ResponseEntity<?> listKbRules(
            Authentication auth,
            @RequestParam(name = "q", required = false) String query
    ) {
        ResponseEntity<?> guard = guardAdmin(auth);
        if (guard != null) return guard;

        List<FaultRuleItem> faults = faultRepository
                .findAll(PageRequest.of(0, 100, Sort.by("patternCode", "errorType")))
                .getContent()
                .stream()
                .map(AdminKbTelemetryController::toFaultItem)
                .toList();

        String q = query == null ? "" : query.trim().toLowerCase();
        List<ExerciseThresholdItem> exercises = exerciseRepository
                .findAll(PageRequest.of(0, 60, Sort.by("code")))
                .getContent()
                .stream()
                .filter(e -> q.isEmpty()
                        || e.getCode().toLowerCase().contains(q)
                        || e.getNameVi().toLowerCase().contains(q)
                        || e.getNameEn().toLowerCase().contains(q))
                .map(AdminKbTelemetryController::toExerciseItem)
                .toList();

        return ResponseEntity.ok(Map.of("data", Map.of("faults", faults, "exercises", exercises)));
    }

    @PutMapping("/kb-rules/faults/{id}")
    @Transactional
    public ResponseEntity<?> updateFaultRule(
            Authentication auth,
            @PathVariable Long id,
            @RequestBody UpdateFaultRuleRequest req
    ) {
        ResponseEntity<?> guard = guardAdmin(auth);
        if (guard != null) return guard;
        if (req == null || req.nameVi() == null || req.nameVi().isBlank() || req.fixVi() == null || req.fixVi().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "nameVi and fixVi are required"));
        }

        KbFault fault = faultRepository.findById(id).orElse(null);
        if (fault == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "KB fault not found"));
        }

        fault.updateRule(req.nameVi(), req.nameEn(), req.fixVi(), req.fixEn());
        KbFault saved = faultRepository.save(fault);
        recordAudit(auth, "UPDATE_KB_FAULT", "kb_faults", String.valueOf(saved.getId()),
                "Updated " + saved.getPatternCode() + "/" + saved.getErrorType());
        return ResponseEntity.ok(Map.of("data", toFaultItem(saved)));
    }

    @PutMapping("/kb-rules/exercises/{code}")
    @Transactional
    public ResponseEntity<?> updateExerciseThreshold(
            Authentication auth,
            @PathVariable String code,
            @RequestBody UpdateExerciseThresholdRequest req
    ) {
        ResponseEntity<?> guard = guardAdmin(auth);
        if (guard != null) return guard;
        if (req == null || req.targetAngleDeg() == null || req.minRomDeg() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "targetAngleDeg and minRomDeg are required"));
        }
        if (req.targetAngleDeg() < 10.0 || req.targetAngleDeg() > 180.0
                || req.minRomDeg() < 5.0 || req.minRomDeg() > 180.0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Angle thresholds out of valid range"));
        }

        KbExercise ex = exerciseRepository.findById(code).orElse(null);
        if (ex == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "KB exercise not found"));
        }

        ex.updateThresholds(req.targetAngleDeg(), req.minRomDeg(), req.torsoLeanMaxDeg());
        KbExercise saved = exerciseRepository.save(ex);
        String detail = "target=" + saved.getTargetAngleDeg() + "deg, minRom=" + saved.getMinRomDeg() + "deg"
                + (saved.getTorsoLeanMaxDeg() != null ? ", torsoMax=" + saved.getTorsoLeanMaxDeg() + "deg" : "");
        recordAudit(auth, "UPDATE_KB_THRESHOLD", "kb_exercises", saved.getCode(), detail);
        return ResponseEntity.ok(Map.of("data", toExerciseItem(saved)));
    }

    @GetMapping("/kb-rules/history")
    @Transactional(readOnly = true)
    public ResponseEntity<?> listKbRuleHistory(
            Authentication auth,
            @RequestParam(name = "limit", defaultValue = "25") int limit
    ) {
        ResponseEntity<?> guard = guardAdmin(auth);
        if (guard != null) return guard;

        int safeLimit = Math.max(1, Math.min(50, limit));
        List<KbAuditHistoryItem> items = auditRepository
                .findByEntityNameInOrderByCreatedAtDescIdDesc(List.of("kb_faults", "kb_exercises"), PageRequest.of(0, safeLimit))
                .stream()
                .map(e -> new KbAuditHistoryItem(
                        e.getId(), e.getActorName(), e.getActionCode(),
                        e.getEntityName(), e.getEntityId(), e.getDetail(), e.getCreatedAt()
                ))
                .toList();
        return ResponseEntity.ok(Map.of("data", items));
    }

    @GetMapping("/ai-telemetry")
    @Transactional(readOnly = true)
    public ResponseEntity<?> getAiTelemetry(Authentication auth) {
        ResponseEntity<?> guard = guardAdmin(auth);
        if (guard != null) return guard;

        long total = aiCallLogRepository.count();
        Double avg = aiCallLogRepository.averageLatencyMs();
        int avgLatency = avg != null ? (int) Math.round(avg) : 0;
        long fallbacks = aiCallLogRepository.countByFallbackUsedTrue();
        long errors = aiCallLogRepository.countByStatusNot("SUCCESS");

        double fallbackPct = total == 0 ? 0.0 : Math.round((fallbacks * 1000.0) / total) / 10.0;
        double errorPct = total == 0 ? 0.0 : Math.round((errors * 1000.0) / total) / 10.0;

        List<FeatureTelemetryItem> byFeature = aiCallLogRepository.summarizeByFeature()
                .stream()
                .map(row -> {
                    String feat = String.valueOf(row[0]);
                    long cnt = ((Number) row[1]).longValue();
                    int featAvg = (int) Math.round(((Number) row[2]).doubleValue());
                    long featFb = row[3] != null ? ((Number) row[3]).longValue() : 0L;
                    double featFbPct = cnt == 0 ? 0.0 : Math.round((featFb * 1000.0) / cnt) / 10.0;
                    return new FeatureTelemetryItem(feat, cnt, featAvg, featFbPct);
                })
                .toList();

        List<RecentAiLogItem> recent = aiCallLogRepository.findTop15ByOrderByCreatedAtDescIdDesc()
                .stream()
                .map(l -> new RecentAiLogItem(
                        l.getId(), l.getFeature(), l.getModel(), l.getLatencyMs(),
                        l.getStatus(), l.isFallbackUsed(), l.getCreatedAt()
                ))
                .toList();

        return ResponseEntity.ok(Map.of("data", new AiTelemetryResponse(
                total, avgLatency, fallbackPct, errorPct, byFeature, recent
        )));
    }

    private ResponseEntity<?> guardAdmin(Authentication auth) {
        if (!userResolver.isAuthenticated(auth)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        if (!userResolver.isAdmin(auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Forbidden: ADMIN role required"));
        }
        return null;
    }

    private void recordAudit(Authentication auth, String action, String entity, String entityId, String detail) {
        User actor = userResolver.resolveUser(auth).orElse(null);
        Long actorId = actor != null ? actor.getId() : null;
        String actorName = actor != null && actor.getFullName() != null ? actor.getFullName() : "Admin";
        auditRepository.save(new SystemAuditEvent(actorId, actorName, action, entity, entityId, "INFO", detail));
    }

    private static FaultRuleItem toFaultItem(KbFault f) {
        return new FaultRuleItem(
                f.getId(), f.getPatternCode(), f.getErrorType(),
                f.getNameVi(), f.getNameEn(), f.getFixVi(), f.getFixEn(), f.getSourceCode()
        );
    }

    private static ExerciseThresholdItem toExerciseItem(KbExercise e) {
        return new ExerciseThresholdItem(
                e.getCode(), e.getNameVi(), e.getNameEn(), e.getPatternCode(),
                e.getPrimaryJoint(), e.getRepPeak(), e.getTargetAngleDeg(), e.getMinRomDeg(), e.getTorsoLeanMaxDeg()
        );
    }
}
