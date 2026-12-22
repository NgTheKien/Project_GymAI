package com.gymai.modules.pt;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.coaching.CoachingNoteDtos;
import com.gymai.modules.coaching.CoachingNoteService;
import com.gymai.modules.pt.PtDtos.AssignedMemberSummary;
import com.gymai.modules.pt.PtDtos.PtVideoReviewItem;
import com.gymai.modules.pt.PtDtos.SubmitPtReviewRequest;
import com.gymai.modules.user.AuditService;
import com.gymai.modules.user.MemberProfile;
import com.gymai.modules.user.MemberProfileRepository;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import com.gymai.modules.video.RepFaultCodec;
import com.gymai.modules.video.RepResult;
import com.gymai.modules.video.RepResultRepository;
import com.gymai.modules.video.ReviewStatus;
import com.gymai.modules.video.VideoAnalysis;
import com.gymai.modules.video.VideoAnalysisRepository;
import com.gymai.modules.video.VideoDtos.FrameKeypointsDto;
import com.gymai.modules.video.VideoDtos.RepResultDto;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PtService {

    private final MemberProfileRepository memberProfileRepository;
    private final UserRepository userRepository;
    private final VideoAnalysisRepository videoAnalysisRepository;
    private final RepResultRepository repResultRepository;
    private final AuditService auditService;
    private final CoachingNoteService coachingNoteService;
    private final ObjectMapper objectMapper;

    public PtService(
            MemberProfileRepository memberProfileRepository,
            UserRepository userRepository,
            VideoAnalysisRepository videoAnalysisRepository,
            RepResultRepository repResultRepository,
            AuditService auditService,
            CoachingNoteService coachingNoteService,
            ObjectMapper objectMapper
    ) {
        this.memberProfileRepository = memberProfileRepository;
        this.userRepository = userRepository;
        this.videoAnalysisRepository = videoAnalysisRepository;
        this.repResultRepository = repResultRepository;
        this.auditService = auditService;
        this.coachingNoteService = coachingNoteService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<AssignedMemberSummary> listAssignedMembers(Long trainerId) {
        List<MemberProfile> profiles = memberProfileRepository.findByTrainerId(trainerId);
        if (profiles.isEmpty()) return List.of();

        List<Long> memberIds = profiles.stream().map(MemberProfile::getUserId).toList();
        Map<Long, User> usersById = userRepository.findAllById(memberIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));

        List<VideoAnalysis> videos = videoAnalysisRepository.findByMemberIdInOrderByCreatedAtDesc(memberIds);
        Map<Long, List<VideoAnalysis>> videosByMember = videos.stream()
                .collect(Collectors.groupingBy(VideoAnalysis::getMemberId));

        List<AssignedMemberSummary> result = new ArrayList<>();
        for (MemberProfile p : profiles) {
            User u = usersById.get(p.getUserId());
            if (u == null) continue;
            List<VideoAnalysis> memberVideos = videosByMember.getOrDefault(u.getId(), List.of());
            int pendingCount = (int) memberVideos.stream()
                    .filter(v -> v.getStatus() == ReviewStatus.PENDING_REVIEW)
                    .count();

            result.add(new AssignedMemberSummary(
                    u.getId(), u.getFullName(), u.getEmail(),
                    p.getHeightCm(), p.getWeightKg(), p.getGender(), p.getBirthYear(),
                    memberVideos.size(), pendingCount
            ));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public List<PtVideoReviewItem> listReviewQueue(Long trainerId, ReviewStatus statusFilter) {
        List<MemberProfile> profiles = memberProfileRepository.findByTrainerId(trainerId);
        if (profiles.isEmpty()) return List.of();

        List<Long> memberIds = profiles.stream().map(MemberProfile::getUserId).toList();
        Map<Long, User> usersById = userRepository.findAllById(memberIds).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));

        List<VideoAnalysis> videos = videoAnalysisRepository.findByMemberIdInOrderByCreatedAtDesc(memberIds);
        if (statusFilter != null) {
            videos = videos.stream().filter(v -> v.getStatus() == statusFilter).toList();
        }
        if (videos.isEmpty()) return List.of();

        List<Long> videoIds = videos.stream().map(VideoAnalysis::getId).toList();
        Map<Long, List<RepResultDto>> repsByVideo = new LinkedHashMap<>();
        for (RepResult rep : repResultRepository.findByVideoAnalysisIdInOrderByVideoAnalysisIdAscRepIndexAsc(videoIds)) {
            repsByVideo.computeIfAbsent(rep.getVideoAnalysisId(), k -> new ArrayList<>())
                    .add(RepFaultCodec.toDto(rep));
        }

        return videos.stream()
                .map(v -> {
                    User member = usersById.get(v.getMemberId());
                    return new PtVideoReviewItem(
                            v.getId(), v.getMemberId(),
                            member != null ? member.getFullName() : "Hội viên #" + v.getMemberId(),
                            member != null ? member.getEmail() : "",
                            v.getExercise(), v.getFps(), v.getFrameCount(), v.getRepCount(),
                            v.getStatus(), v.getAiFeedback(), v.getFinalFeedback(),
                            repsByVideo.getOrDefault(v.getId(), List.of()),
                            parseFrames(v.getKeypointsJson()),
                            v.getReviewedAt(), v.getCreatedAt(),
                            v.getExerciseCode(), v.getExerciseNameVi()
                    );
                })
                .toList();
    }

    @Transactional
    public PtVideoReviewItem reviewVideo(Long trainerId, Long videoId, SubmitPtReviewRequest request) {
        if (request.status() != ReviewStatus.APPROVED
                && request.status() != ReviewStatus.REVISED
                && request.status() != ReviewStatus.REJECTED) {
            throw new GymAiException(
                    ErrorCode.BAD_REQUEST,
                    "Trạng thái duyệt chỉ chấp nhận APPROVED, REVISED hoặc REJECTED."
            );
        }
        if ((request.status() == ReviewStatus.REVISED || request.status() == ReviewStatus.REJECTED)
                && (request.finalFeedback() == null || request.finalFeedback().isBlank())) {
            throw new GymAiException(
                    ErrorCode.BAD_REQUEST,
                    "Vui lòng nhập ghi chú chuyên môn khi Chỉnh sửa hoặc Từ chối bài tập."
            );
        }

        VideoAnalysis video = videoAnalysisRepository.findById(videoId)
                .orElseThrow(() -> new GymAiException(ErrorCode.NOT_FOUND, "Không tìm thấy phiên phân tích video."));

        boolean assigned = memberProfileRepository.findByTrainerId(trainerId).stream()
                .anyMatch(p -> p.getUserId() != null && p.getUserId().equals(video.getMemberId()));
        if (!assigned) {
            throw new GymAiException(ErrorCode.FORBIDDEN, "Bạn không phụ trách hội viên của bài tập này.");
        }

        video.setStatus(request.status());
        String note = request.finalFeedback() != null && !request.finalFeedback().isBlank()
                ? request.finalFeedback().trim()
                : video.getAiFeedback();
        video.setFinalFeedback(note);
        video.setReviewedBy(trainerId);
        video.setReviewedAt(Instant.now());

        VideoAnalysis saved = videoAnalysisRepository.save(video);

        auditService.log(
                trainerId,
                "PT_REVIEW_" + request.status().name(),
                "video_analyses",
                saved.getId()
        );

        if (request.status() == ReviewStatus.REVISED || request.status() == ReviewStatus.REJECTED) {
            String rawExercise = saved.getExerciseNameVi() != null && !saved.getExerciseNameVi().isBlank()
                    ? saved.getExerciseNameVi().trim()
                    : saved.getExercise().name();
            String exerciseName = rawExercise.substring(0, Math.min(120, rawExercise.length()));
            String rawContent = "[" + request.status().name() + " #" + saved.getId() + "] " + note;
            String noteContent = rawContent.substring(0, Math.min(1000, rawContent.length()));
            coachingNoteService.createNote(
                    trainerId,
                    false,
                    new CoachingNoteDtos.CreateCoachingNoteRequest(
                            saved.getMemberId(),
                            exerciseName,
                            "TECHNIQUE",
                            "HIGH",
                            noteContent
                    )
            );
        }

        User member = userRepository.findById(saved.getMemberId()).orElse(null);
        List<RepResultDto> reps = repResultRepository.findByVideoAnalysisIdOrderByRepIndexAsc(saved.getId())
                .stream()
                .map(RepFaultCodec::toDto)
                .toList();

        return new PtVideoReviewItem(
                saved.getId(), saved.getMemberId(),
                member != null ? member.getFullName() : "Hội viên #" + saved.getMemberId(),
                member != null ? member.getEmail() : "",
                saved.getExercise(), saved.getFps(), saved.getFrameCount(), saved.getRepCount(),
                saved.getStatus(), saved.getAiFeedback(), saved.getFinalFeedback(),
                reps, parseFrames(saved.getKeypointsJson()),
                saved.getReviewedAt(), saved.getCreatedAt(),
                saved.getExerciseCode(), saved.getExerciseNameVi()
        );
    }

    private List<FrameKeypointsDto> parseFrames(String keypointsJson) {
        if (keypointsJson == null || keypointsJson.isBlank()) return List.of();
        try {
            return objectMapper.readValue(keypointsJson, new TypeReference<List<FrameKeypointsDto>>() {});
        } catch (Exception ex) {
            return List.of();
        }
    }
}
