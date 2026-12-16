package com.gymai.modules.video;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.ai.GymAiOrchestrator;
import com.gymai.modules.auth.AuthenticatedUser;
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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VideoService {

    public static final String MSG_06_SENT_TO_PT =
            "MSG-06: Đã gửi kết quả phân tích cho PT duyệt thành công.";
    public static final String MSG_10_AUTO_APPROVED =
            "MSG-10: Đã có kết quả phân tích.";

    private final VideoRuleEngine videoRuleEngine;
    private final GymAiOrchestrator aiOrchestrator;
    private final VideoAnalysisRepository videoAnalysisRepository;
    private final RepResultRepository repResultRepository;
    private final MemberProfileRepository memberProfileRepository;
    private final ObjectMapper objectMapper;

    public record AnalyzeVideoOutcome(VideoAnalysisResponse response, String message) {
    }

    public VideoService(
            VideoRuleEngine videoRuleEngine,
            GymAiOrchestrator aiOrchestrator,
            VideoAnalysisRepository videoAnalysisRepository,
            RepResultRepository repResultRepository,
            MemberProfileRepository memberProfileRepository,
            ObjectMapper objectMapper
    ) {
        this.videoRuleEngine = videoRuleEngine;
        this.aiOrchestrator = aiOrchestrator;
        this.videoAnalysisRepository = videoAnalysisRepository;
        this.repResultRepository = repResultRepository;
        this.memberProfileRepository = memberProfileRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public AnalyzeVideoOutcome analyze(Long memberId, AnalyzeVideoRequest request) {
        List<RepResultDto> repDtos = videoRuleEngine.evaluate(request);
        String aiFeedback = aiOrchestrator.explainVideo(request.exercise(), repDtos);

        boolean hasTrainer = memberProfileRepository.findById(memberId)
                .map(MemberProfile::getTrainerId)
                .isPresent();

        ReviewStatus status = hasTrainer ? ReviewStatus.PENDING_REVIEW : ReviewStatus.AUTO_APPROVED;
        String message = hasTrainer ? MSG_06_SENT_TO_PT : MSG_10_AUTO_APPROVED;

        VideoAnalysis analysis = new VideoAnalysis();
        analysis.setMemberId(memberId);
        analysis.setExercise(request.exercise());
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
            repEntities.add(entity);
        }
        repResultRepository.saveAll(repEntities);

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
                saved.getCreatedAt()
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
                    .add(toRepDto(rep));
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
                        a.getCreatedAt()
                ))
                .toList();
    }

    private RepResultDto toRepDto(RepResult rep) {
        String summaryVi = VideoRuleEngine.buildRepSummaryVi(
                rep.getRepIndex(),
                rep.isDepthOk(),
                rep.isKneeValgus(),
                rep.isBackRounding(),
                rep.isAsymmetry(),
                rep.getDurationMs(),
                rep.isSlow()
        );
        return new RepResultDto(
                rep.getRepIndex(),
                rep.isDepthOk(),
                rep.isKneeValgus(),
                rep.isBackRounding(),
                rep.isAsymmetry(),
                rep.getDurationMs(),
                rep.isSlow(),
                rep.isAiFlagged(),
                0,
                summaryVi
        );
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException ex) {
            throw new GymAiException(ErrorCode.INTERNAL_SERVER_ERROR, "Failed to serialize video keypoints payload");
        }
    }
}
