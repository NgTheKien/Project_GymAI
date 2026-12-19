package com.gymai.modules.user;

import com.gymai.modules.auditexplorer.SystemAuditEvent;
import com.gymai.modules.auditexplorer.SystemAuditEventRepository;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class AuditService {

    private static final Logger log = LoggerFactory.getLogger(AuditService.class);

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final TransactionTemplate requiresNewTx;
    private SystemAuditEventRepository systemAuditEventRepository;

    @Autowired(required = false)
    public void setSystemAuditEventRepository(SystemAuditEventRepository systemAuditEventRepository) {
        this.systemAuditEventRepository = systemAuditEventRepository;
    }

    public AuditService(
            AuditLogRepository auditLogRepository,
            UserRepository userRepository,
            PlatformTransactionManager transactionManager
    ) {
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
        this.requiresNewTx = new TransactionTemplate(transactionManager);
        this.requiresNewTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    public void log(Long actorId, String action, String entity, Long entityId) {
        if (actorId == null) {
            return;
        }
        boolean committedActor = Boolean.TRUE.equals(
                requiresNewTx.execute(status -> userRepository.existsById(actorId))
        );
        if (committedActor || !TransactionSynchronizationManager.isSynchronizationActive()) {
            writeInNewTx(actorId, action, entity, entityId);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                writeInNewTx(actorId, action, entity, entityId);
            }
        });
    }

    public void logByEmailIfExists(String email, String action, String entity) {
        if (email == null || email.isBlank()) {
            return;
        }
        Long userId = requiresNewTx.execute(status ->
                userRepository.findByEmailIgnoreCase(email.trim()).map(User::getId).orElse(null)
        );
        if (userId != null) {
            writeInNewTx(userId, action, entity, userId);
        } else {
            log.warn("security_audit_anonymous action={} email={}", action, email.trim());
        }
    }

    @Transactional(readOnly = true)
    public List<AuditLog> listRecent(int limit) {
        int safeLimit = Math.max(1, Math.min(100, limit));
        return auditLogRepository
                .findAll(PageRequest.of(0, safeLimit, Sort.by(Sort.Direction.DESC, "createdAt", "id")))
                .getContent();
    }

    private void writeInNewTx(Long actorId, String action, String entity, Long entityId) {
        try {
            requiresNewTx.executeWithoutResult(status -> {
                auditLogRepository.save(new AuditLog(actorId, action, entity, entityId));
                if (systemAuditEventRepository != null) {
                    String actorName = userRepository.findById(actorId)
                            .map(User::getFullName)
                            .filter(n -> n != null && !n.isBlank())
                            .orElse("User #" + actorId);
                    String severity = deriveSeverity(action);
                    systemAuditEventRepository.save(new SystemAuditEvent(
                            actorId,
                            actorName,
                            action,
                            entity,
                            entityId != null ? String.valueOf(entityId) : null,
                            severity,
                            "Synced from security audit"
                    ));
                }
            });
            log.info("security_audit actorId={} action={} entity={} entityId={}", actorId, action, entity, entityId);
        } catch (Exception ex) {
            log.warn("Khong ghi duoc audit_log action={}: {}", action, ex.getMessage());
        }
    }

    private static String deriveSeverity(String action) {
        if (action == null) return "INFO";
        String upper = action.toUpperCase();
        if (upper.contains("LOCK") || upper.contains("REJECT") || upper.contains("FAIL")) {
            return "WARN";
        }
        return "INFO";
    }
}
