package com.gymai.modules.admin;

import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.admin.AdminDtos.AdminDashboardResponse;
import com.gymai.modules.admin.AdminDtos.AdminUserSummary;
import com.gymai.modules.admin.AdminDtos.AdminVideoEvalItem;
import com.gymai.modules.admin.AdminDtos.AssignTrainerRequest;
import com.gymai.modules.admin.AdminDtos.AssignmentResponse;
import com.gymai.modules.admin.AdminDtos.BulkTransferTrainerRequest;
import com.gymai.modules.admin.AdminDtos.BulkTransferTrainerResponse;
import com.gymai.modules.auditexplorer.SystemAuditEvent;
import com.gymai.modules.auditexplorer.SystemAuditEventRepository;
import com.gymai.modules.eval.EvalService;
import com.gymai.modules.user.AuditLog;
import com.gymai.modules.user.AuditService;
import com.gymai.modules.user.MemberProfile;
import com.gymai.modules.user.MemberProfileRepository;
import com.gymai.modules.user.Role;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import com.gymai.modules.user.UserStatus;
import com.gymai.modules.video.ReviewStatus;
import com.gymai.modules.video.VideoAnalysis;
import com.gymai.modules.video.VideoAnalysisRepository;
import com.gymai.modules.workout.WorkoutSessionRepository;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final MemberProfileRepository memberProfileRepository;
    private final AuditService auditService;
    private final VideoAnalysisRepository videoAnalysisRepository;
    private final WorkoutSessionRepository workoutSessionRepository;
    private final EvalService evalService;
    private final SystemAuditEventRepository systemAuditEventRepository;

    public AdminService(
            UserRepository userRepository,
            MemberProfileRepository memberProfileRepository,
            AuditService auditService,
            VideoAnalysisRepository videoAnalysisRepository,
            WorkoutSessionRepository workoutSessionRepository,
            EvalService evalService,
            SystemAuditEventRepository systemAuditEventRepository
    ) {
        this.userRepository = userRepository;
        this.memberProfileRepository = memberProfileRepository;
        this.auditService = auditService;
        this.videoAnalysisRepository = videoAnalysisRepository;
        this.workoutSessionRepository = workoutSessionRepository;
        this.evalService = evalService;
        this.systemAuditEventRepository = systemAuditEventRepository;
    }

    @Transactional(readOnly = true)
    public List<AdminUserSummary> listUsers(Role role, UserStatus status) {
        List<User> users;
        if (role != null && status != null) users = userRepository.findByRoleAndStatus(role, status);
        else if (role != null) users = userRepository.findByRole(role);
        else if (status != null) users = userRepository.findByStatus(status);
        else users = userRepository.findAll(PageRequest.of(0, 200, Sort.by(Sort.Direction.DESC, "id"))).getContent();

        List<Long> memberIds = users.stream().filter(u -> u.getRole() == Role.MEMBER).map(User::getId).toList();
        Map<Long, Long> trainerByMemberId = memberIds.isEmpty()
                ? Map.of()
                : memberProfileRepository.findAllById(memberIds).stream()
                        .filter(p -> p.getTrainerId() != null)
                        .collect(Collectors.toMap(MemberProfile::getUserId, MemberProfile::getTrainerId));

        Set<Long> assignedTrainerIds = new LinkedHashSet<>(trainerByMemberId.values());
        Map<Long, String> trainerNameById = assignedTrainerIds.isEmpty()
                ? Map.of()
                : userRepository.findAllById(assignedTrainerIds).stream()
                        .collect(Collectors.toMap(User::getId, User::getFullName));

        List<Long> trainerIds = users.stream().filter(u -> u.getRole() == Role.TRAINER).map(User::getId).toList();
        Map<Long, Long> memberCountByTrainer = new HashMap<>();
        Map<Long, Long> pendingVideoByTrainer = new HashMap<>();
        if (!trainerIds.isEmpty()) {
            for (Object[] row : memberProfileRepository.countAssignedMembersByTrainerIds(trainerIds)) {
                memberCountByTrainer.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
            }
            for (Object[] row : videoAnalysisRepository.countVideosByTrainerIdsAndStatus(trainerIds, ReviewStatus.PENDING_REVIEW)) {
                pendingVideoByTrainer.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
            }
        }

        return users.stream()
                .map(u -> {
                    Long assignedTrainerId = trainerByMemberId.get(u.getId());
                    String assignedTrainerName = assignedTrainerId != null ? trainerNameById.get(assignedTrainerId) : null;
                    long assignedCount = u.getRole() == Role.TRAINER ? memberCountByTrainer.getOrDefault(u.getId(), 0L) : 0L;
                    long pendingCount = u.getRole() == Role.TRAINER ? pendingVideoByTrainer.getOrDefault(u.getId(), 0L) : 0L;
                    return new AdminUserSummary(
                            u.getId(), u.getEmail(), u.getFullName(), u.getRole(),
                            u.getStatus(), assignedTrainerId, assignedTrainerName,
                            assignedCount, pendingCount, u.getCreatedAt()
                    );
                })
                .toList();
    }

    @Transactional
    public AdminUserSummary updateUserStatus(Long actorId, Long targetUserId, UserStatus newStatus) {
        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new GymAiException(ErrorCode.NOT_FOUND, "User not found"));

        if (user.getRole() == Role.TRAINER && newStatus == UserStatus.LOCKED) {
            long assignedCount = memberProfileRepository.countByTrainerId(user.getId());
            if (assignedCount > 0) {
                throw new GymAiException(
                        ErrorCode.CONFLICT,
                        "Không thể khóa PT đang phụ trách " + assignedCount + " hội viên. Vui lòng chuyển hội viên sang PT khác trước."
                );
            }
        }

        user.setStatus(newStatus);
        User saved = userRepository.save(user);

        auditService.log(actorId, "UPDATE_USER_STATUS_" + newStatus.name(), "users", saved.getId());
        Long trainerId = saved.getRole() == Role.MEMBER
                ? memberProfileRepository.findById(saved.getId()).map(MemberProfile::getTrainerId).orElse(null)
                : null;
        String trainerName = trainerId != null
                ? userRepository.findById(trainerId).map(User::getFullName).orElse(null)
                : null;
        long assignedCount = saved.getRole() == Role.TRAINER ? memberProfileRepository.countByTrainerId(saved.getId()) : 0L;

        return new AdminUserSummary(
                saved.getId(), saved.getEmail(), saved.getFullName(), saved.getRole(),
                saved.getStatus(), trainerId, trainerName, assignedCount, 0L, saved.getCreatedAt()
        );
    }

    @Transactional
    public BulkTransferTrainerResponse transferTrainerMembers(
            Long actorId,
            Long sourceTrainerId,
            BulkTransferTrainerRequest request
    ) {
        User sourceTrainer = userRepository.findById(sourceTrainerId)
                .orElseThrow(() -> new GymAiException(ErrorCode.NOT_FOUND, "Source trainer not found"));
        if (sourceTrainer.getRole() != Role.TRAINER) {
            throw new GymAiException(ErrorCode.BAD_REQUEST, "Source user is not a TRAINER");
        }
        User targetTrainer = userRepository.findById(request.targetTrainerId())
                .orElseThrow(() -> new GymAiException(ErrorCode.NOT_FOUND, "Target trainer not found"));
        if (targetTrainer.getRole() != Role.TRAINER || targetTrainer.getStatus() != UserStatus.ACTIVE) {
            throw new GymAiException(ErrorCode.BAD_REQUEST, "Target trainer must be an ACTIVE TRAINER");
        }
        if (sourceTrainerId.equals(targetTrainer.getId())) {
            throw new GymAiException(ErrorCode.BAD_REQUEST, "Target trainer must be different from source trainer");
        }

        int transferred = memberProfileRepository.reassignAllMembers(sourceTrainerId, targetTrainer.getId());
        auditService.log(actorId, "BULK_REASSIGN_TRAINER", "member_profiles", sourceTrainerId);

        User actor = userRepository.findById(actorId).orElse(null);
        String actorName = actor != null && actor.getFullName() != null ? actor.getFullName() : "Admin";
        systemAuditEventRepository.save(new SystemAuditEvent(
                actorId,
                actorName,
                "BULK_REASSIGN_TRAINER",
                "member_profiles",
                String.valueOf(sourceTrainerId),
                "WARN",
                "Transferred " + transferred + " members from PT #" + sourceTrainerId + " to " + targetTrainer.getFullName()
        ));

        if (Boolean.TRUE.equals(request.lockSourceTrainer())) {
            sourceTrainer.setStatus(UserStatus.LOCKED);
            sourceTrainer = userRepository.save(sourceTrainer);
            auditService.log(actorId, "UPDATE_USER_STATUS_LOCKED", "users", sourceTrainerId);
            systemAuditEventRepository.save(new SystemAuditEvent(
                    actorId,
                    actorName,
                    "UPDATE_USER_STATUS_LOCKED",
                    "users",
                    String.valueOf(sourceTrainerId),
                    "WARN",
                    "Locked PT " + sourceTrainer.getFullName() + " after transferring " + transferred + " members"
            ));
        }

        return new BulkTransferTrainerResponse(
                sourceTrainerId,
                targetTrainer.getId(),
                targetTrainer.getFullName(),
                transferred,
                sourceTrainer.getStatus()
        );
    }

    @Transactional
    public AssignmentResponse assignTrainer(Long actorId, AssignTrainerRequest request) {
        User member = userRepository.findById(request.memberId())
                .orElseThrow(() -> new GymAiException(ErrorCode.NOT_FOUND, "Member not found"));
        if (member.getRole() != Role.MEMBER) {
            throw new GymAiException(ErrorCode.BAD_REQUEST, "Target user is not a MEMBER");
        }
        User trainer = userRepository.findById(request.trainerId())
                .orElseThrow(() -> new GymAiException(ErrorCode.NOT_FOUND, "Trainer not found"));
        if (trainer.getRole() != Role.TRAINER) {
            throw new GymAiException(ErrorCode.BAD_REQUEST, "Assigned user is not a TRAINER");
        }

        MemberProfile profile = memberProfileRepository.findById(member.getId())
                .orElseGet(() -> new MemberProfile(member.getId()));
        profile.setTrainerId(trainer.getId());
        memberProfileRepository.save(profile);

        auditService.log(actorId, "ASSIGN_TRAINER", "member_profiles", member.getId());
        return new AssignmentResponse(member.getId(), trainer.getId(), trainer.getFullName());
    }

    @Transactional
    public AdminVideoEvalItem toggleVideoEvalSet(Long actorId, Long videoId, boolean inEvalSet) {
        VideoAnalysis video = videoAnalysisRepository.findById(videoId)
                .orElseThrow(() -> new GymAiException(ErrorCode.NOT_FOUND, "Video analysis not found"));
        video.setInEvalSet(inEvalSet);
        VideoAnalysis saved = videoAnalysisRepository.save(video);

        auditService.log(
                actorId,
                inEvalSet ? "ADD_VIDEO_TO_EVAL_SET" : "REMOVE_VIDEO_FROM_EVAL_SET",
                "video_analyses",
                saved.getId()
        );

        User member = userRepository.findById(saved.getMemberId()).orElse(null);
        boolean ptReviewDisagreed = saved.getStatus() == ReviewStatus.REVISED || saved.getStatus() == ReviewStatus.REJECTED;
        boolean blindDisagreed = !evalService.findBlindEvalDisagreedVideoIds(List.of(saved.getId())).isEmpty();
        String disagreementSource = ptReviewDisagreed ? "PT_REVIEW" : (blindDisagreed ? "BLIND_EVAL" : null);
        return new AdminVideoEvalItem(
                saved.getId(), saved.getMemberId(),
                member != null ? member.getFullName() : "Hội viên #" + saved.getMemberId(),
                saved.getExercise(), saved.getRepCount(), saved.getStatus(),
                saved.isInEvalSet(), ptReviewDisagreed || blindDisagreed, disagreementSource, saved.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<AuditLog> listAuditLogs() {
        return auditService.listRecent(50);
    }

    @Transactional(readOnly = true)
    public AdminDashboardResponse getDashboard() {
        long totalUsers = userRepository.count();
        long activeMembers = userRepository.countByRoleAndStatus(Role.MEMBER, UserStatus.ACTIVE);
        long activeTrainers = userRepository.countByRoleAndStatus(Role.TRAINER, UserStatus.ACTIVE);

        long totalVideos = videoAnalysisRepository.count();
        long evalCount = videoAnalysisRepository.countByInEvalSetTrue();
        List<VideoAnalysis> recentVideos = videoAnalysisRepository.findTop100ByOrderByCreatedAtDesc();

        Set<Long> memberIds = new LinkedHashSet<>();
        List<Long> recentVideoIds = recentVideos.stream().map(VideoAnalysis::getId).toList();
        for (VideoAnalysis v : recentVideos) {
            memberIds.add(v.getMemberId());
        }
        Map<Long, User> userById = memberIds.isEmpty()
                ? Map.of()
                : userRepository.findAllById(memberIds).stream()
                        .collect(Collectors.toMap(User::getId, Function.identity()));
        Set<Long> blindDisagreedIds = evalService.findBlindEvalDisagreedVideoIds(recentVideoIds);

        List<AdminVideoEvalItem> videoItems = recentVideos.stream()
                .map(v -> {
                    User m = userById.get(v.getMemberId());
                    boolean ptReviewDisagreed = v.getStatus() == ReviewStatus.REVISED || v.getStatus() == ReviewStatus.REJECTED;
                    boolean blindDisagreed = blindDisagreedIds.contains(v.getId());
                    String disagreementSource = ptReviewDisagreed ? "PT_REVIEW" : (blindDisagreed ? "BLIND_EVAL" : null);
                    return new AdminVideoEvalItem(
                            v.getId(), v.getMemberId(),
                            m != null ? m.getFullName() : "Hội viên #" + v.getMemberId(),
                            v.getExercise(), v.getRepCount(), v.getStatus(),
                            v.isInEvalSet(), ptReviewDisagreed || blindDisagreed, disagreementSource, v.getCreatedAt()
                    );
                })
                .toList();

        return new AdminDashboardResponse(
                totalUsers, activeMembers, activeTrainers,
                totalVideos, evalCount, workoutSessionRepository.count(),
                evalService.computeAiAccuracyMetrics(), videoItems
        );
    }
}
