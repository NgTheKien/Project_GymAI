package com.gymai.modules.video;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.ai.GymAiOrchestrator;
import com.gymai.modules.auth.AuthenticatedUser;
import com.gymai.modules.kb.KbDtos.KbRuleBundle;
import com.gymai.modules.kb.KbDtos.KbRuleProfile;
import com.gymai.modules.kb.KbService;
import com.gymai.modules.review.PoseReviewDtos;
import com.gymai.modules.review.PoseReviewService;
import com.gymai.modules.user.MemberProfile;
import com.gymai.modules.user.MemberProfileRepository;
import com.gymai.modules.user.Role;
import com.gymai.modules.video.VideoDtos.AnalyzeVideoRequest;
import com.gymai.modules.video.VideoDtos.RepResultDto;
import com.gymai.modules.video.VideoDtos.VideoAnalysisResponse;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VideoService {

    private static final Logger log = LoggerFactory.getLogger(VideoService.class);

    public static final String MSG_06_SENT_TO_PT =
            "MSG-06: Đã gửi kết quả phân tích cho PT duyệt thành công.";
    public static final String MSG_10_AUTO_APPROVED =
            "MSG-10: Đã có kết quả phân tích.";

    private final VideoRuleEngine videoRuleEngine;
    private final KbVideoRuleEngine kbVideoRuleEngine;
    private final KbService kbService;
    private final GymAiOrchestrator aiOrchestrator;
    private final VideoAnalysisRepository videoAnalysisRepository;
    private final RepResultRepository repResultRepository;
    private final MemberProfileRepository memberProfileRepository;
    private final ObjectMapper objectMapper;
    private PoseReviewService poseReviewService;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    public void setPoseReviewService(PoseReviewService poseReviewService) {
        this.poseReviewService = poseReviewService;
    }

    public record AnalyzeVideoOutcome(VideoAnalysisResponse response, String message) {
    }

    public VideoService(
            VideoRuleEngine videoRuleEngine,
            KbVideoRuleEngine kbVideoRuleEngine,
            KbService kbService,
            GymAiOrchestrator aiOrchestrator,
            VideoAnalysisRepository videoAnalysisRepository,
            RepResultRepository repResultRepository,
            MemberProfileRepository memberProfileRepository,
            ObjectMapper objectMapper
    ) {
        this.videoRuleEngine = videoRuleEngine;
        this.kbVideoRuleEngine = kbVideoRuleEngine;
        this.kbService = kbService;
        this.aiOrchestrator = aiOrchestrator;
        this.videoAnalysisRepository = videoAnalysisRepository;
        this.repResultRepository = repResultRepository;
        this.memberProfileRepository = memberProfileRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public AnalyzeVideoOutcome analyze(Long memberId, AnalyzeVideoRequest request) {
        boolean useKnowledgeBase = request.exerciseCode() != null && !request.exerciseCode().isBlank();

        List<RepResultDto> repDtos;
        String aiFeedback;
        ExerciseType replayProfile;
        String exerciseCode = null;
        String exerciseNameVi = null;
        KbRuleProfile kbProfile = null;

        if (useKnowledgeBase) {
            KbRuleBundle bundle = kbService.requireRuleBundle(request.exerciseCode());
            kbProfile = bundle.profile();
            repDtos = kbVideoRuleEngine.evaluate(request, kbProfile);
            aiFeedback = aiOrchestrator.explainVideoWithKnowledge(bundle.knowledge(), repDtos);
            replayProfile = kbProfile.replayProfile();
            exerciseCode = kbProfile.exerciseCode();
            exerciseNameVi = kbProfile.exerciseNameVi();
        } else {
            repDtos = videoRuleEngine.evaluate(request);
            aiFeedback = aiOrchestrator.explainVideo(request.exercise(), repDtos);
            replayProfile = request.exercise();
        }

        boolean hasTrainer = memberProfileRepository.findById(memberId)
                .map(MemberProfile::getTrainerId)
                .isPresent();

        ReviewStatus status = hasTrainer ? ReviewStatus.PENDING_REVIEW : ReviewStatus.AUTO_APPROVED;
        String message = hasTrainer ? MSG_06_SENT_TO_PT : MSG_10_AUTO_APPROVED;

        VideoAnalysis analysis = new VideoAnalysis();
        analysis.setMemberId(memberId);
        analysis.setExercise(replayProfile);
        analysis.setExerciseCode(exerciseCode);
        analysis.setExerciseNameVi(exerciseNameVi);
        analysis.setFps(request.fps());
        analysis.setFrameCount(request.frameCount());
        analysis.setKeypointsJson(toJson(request.frames()));
        analysis.setRepCount(repDtos.size());
        analysis.setAiFeedback(aiFeedback);
        analysis.setInEvalSet(false);
        analysis.setStatus(status);

        VideoAnalysis saved = videoAnalysisRepository.save(analysis);

        List<RepResult> repEntities = new ArrayList<>(repDtos.size());
        for (RepResultDto dto : repDtos) {
            RepResult entity = new RepResult();
            entity.setVideoAnalysisId(saved.getId());
            entity.setRepIndex(dto.repIndex());
            entity.setDepthOk(dto.depthOk());
            entity.setKneeValgus(dto.kneeValgus());
            entity.setBackRounding(dto.backRounding());
            entity.setAsymmetry(dto.asymmetry());
            entity.setDurationMs(dto.durationMs());
            entity.setSlow(dto.isSlow());
            entity.setAiFlagged(dto.aiFlagged());
            entity.setFaultsJson(RepFaultCodec.encode(dto));
            repEntities.add(entity);
        }
        repResultRepository.saveAll(repEntities);

        long flagged = repDtos.stream().filter(RepResultDto::aiFlagged).count();
        recordPoseSessionMetric(
                memberId,
                replayProfile,
                kbProfile,
                request.frames(),
                saved.getExerciseNameVi() != null ? saved.getExerciseNameVi() : saved.getExercise().name(),
                repDtos,
                (int) flagged
        );
        log.info("video_analysis id={} memberId={} exerciseCode={} replay={} reps={} flagged={} status={}",
                saved.getId(), memberId, exerciseCode, replayProfile, repDtos.size(), flagged, status);

        VideoAnalysisResponse response = new VideoAnalysisResponse(
                saved.getId(),
                saved.getMemberId(),
                saved.getExercise(),
                saved.getFps(),
                saved.getFrameCount(),
                saved.getRepCount(),
                saved.getStatus(),
                saved.getAiFeedback(),
                saved.getFinalFeedback(),
                saved.isInEvalSet(),
                repDtos,
                request.frames(),
                saved.getCreatedAt(),
                saved.getExerciseCode(),
                saved.getExerciseNameVi()
        );
        return new AnalyzeVideoOutcome(response, message);
    }

    @Transactional(readOnly = true)
    public List<VideoAnalysisResponse> listAnalyses(AuthenticatedUser currentUser) {
        List<VideoAnalysis> analyses;
        if (currentUser.role() == Role.MEMBER) {
            analyses = videoAnalysisRepository.findByMemberIdOrderByCreatedAtDesc(currentUser.id());
        } else if (currentUser.role() == Role.TRAINER) {
            List<Long> assignedMemberIds = memberProfileRepository.findByTrainerId(currentUser.id())
                    .stream()
                    .map(MemberProfile::getUserId)
                    .toList();
            if (assignedMemberIds.isEmpty()) {
                return List.of();
            }
            analyses = videoAnalysisRepository.findByMemberIdInOrderByCreatedAtDesc(assignedMemberIds);
        } else {
            throw new GymAiException(ErrorCode.FORBIDDEN, "Access denied");
        }

        if (analyses.isEmpty()) {
            return List.of();
        }

        List<Long> ids = analyses.stream().map(VideoAnalysis::getId).toList();
        List<RepResult> allReps = repResultRepository.findByVideoAnalysisIdInOrderByVideoAnalysisIdAscRepIndexAsc(ids);
        Map<Long, List<RepResultDto>> repsByVideoId = new LinkedHashMap<>();
        for (RepResult rep : allReps) {
            repsByVideoId.computeIfAbsent(rep.getVideoAnalysisId(), k -> new ArrayList<>())
                    .add(RepFaultCodec.toDto(rep));
        }

        return analyses.stream()
                .map(a -> new VideoAnalysisResponse(
                        a.getId(),
                        a.getMemberId(),
                        a.getExercise(),
                        a.getFps(),
                        a.getFrameCount(),
                        a.getRepCount(),
                        a.getStatus(),
                        a.getAiFeedback(),
                        a.getFinalFeedback(),
                        a.isInEvalSet(),
                        repsByVideoId.getOrDefault(a.getId(), List.of()),
                        List.of(),
                        a.getCreatedAt(),
                        a.getExerciseCode(),
                        a.getExerciseNameVi()
                ))
                .toList();
    }

    private void recordPoseSessionMetric(
            Long memberId,
            ExerciseType exercise,
            KbRuleProfile kbProfile,
            List<VideoDtos.FrameKeypointsDto> frames,
            String exerciseLabel,
            List<RepResultDto> repDtos,
            int faultyReps
    ) {
        if (poseReviewService == null || repDtos == null || repDtos.isEmpty()) return;
        try {
            int reps = repDtos.size();
            int score = Math.max(0, Math.min(100, (int) Math.round(((reps - faultyReps) * 100.0) / reps)));
            VideoRuleEngine.AngleRange range = kbProfile != null
                    ? kbVideoRuleEngine.computePrimaryAngleRange(kbProfile, frames)
                    : videoRuleEngine.computePrimaryAngleRange(exercise, frames);
            String faultCodes = repDtos.stream()
                    .filter(r -> r.faults() != null)
                    .flatMap(r -> r.faults().stream().map(f -> f.errorType()))
                    .distinct()
                    .limit(6)
                    .collect(java.util.stream.Collectors.joining(","));
            poseReviewService.createSession(new PoseReviewDtos.CreatePoseSessionRequest(
                    memberId,
                    exerciseLabel,
                    java.time.LocalDate.now(),
                    range.minAngleDeg(),
                    range.maxAngleDeg(),
                    reps,
                    faultyReps,
                    faultCodes.isEmpty() ? null : faultCodes,
                    score
            ));
        } catch (Exception ex) {
            log.warn("pose_session_metric_sync_failed memberId={} error={}", memberId, ex.getMessage());
        }
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException ex) {
            throw new GymAiException(ErrorCode.INTERNAL_SERVER_ERROR, "Failed to serialize video keypoints payload");
        }
    }
}
