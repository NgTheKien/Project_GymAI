package com.gymai.modules.posture;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.ai.GymAiOrchestrator;
import com.gymai.modules.posture.PostureDtos.AnalyzePostureRequest;
import com.gymai.modules.posture.PostureDtos.PostureAnalysisResponse;
import com.gymai.modules.posture.PostureDtos.PostureFinding;
import com.gymai.modules.posture.PostureDtos.PostureRatios;
import com.gymai.modules.posture.PostureRuleEngine.PostureEvaluation;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PostureService {

    private final PostureRuleEngine ruleEngine;
    private final GymAiOrchestrator aiOrchestrator;
    private final PostureAnalysisRepository postureAnalysisRepository;
    private final ObjectMapper objectMapper;

    public PostureService(
            PostureRuleEngine ruleEngine,
            GymAiOrchestrator aiOrchestrator,
            PostureAnalysisRepository postureAnalysisRepository,
            ObjectMapper objectMapper
    ) {
        this.ruleEngine = ruleEngine;
        this.aiOrchestrator = aiOrchestrator;
        this.postureAnalysisRepository = postureAnalysisRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public PostureAnalysisResponse analyze(Long memberId, AnalyzePostureRequest request) {
        PostureEvaluation evaluation = ruleEngine.evaluate(request.viewType(), request.keypoints());
        PostureRatios ratios = evaluation.ratios();

        Map<String, Double> ratiosMap = new LinkedHashMap<>();
        ratiosMap.put("shoulderToHipRatio", ratios.shoulderToHipRatio());
        ratiosMap.put("armToTorsoRatio", ratios.armToTorsoRatio());
        ratiosMap.put("thighToShinRatio", ratios.thighToShinRatio());
        ratiosMap.put("shoulderTiltDeg", ratios.shoulderTiltDeg());
        ratiosMap.put("headForwardOffset", ratios.headForwardOffset());
        ratiosMap.put("shoulderProtraction", ratios.shoulderProtraction());

        String aiFeedback = aiOrchestrator.explainPosture(
                request.viewType().name(),
                ratiosMap,
                evaluation.findings()
        );

        PostureAnalysis entity = new PostureAnalysis();
        entity.setMemberId(memberId);
        entity.setViewType(request.viewType());
        entity.setKeypointsJson(toJson(request.keypoints()));
        entity.setRatiosJson(toJson(ratios));
        entity.setFindingsJson(toJson(evaluation.findings()));
        entity.setAiFeedback(aiFeedback);

        PostureAnalysis saved = postureAnalysisRepository.save(entity);

        return new PostureAnalysisResponse(
                saved.getId(),
                saved.getViewType(),
                ratios,
                evaluation.findings(),
                saved.getAiFeedback(),
                saved.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public List<PostureAnalysisResponse> listHistory(Long memberId) {
        return postureAnalysisRepository.findTop20ByMemberIdOrderByCreatedAtDesc(memberId)
                .stream()
                .map(item -> new PostureAnalysisResponse(
                        item.getId(),
                        item.getViewType(),
                        fromJson(item.getRatiosJson(), new TypeReference<PostureRatios>() {}),
                        fromJson(item.getFindingsJson(), new TypeReference<List<PostureFinding>>() {}),
                        item.getAiFeedback(),
                        item.getCreatedAt()
                ))
                .toList();
    }

    private <T> T fromJson(String json, TypeReference<T> typeRef) {
        try {
            String normalized = json;
            if (normalized != null && normalized.startsWith("\"")) {
                normalized = objectMapper.readValue(normalized, String.class);
            }
            return objectMapper.readValue(normalized, typeRef);
        } catch (JsonProcessingException ex) {
            throw new GymAiException(ErrorCode.INTERNAL_SERVER_ERROR, "Failed to parse posture payload");
        }
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException ex) {
            throw new GymAiException(ErrorCode.INTERNAL_SERVER_ERROR, "Failed to serialize posture payload");
        }
    }
}
