package com.gymai.modules.admin;

import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.admin.AdminDtos.AdminDashboardResponse;
import com.gymai.modules.admin.AdminDtos.AdminUserSummary;
import com.gymai.modules.admin.AdminDtos.AdminVideoEvalItem;
import com.gymai.modules.admin.AdminDtos.AssignTrainerRequest;
import com.gymai.modules.admin.AdminDtos.AssignmentResponse;
import com.gymai.modules.eval.EvalService;
import com.gymai.modules.user.AuditLog;
import com.gymai.modules.user.AuditService;
import com.gymai.modules.user.MemberProfile;
import com.gymai.modules.user.MemberProfileRepository;
import com.gymai.modules.user.Role;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import com.gymai.modules.user.UserStatus;
import com.gymai.modules.video.VideoAnalysis;
import com.gymai.modules.video.VideoAnalysisRepository;
import com.gymai.modules.workout.WorkoutSessionRepository;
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

    public AdminService(
            UserRepository userRepository,
            MemberProfileRepository memberProfileRepository,
            AuditService auditService,
            VideoAnalysisRepository videoAnalysisRepository,
            WorkoutSessionRepository workoutSessionRepository,
            EvalService evalService
    ) {
        this.userRepository = userRepository;
        this.memberProfileRepository = memberProfileRepository;
        this.auditService = auditService;
        this.videoAnalysisRepository = videoAnalysisRepository;
        this.workoutSessionRepository = workoutSessionRepository;
        this.evalService = evalService;
    }

    @Transactional(readOnly = true)
    public List<AdminUserSummary> listUsers(Role role, UserStatus status) {
        List<User> users;
        if (role != null && status != null) users = userRepository.findByRoleAndStatus(role, status);
        else if (role != null) users = userRepository.findByRole(role);
        else if (status != null) users = userRepository.findByStatus(status);
        else users = userRepository.findAll(PageRequest.of(0, 200, Sort.by(Sort.Direction.DESC, "id"))).getContent();

        List<Long> memberIds = users.stream().filter(u -> u.getRole() == Role.MEMBER).map(User::getId).toList();
        Map<Long, Long> trainerByMemberId = memberProfileRepository.findAllById(memberIds).stream()
                .filter(p -> p.getTrainerId() != null)
                .collect(Collectors.toMap(MemberProfile::getUserId, MemberProfile::getTrainerId));

        return users.stream()
                .map(u -> new AdminUserSummary(
                        u.getId(), u.getEmail(), u.getFullName(), u.getRole(),
                        u.getStatus(), trainerByMemberId.get(u.getId()), u.getCreatedAt()
                ))
                .toList();
    }

    @Transactional
    public AdminUserSummary updateUserStatus(Long actorId, Long targetUserId, UserStatus newStatus) {
        User user = userRepository.findById(targetUserId)
                .orElseThrow(() -> new GymAiException(ErrorCode.NOT_FOUND, "User not found"));
        user.setStatus(newStatus);
        User saved = userRepository.save(user);

        auditService.log(actorId, "UPDATE_USER_STATUS_" + newStatus.name(), "users", saved.getId());
        Long trainerId = saved.getRole() == Role.MEMBER
                ? memberProfileRepository.findById(saved.getId()).map(MemberProfile::getTrainerId).orElse(null)
                : null;

        return new AdminUserSummary(
                saved.getId(), saved.getEmail(), saved.getFullName(), saved.getRole(),
                saved.getStatus(), trainerId, saved.getCreatedAt()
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
        return new AdminVideoEvalItem(
                saved.getId(), saved.getMemberId(),
                member != null ? member.getFullName() : "Hội viên #" + saved.getMemberId(),
                saved.getExercise(), saved.getRepCount(), saved.getStatus(),
                saved.isInEvalSet(), saved.getCreatedAt()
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
        for (VideoAnalysis v : recentVideos) {
            memberIds.add(v.getMemberId());
        }
        Map<Long, User> userById = memberIds.isEmpty()
                ? Map.of()
                : userRepository.findAllById(memberIds).stream()
                        .collect(Collectors.toMap(User::getId, Function.identity()));

        List<AdminVideoEvalItem> videoItems = recentVideos.stream()
                .map(v -> {
                    User m = userById.get(v.getMemberId());
                    return new AdminVideoEvalItem(
                            v.getId(), v.getMemberId(),
                            m != null ? m.getFullName() : "Hội viên #" + v.getMemberId(),
                            v.getExercise(), v.getRepCount(), v.getStatus(),
                            v.isInEvalSet(), v.getCreatedAt()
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
