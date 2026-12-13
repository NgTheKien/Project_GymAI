package com.gymai.modules.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gymai.modules.posture.PostureDtos.PostureFinding;
import com.gymai.modules.video.ExerciseType;
import com.gymai.modules.video.VideoDtos.RepResultDto;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class GymAiOrchestrator {

    private static final Logger log = LoggerFactory.getLogger(GymAiOrchestrator.class);

    private static final String POSTURE_SYSTEM_PROMPT =
            "Bạn là trợ lý diễn đạt kết quả đo tư thế của GymAI. "
                    + "CHỈ diễn đạt lại các tỷ lệ và lỗi đã được Rule Engine tính toán; "
                    + "KHÔNG tự bịa thêm bệnh lý hay bài tập mới.";

    private static final String VIDEO_SYSTEM_PROMPT =
            "Bạn là trợ lý diễn đạt kết quả phân tích video kỹ thuật tập gym của GymAI. "
                    + "CHỈ diễn đạt lại các chỉ số từng rep đã được Rule Engine tính toán; "
                    + "KHÔNG tự bịa thêm chẩn đoán y khoa hay lỗi ngoài dữ liệu.";

    private static final String GEMINI_URL_TEMPLATE =
            "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={apiKey}";

    private final RestClient restClient;
    private final PiiMaskingService piiMaskingService;
    private final PromptInjectionGuard promptInjectionGuard;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String model;

    public GymAiOrchestrator(
            RestClient.Builder restClientBuilder,
            PiiMaskingService piiMaskingService,
            PromptInjectionGuard promptInjectionGuard,
            ObjectMapper objectMapper,
            @Value("${gymai.gemini.api-key:}") String apiKey,
            @Value("${gymai.gemini.model:gemini-2.5-flash}") String model
    ) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(5));
        requestFactory.setReadTimeout(Duration.ofSeconds(5));
        this.restClient = restClientBuilder.requestFactory(requestFactory).build();
        this.piiMaskingService = piiMaskingService;
        this.promptInjectionGuard = promptInjectionGuard;
        this.objectMapper = objectMapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = (model == null || model.isBlank()) ? "gemini-2.5-flash" : model.trim();
    }

    public String explainPosture(
            String viewType,
            Map<String, Double> ratios,
            List<PostureFinding> findings
    ) {
        String traceId = UUID.randomUUID().toString();
        long startNanos = System.nanoTime();
        String useCase = "posture_explain";

        String rawUserPrompt = buildPostureUserPrompt(viewType, ratios, findings);
        String safePrompt = piiMaskingService.mask(promptInjectionGuard.sanitize(rawUserPrompt));

        if (apiKey.isBlank()) {
            long latencyMs = elapsedMs(startNanos);
            log.info("ai_trace traceId={} useCase={} latencyMs={} provider=fallback", traceId, useCase, latencyMs);
            return buildFallbackPostureExplanation(viewType, ratios, findings);
        }

        try {
            Map<String, Object> requestBody = Map.of(
                    "system_instruction", Map.of(
                            "parts", List.of(Map.of("text", POSTURE_SYSTEM_PROMPT))
                    ),
                    "contents", List.of(Map.of(
                            "role", "user",
                            "parts", List.of(Map.of("text", safePrompt))
                    )),
                    "generationConfig", Map.of(
                            "temperature", 0.2,
                            "maxOutputTokens", 400
                    )
            );

            String rawResponse = restClient.post()
                    .uri(GEMINI_URL_TEMPLATE, model, apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestBody)
                    .retrieve()
                    .body(String.class);

            String text = extractGeminiText(rawResponse);
            if (text != null && !text.isBlank()) {
                long latencyMs = elapsedMs(startNanos);
                log.info("ai_trace traceId={} useCase={} latencyMs={} provider=gemini", traceId, useCase, latencyMs);
                return text.trim();
            }
        } catch (Exception ex) {
            log.warn("Gemini call failed for traceId={}, falling back to rule-based explanation: {}",
                    traceId, ex.getMessage());
        }

        long latencyMs = elapsedMs(startNanos);
        log.info("ai_trace traceId={} useCase={} latencyMs={} provider=fallback", traceId, useCase, latencyMs);
        return buildFallbackPostureExplanation(viewType, ratios, findings);
    }

    public String explainVideo(ExerciseType exercise, List<RepResultDto> reps) {
        String traceId = UUID.randomUUID().toString();
        long startNanos = System.nanoTime();
        String useCase = "video_explain";

        String rawUserPrompt = buildVideoUserPrompt(exercise, reps);
        String safePrompt = piiMaskingService.mask(promptInjectionGuard.sanitize(rawUserPrompt));

        if (apiKey.isBlank()) {
            long latencyMs = elapsedMs(startNanos);
            log.info("ai_trace traceId={} useCase={} latencyMs={} provider=fallback", traceId, useCase, latencyMs);
            return buildFallbackVideoExplanation(exercise, reps);
        }

        try {
            Map<String, Object> requestBody = Map.of(
                    "system_instruction", Map.of(
                            "parts", List.of(Map.of("text", VIDEO_SYSTEM_PROMPT))
                    ),
                    "contents", List.of(Map.of(
                            "role", "user",
                            "parts", List.of(Map.of("text", safePrompt))
                    )),
                    "generationConfig", Map.of(
                            "temperature", 0.2,
                            "maxOutputTokens", 450
                    )
            );

            String rawResponse = restClient.post()
                    .uri(GEMINI_URL_TEMPLATE, model, apiKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestBody)
                    .retrieve()
                    .body(String.class);

            String text = extractGeminiText(rawResponse);
            if (text != null && !text.isBlank()) {
                long latencyMs = elapsedMs(startNanos);
                log.info("ai_trace traceId={} useCase={} latencyMs={} provider=gemini", traceId, useCase, latencyMs);
                return text.trim();
            }
        } catch (Exception ex) {
            log.warn("Gemini call failed for traceId={}, falling back to rule-based video explanation: {}",
                    traceId, ex.getMessage());
        }

        long latencyMs = elapsedMs(startNanos);
        log.info("ai_trace traceId={} useCase={} latencyMs={} provider=fallback", traceId, useCase, latencyMs);
        return buildFallbackVideoExplanation(exercise, reps);
    }

    private String buildVideoUserPrompt(ExerciseType exercise, List<RepResultDto> reps) {
        StringBuilder sb = new StringBuilder();
        sb.append("Bài tập: ").append(exercise != null ? exercise.name() : "UNKNOWN").append('\n');
        sb.append("Tổng số rep Rule Engine đếm được: ").append(reps == null ? 0 : reps.size()).append('\n');
        if (reps != null) {
            for (RepResultDto rep : reps) {
                sb.append("- Rep ").append(rep.repIndex())
                        .append(": depthOk=").append(rep.depthOk())
                        .append(", kneeValgus=").append(rep.kneeValgus())
                        .append(", backRounding=").append(rep.backRounding())
                        .append(", asymmetry=").append(rep.asymmetry())
                        .append(", durationMs=").append(rep.durationMs())
                        .append(", isSlow=").append(rep.isSlow())
                        .append(" (").append(rep.summaryVi()).append(")\n");
            }
        }
        sb.append("Hãy tóm tắt ngắn gọn, dễ hiểu bằng tiếng Việt chỉ dựa trên các chỉ số trên.");
        return sb.toString();
    }

    private String buildFallbackVideoExplanation(ExerciseType exercise, List<RepResultDto> reps) {
        String exerciseName = exercise != null ? exercise.name() : "VIDEO";
        if (reps == null || reps.isEmpty()) {
            return "Chưa ghi nhận rep hợp lệ cho bài " + exerciseName + ".";
        }
        long flaggedCount = reps.stream().filter(RepResultDto::aiFlagged).count();
        StringBuilder sb = new StringBuilder();
        sb.append(String.format(Locale.US,
                "Phân tích Rule Engine cho bài %s (%d rep): ", exerciseName, reps.size()));
        if (flaggedCount == 0) {
            sb.append("Tất cả các rep đều đạt chuẩn kỹ thuật về độ sâu, trục khớp và nhịp độ.");
        } else {
            sb.append(String.format(Locale.US, "Có %d/%d rep cần điều chỉnh kỹ thuật. ", flaggedCount, reps.size()));
            for (int i = 0; i < reps.size(); i++) {
                if (i > 0) {
                    sb.append(' ');
                }
                sb.append(reps.get(i).summaryVi());
            }
        }
        return sb.toString();
    }

    private String buildPostureUserPrompt(
            String viewType,
            Map<String, Double> ratios,
            List<PostureFinding> findings
    ) {
        StringBuilder sb = new StringBuilder();
        sb.append("Góc chụp: ").append(viewType).append('\n');
        sb.append("Các tỷ lệ Rule Engine đã tính:\n");
        if (ratios != null) {
            ratios.forEach((k, v) -> sb.append("- ").append(k).append(": ").append(v).append('\n'));
        }
        sb.append("Các sai lệch Rule Engine phát hiện:\n");
        if (findings == null || findings.isEmpty()) {
            sb.append("- Không có sai lệch vượt ngưỡng.\n");
        } else {
            for (PostureFinding f : findings) {
                sb.append("- ")
                        .append(f.code())
                        .append(" (").append(f.labelVi()).append(", mức độ: ").append(f.severity()).append("): ")
                        .append(f.ruleExplanation())
                        .append('\n');
            }
        }
        sb.append("Hãy diễn đạt ngắn gọn, dễ hiểu bằng tiếng Việt chỉ dựa trên dữ liệu trên.");
        return sb.toString();
    }

    private String extractGeminiText(String rawResponse) throws Exception {
        if (rawResponse == null || rawResponse.isBlank()) {
            return null;
        }
        JsonNode root = objectMapper.readTree(rawResponse);
        JsonNode parts = root.path("candidates").path(0).path("content").path("parts");
        if (parts.isArray() && !parts.isEmpty()) {
            return parts.get(0).path("text").asText(null);
        }
        return null;
    }

    private String buildFallbackPostureExplanation(
            String viewType,
            Map<String, Double> ratios,
            List<PostureFinding> findings
    ) {
        String viewLabel = "FRONT".equalsIgnoreCase(viewType)
                ? "chính diện (FRONT)"
                : "nghiêng (SIDE)";

        StringBuilder sb = new StringBuilder();
        sb.append("Kết quả phân tích tư thế góc ").append(viewLabel).append(" từ Rule Engine: ");

        if (ratios != null && !ratios.isEmpty()) {
            sb.append(String.format(Locale.US,
                    "tỷ lệ vai/hông %.2f, tay/thân %.2f, đùi/ống chân %.2f, độ nghiêng vai %.2f°, độ nhô đầu %.2f, độ cuộn vai %.2f. ",
                    ratios.getOrDefault("shoulderToHipRatio", 0.0),
                    ratios.getOrDefault("armToTorsoRatio", 0.0),
                    ratios.getOrDefault("thighToShinRatio", 0.0),
                    ratios.getOrDefault("shoulderTiltDeg", 0.0),
                    ratios.getOrDefault("headForwardOffset", 0.0),
                    ratios.getOrDefault("shoulderProtraction", 0.0)
            ));
        }

        if (findings == null || findings.isEmpty()) {
            sb.append("Không phát hiện sai lệch tư thế vượt ngưỡng từ Rule Engine.");
        } else {
            sb.append("Phát hiện ").append(findings.size()).append(" điểm cần lưu ý: ");
            for (int i = 0; i < findings.size(); i++) {
                PostureFinding f = findings.get(i);
                if (i > 0) {
                    sb.append("; ");
                }
                sb.append(f.labelVi())
                        .append(" [").append(f.severity()).append("]: ")
                        .append(f.ruleExplanation());
            }
        }
        return sb.toString();
    }

    private long elapsedMs(long startNanos) {
        return (System.nanoTime() - startNanos) / 1_000_000L;
    }
}
