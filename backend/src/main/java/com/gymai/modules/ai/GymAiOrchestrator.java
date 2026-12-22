package com.gymai.modules.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gymai.modules.kb.KbDtos.FaultKnowledge;
import com.gymai.modules.kb.KbDtos.VideoKnowledgeContext;
import com.gymai.modules.posture.PostureDtos.PostureFinding;
import com.gymai.modules.video.ExerciseType;
import com.gymai.modules.video.VideoDtos.RepFaultDto;
import com.gymai.modules.video.VideoDtos.RepResultDto;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

@Service
public class GymAiOrchestrator {

    private static final Logger log = LoggerFactory.getLogger(GymAiOrchestrator.class);
    public static final int MAX_WORKOUT_PARSE_ATTEMPTS = 2;

    private static final String POSTURE_SYSTEM_PROMPT =
            "Bạn là trợ lý diễn đạt kết quả đo tư thế của GymAI. "
                    + "CHỈ diễn đạt lại các tỷ lệ và lỗi đã được Rule Engine tính toán; "
                    + "KHÔNG tự bịa thêm bệnh lý hay bài tập mới.";

    private static final String VIDEO_SYSTEM_PROMPT =
            "Bạn là trợ lý diễn đạt kết quả phân tích video kỹ thuật tập gym của GymAI. "
                    + "CHỈ diễn đạt lại các chỉ số từng rep đã được Rule Engine tính toán; "
                    + "KHÔNG tự bịa thêm chẩn đoán y khoa hay lỗi ngoài dữ liệu.";

    private static final String VIDEO_KB_SYSTEM_PROMPT =
            "Bạn là trợ lý giải thích kỹ thuật tập gym của GymAI. Bạn CHỈ được dùng hai nguồn: "
                    + "(1) SỐ ĐO từng lần lặp do Rule Engine tính, (2) mục KIẾN THỨC được cung cấp trong tin nhắn. "
                    + "Không thêm lỗi không có trong số đo, không thêm bài tập mới, không chẩn đoán y khoa. "
                    + "Nếu kiến thức không đề cập một điều, hãy nói là chưa có dữ liệu. "
                    + "Trả lời tiếng Việt, tối đa 6 câu: tổng quan, lỗi chính và lý do, cách sửa cụ thể.";

    private static final String WORKOUT_PARSE_SYSTEM_PROMPT =
            "Bạn là bộ phân tích nhật ký tập gym tiếng Việt của GymAI. "
                    + "Chỉ trích xuất các bài tập thuộc 3 loại: SQUAT, BENCH_PRESS, DEADLIFT. "
                    + "Trả về DUY NHẤT một JSON hợp lệ (không markdown) theo cấu trúc: "
                    + "{\"items\":[{\"exercise\":\"SQUAT\",\"weightKg\":80.0,\"sets\":3,\"reps\":5,\"rpe\":8}]}. "
                    + "rpe là số nguyên từ 1 đến 10 (mặc định 7 nếu câu không ghi rõ). "
                    + "Nếu câu không có thông tin bài tập hợp lệ, trả về {\"items\":[]}.";

    /** Khóa API gửi qua header x-goog-api-key, không đặt trong URL (URL có thể xuất hiện trong log lỗi). */
    private static final String GEMINI_URL_TEMPLATE =
            "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent";
    private static final String API_KEY_HEADER = "x-goog-api-key";

    private static final Pattern WEIGHT_PATTERN =
            Pattern.compile("(\\d+(?:[.,]\\d+)?)\\s*(?:kg|ky|ki|can)\\b");
    private static final Pattern COMPACT_SET_REP_PATTERN =
            Pattern.compile("(\\d+)\\s*[x×]\\s*(\\d+)");
    private static final Pattern SETS_PATTERN =
            Pattern.compile("(\\d+)\\s*(?:hiep|set)\\b");
    private static final Pattern REPS_PATTERN =
            Pattern.compile("(\\d+)\\s*(?:cai|lan|rep)\\b");
    private static final Pattern RPE_PATTERN =
            Pattern.compile("\\brpe\\s*[:=]?\\s*(\\d{1,2}(?:[.,]\\d)?)\\b");

    public record ParsedWorkoutItem(
            ExerciseType exercise,
            BigDecimal weightKg,
            int sets,
            int reps,
            int rpe
    ) {
    }

    public record WorkoutParseResult(
            boolean success,
            int attempts,
            String maskedText,
            String parsedJson,
            List<ParsedWorkoutItem> items
    ) {
    }

    private final RestClient restClient;
    private final PiiMaskingService piiMaskingService;
    private final PromptInjectionGuard promptInjectionGuard;
    private final ObjectMapper objectMapper;
    private final String apiKey;
    private final String model;
    private final List<String> models;
    private AiCallLogRepository aiCallLogRepository;

    @org.springframework.beans.factory.annotation.Autowired(required = false)
    public void setAiCallLogRepository(AiCallLogRepository aiCallLogRepository) {
        this.aiCallLogRepository = aiCallLogRepository;
    }

    public GymAiOrchestrator(
            RestClient.Builder restClientBuilder,
            PiiMaskingService piiMaskingService,
            PromptInjectionGuard promptInjectionGuard,
            ObjectMapper objectMapper,
            @Value("${gymai.gemini.api-key:}") String apiKey,
            @Value("${gymai.gemini.model:gemini-2.5-flash}") String model,
            @Value("${gymai.gemini.fallback-models:}") String fallbackModels
    ) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofSeconds(5));
        requestFactory.setReadTimeout(Duration.ofSeconds(8));
        this.restClient = restClientBuilder.requestFactory(requestFactory).build();
        this.piiMaskingService = piiMaskingService;
        this.promptInjectionGuard = promptInjectionGuard;
        this.objectMapper = objectMapper;
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.model = (model == null || model.isBlank()) ? "gemini-2.5-flash" : model.trim();

        Set<String> ordered = new LinkedHashSet<>();
        ordered.add(this.model);
        if (fallbackModels != null && !fallbackModels.isBlank()) {
            Arrays.stream(fallbackModels.split(","))
                    .map(String::trim)
                    .filter(m -> !m.isEmpty())
                    .forEach(ordered::add);
        }
        this.models = List.copyOf(ordered);
    }

    /** Danh sách model theo thứ tự thử (model chính rồi tới model dự phòng). */
    public List<String> modelChain() {
        return models;
    }

    public String answerGroundedCoach(String rawQuestion, String groundedFactBlock, String deterministicFallback, Collection<String> piiTokens) {
        String sanitizedQ = promptInjectionGuard.sanitize(rawQuestion, 600);
        String maskedQ = piiMaskingService.mask(sanitizedQ, piiTokens);
        if (maskedQ.isBlank()) {
            return deterministicFallback;
        }
        if (apiKey.isBlank()) {
            recordTelemetry("assistant_chat", "deterministic-fallback", 0L, "FALLBACK", true);
            return deterministicFallback;
        }
        try {
            String prompt = "DỮ LIỆU THẬT CỦA HỘI VIÊN:\n" + groundedFactBlock
                    + "\nCÂU HỎI CỦA HỘI VIÊN: " + maskedQ
                    + "\nTrả lời ngắn gọn bằng tiếng Việt (tối đa 5 câu), chỉ dùng các số liệu trong phần DỮ LIỆU THẬT.";
            Map<String, Object> requestBody = Map.of(
                    "system_instruction", Map.of(
                            "parts", List.of(Map.of("text", "Bạn là trợ lý tập luyện GymAI. Chỉ trả lời dựa trên dữ liệu hệ thống cung cấp, không bịa thêm số liệu."))
                    ),
                    "contents", List.of(Map.of(
                            "role", "user",
                            "parts", List.of(Map.of("text", prompt))
                    )),
                    "generationConfig", Map.of(
                            "temperature", 0.2,
                            "maxOutputTokens", 350
                    )
            );
            String text = generateText(requestBody, "assistant_chat-" + UUID.randomUUID());
            if (text != null && !text.isBlank()) {
                return text.trim();
            }
        } catch (Exception ex) {
            log.warn("Grounded assistant fallback to deterministic reply: {}", ex.getMessage());
        }
        return deterministicFallback;
    }

    public WorkoutParseResult parseWorkout(String rawText, Collection<String> explicitPiiNames) {
        String useCase = "workout_parse";
        String traceId = useCase + "-" + UUID.randomUUID();
        long startNanos = System.nanoTime();

        String sanitized = promptInjectionGuard.sanitize(rawText);
        String maskedText = piiMaskingService.mask(sanitized, explicitPiiNames);

        if (maskedText.isBlank()) {
            recordTelemetry(useCase, apiKey.isBlank() ? "deterministic-fallback" : model, elapsedMs(startNanos), "PARSE_FAILED", apiKey.isBlank());
            return new WorkoutParseResult(false, MAX_WORKOUT_PARSE_ATTEMPTS, maskedText, null, List.of());
        }

        for (int attempt = 1; attempt <= MAX_WORKOUT_PARSE_ATTEMPTS; attempt++) {
            try {
                List<ParsedWorkoutItem> parsedItems = apiKey.isBlank()
                        ? parseWorkoutDeterministic(maskedText)
                        : parseWorkoutViaGemini(maskedText, attempt, traceId);

                if (parsedItems != null && !parsedItems.isEmpty()) {
                    String json = objectMapper.writeValueAsString(Map.of("items", parsedItems));
                    long latencyMs = elapsedMs(startNanos);
                    if (apiKey.isBlank()) {
                        recordTelemetry(useCase, "deterministic-fallback", latencyMs, "FALLBACK", true);
                    }
                    log.info("ai_trace traceId={} useCase={} attempt={} latencyMs={} provider={}",
                            traceId, useCase, attempt, latencyMs, apiKey.isBlank() ? "fallback" : "gemini");
                    return new WorkoutParseResult(true, attempt, maskedText, json, List.copyOf(parsedItems));
                }
            } catch (RestClientResponseException ex) {
                int statusCode = ex.getStatusCode().value();
                log.warn("Workout parse HTTP {} on attempt {}/{} for traceId={}: {}",
                        statusCode, attempt, MAX_WORKOUT_PARSE_ATTEMPTS, traceId, ex.getMessage());
                if (statusCode == 429 || statusCode == 503) {
                    // Fast-fail on Gemini overload so user can enter sets manually right away
                    recordTelemetry(useCase, model, elapsedMs(startNanos), "PARSE_FAILED", false);
                    return new WorkoutParseResult(false, attempt, maskedText, null, List.of());
                }
            } catch (Exception ex) {
                log.warn("Workout parse attempt {}/{} failed for traceId={}: {}",
                        attempt, MAX_WORKOUT_PARSE_ATTEMPTS, traceId, ex.getMessage());
            }
        }

        long latencyMs = elapsedMs(startNanos);
        recordTelemetry(useCase, apiKey.isBlank() ? "deterministic-fallback" : model, latencyMs, "PARSE_FAILED", apiKey.isBlank());
        log.info("ai_trace traceId={} useCase={} attempts={} latencyMs={} status=PARSE_FAILED",
                traceId, useCase, MAX_WORKOUT_PARSE_ATTEMPTS, latencyMs);
        return new WorkoutParseResult(false, MAX_WORKOUT_PARSE_ATTEMPTS, maskedText, null, List.of());
    }

    private List<ParsedWorkoutItem> parseWorkoutViaGemini(String safeText, int attempt, String traceId) throws Exception {
        String prompt = attempt == 1
                ? "Phân tích câu nhật ký tập luyện sau thành JSON chuẩn: " + safeText
                : "Lần thử trước JSON chưa hợp lệ. Hãy trả về DUY NHẤT JSON thuần túy (không markdown) "
                        + "theo mẫu {\"items\":[{\"exercise\":\"SQUAT\",\"weightKg\":80,\"sets\":3,\"reps\":5,\"rpe\":8}]} "
                        + "cho câu sau: " + safeText;

        Map<String, Object> requestBody = Map.of(
                "system_instruction", Map.of(
                        "parts", List.of(Map.of("text", WORKOUT_PARSE_SYSTEM_PROMPT))
                ),
                "contents", List.of(Map.of(
                        "role", "user",
                        "parts", List.of(Map.of("text", prompt))
                )),
                "generationConfig", Map.of(
                        "temperature", 0.1,
                        "maxOutputTokens", 450,
                        "responseMimeType", "application/json"
                )
        );

        String text = generateText(requestBody, traceId);
        if (text == null || text.isBlank()) {
            return List.of();
        }
        String cleaned = stripCodeFences(text);
        JsonNode root = objectMapper.readTree(cleaned);
        JsonNode itemsNode = root.isArray() ? root : root.path("items");
        if (!itemsNode.isArray() || itemsNode.isEmpty()) {
            return List.of();
        }

        List<ParsedWorkoutItem> results = new ArrayList<>();
        for (JsonNode node : itemsNode) {
            ExerciseType exercise = parseExerciseToken(node.path("exercise").asText(""));
            double weightVal = node.path("weightKg").asDouble(-1);
            int sets = node.path("sets").asInt(1);
            int reps = node.path("reps").asInt(-1);
            int rpe = node.path("rpe").asInt(7);

            if (exercise == null || weightVal <= 0 || weightVal > 500 || reps < 1 || reps > 100) {
                continue;
            }
            int safeSets = Math.max(1, Math.min(30, sets));
            int safeRpe = Math.max(1, Math.min(10, rpe));
            BigDecimal weight = BigDecimal.valueOf(weightVal).setScale(2, RoundingMode.HALF_UP);
            results.add(new ParsedWorkoutItem(exercise, weight, safeSets, reps, safeRpe));
        }
        return results;
    }

    private List<ParsedWorkoutItem> parseWorkoutDeterministic(String safeText) {
        // Split on commas unless flanked by digits on both sides (keeps Vietnamese decimal commas like 82,5kg intact)
        String[] segments = safeText.split("(?<!\\d),|,(?!\\d)|[;\\n]+|(?U)\\bvà\\b|\\bva\\b|\\+");
        List<ParsedWorkoutItem> items = new ArrayList<>();
        for (String seg : segments) {
            ParsedWorkoutItem item = parseSingleSegment(seg);
            if (item != null) {
                items.add(item);
            }
        }
        if (items.isEmpty()) {
            ParsedWorkoutItem single = parseSingleSegment(safeText);
            if (single != null) {
                items.add(single);
            }
        }
        return items;
    }

    private ParsedWorkoutItem parseSingleSegment(String rawSegment) {
        String normalized = stripVietnameseAccents(rawSegment);
        ExerciseType exercise = detectExercise(normalized);
        if (exercise == null) {
            return null;
        }

        Matcher weightMatcher = WEIGHT_PATTERN.matcher(normalized);
        if (!weightMatcher.find()) {
            return null;
        }
        double weightVal = Double.parseDouble(weightMatcher.group(1).replace(',', '.'));
        if (weightVal <= 0 || weightVal > 500) {
            return null;
        }

        int sets = 1;
        int reps = -1;
        Matcher compactMatcher = COMPACT_SET_REP_PATTERN.matcher(normalized);
        if (compactMatcher.find()) {
            sets = Integer.parseInt(compactMatcher.group(1));
            reps = Integer.parseInt(compactMatcher.group(2));
        } else {
            Matcher setsMatcher = SETS_PATTERN.matcher(normalized);
            if (setsMatcher.find()) {
                sets = Integer.parseInt(setsMatcher.group(1));
            }
            Matcher repsMatcher = REPS_PATTERN.matcher(normalized);
            if (repsMatcher.find()) {
                reps = Integer.parseInt(repsMatcher.group(1));
            }
        }

        if (reps < 1 || reps > 100) {
            return null;
        }

        int rpe = 7;
        Matcher rpeMatcher = RPE_PATTERN.matcher(normalized);
        if (rpeMatcher.find()) {
            double rawRpe = Double.parseDouble(rpeMatcher.group(1).replace(',', '.'));
            rpe = Math.max(1, Math.min(10, (int) Math.round(rawRpe)));
        }

        int safeSets = Math.max(1, Math.min(30, sets));
        BigDecimal weight = BigDecimal.valueOf(weightVal).setScale(2, RoundingMode.HALF_UP);
        return new ParsedWorkoutItem(exercise, weight, safeSets, reps, rpe);
    }

    private ExerciseType detectExercise(String normalized) {
        if (normalized.matches(".*(\\bsquat\\b|\\bganh\\s*(?:ta|dui)\\b|\\bsq\\b).*")) {
            return ExerciseType.SQUAT;
        }
        if (normalized.matches(".*(\\bbench(?:\\s+press)?\\b|\\bday\\s*(?:nguc|ta)\\b|\\bnam\\s+day\\b|\\bbp\\b).*")) {
            return ExerciseType.BENCH_PRESS;
        }
        if (normalized.matches(".*(\\bdeadlift\\b|\\bkeo\\s*(?:ta|lung)\\b|\\bdl\\b).*")) {
            return ExerciseType.DEADLIFT;
        }
        return null;
    }

    private ExerciseType parseExerciseToken(String token) {
        if (token == null) {
            return null;
        }
        String upper = token.trim().toUpperCase(Locale.ROOT).replace(' ', '_');
        return switch (upper) {
            case "SQUAT" -> ExerciseType.SQUAT;
            case "BENCH_PRESS", "BENCH" -> ExerciseType.BENCH_PRESS;
            case "DEADLIFT" -> ExerciseType.DEADLIFT;
            default -> null;
        };
    }

    private String stripVietnameseAccents(String input) {
        if (input == null) {
            return "";
        }
        String replaced = input.toLowerCase(Locale.ROOT).replace('đ', 'd');
        return Normalizer.normalize(replaced, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "");
    }

    private String stripCodeFences(String raw) {
        String trimmed = raw.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline > 0) {
                trimmed = trimmed.substring(firstNewline + 1);
            }
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.length() - 3);
            }
        }
        return trimmed.trim();
    }

    public String explainPosture(
            String viewType,
            Map<String, Double> ratios,
            List<PostureFinding> findings
    ) {
        String useCase = "posture_explain";
        String traceId = useCase + "-" + UUID.randomUUID();
        long startNanos = System.nanoTime();

        String rawUserPrompt = buildPostureUserPrompt(viewType, ratios, findings);
        String safePrompt = piiMaskingService.mask(promptInjectionGuard.sanitize(rawUserPrompt));

        if (apiKey.isBlank()) {
            long latencyMs = elapsedMs(startNanos);
            recordTelemetry(useCase, "deterministic-fallback", latencyMs, "FALLBACK", true);
            log.info("ai_trace traceId={} useCase={} latencyMs={} provider=fallback", traceId, useCase, latencyMs);
            return buildFallbackPostureExplanation(viewType, ratios, findings);
        }

        try {
            String text = generateText(chatBody(POSTURE_SYSTEM_PROMPT, safePrompt, 0.2, 400), traceId);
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
        String useCase = "video_explain";
        String traceId = useCase + "-" + UUID.randomUUID();
        long startNanos = System.nanoTime();

        String rawUserPrompt = buildVideoUserPrompt(exercise, reps);
        String safePrompt = piiMaskingService.mask(promptInjectionGuard.sanitize(rawUserPrompt));

        if (apiKey.isBlank()) {
            long latencyMs = elapsedMs(startNanos);
            recordTelemetry(useCase, "deterministic-fallback", latencyMs, "FALLBACK", true);
            log.info("ai_trace traceId={} useCase={} latencyMs={} provider=fallback", traceId, useCase, latencyMs);
            return buildFallbackVideoExplanation(exercise, reps);
        }

        try {
            String text = generateText(chatBody(VIDEO_SYSTEM_PROMPT, safePrompt, 0.2, 450), traceId);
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

    /**
     * Giải thích kết quả video dựa trên kho kiến thức: AI chỉ nhận số đo của Rule Engine và tri thức
     * của đúng những lỗi đã phát hiện. Khi Gemini lỗi hoặc chưa có khóa, trả lời bằng chính tri thức trong kho.
     */
    public String explainVideoWithKnowledge(VideoKnowledgeContext knowledge, List<RepResultDto> reps) {
        String useCase = "video_explain_kb";
        String traceId = useCase + "-" + UUID.randomUUID();
        long startNanos = System.nanoTime();

        if (apiKey.isBlank()) {
            long latencyMs = elapsedMs(startNanos);
            recordTelemetry(useCase, "deterministic-fallback", latencyMs, "FALLBACK", true);
            log.info("ai_trace traceId={} useCase={} latencyMs={} provider=fallback",
                    traceId, useCase, latencyMs);
            return buildKnowledgeFallback(knowledge, reps);
        }

        String rawUserPrompt = buildKnowledgeUserPrompt(knowledge, reps);
        String safePrompt = piiMaskingService.mask(promptInjectionGuard.sanitize(rawUserPrompt));
        try {
            String text = generateText(chatBody(VIDEO_KB_SYSTEM_PROMPT, safePrompt, 0.2, 600), traceId);
            if (text != null && !text.isBlank()) {
                log.info("ai_trace traceId={} useCase={} latencyMs={} provider=gemini",
                        traceId, useCase, elapsedMs(startNanos));
                return text.trim();
            }
        } catch (Exception ex) {
            log.warn("Gemini call failed for traceId={}, falling back to knowledge-base explanation: {}",
                    traceId, ex.getMessage());
        }
        log.info("ai_trace traceId={} useCase={} latencyMs={} provider=fallback",
                traceId, useCase, elapsedMs(startNanos));
        return buildKnowledgeFallback(knowledge, reps);
    }

    String buildKnowledgeUserPrompt(VideoKnowledgeContext knowledge, List<RepResultDto> reps) {
        StringBuilder sb = new StringBuilder();
        sb.append("BÀI TẬP: ").append(knowledge.exerciseNameVi())
                .append(" (nhóm ").append(knowledge.patternNameVi()).append(")\n");
        sb.append("Cơ chính: ").append(knowledge.primaryMusclesVi()).append('\n');
        sb.append("Kỹ thuật chuẩn: ").append(knowledge.cuesVi()
                    + (knowledge.commonMistakesVi() != null ? "\nLỗi thường gặp của bài/máy: " + knowledge.commonMistakesVi() : "")
                    + (knowledge.safetyNotesVi() != null ? "\nLưu ý an toàn máy tập: " + knowledge.safetyNotesVi() : "")).append('\n');
        sb.append("SỐ ĐO RULE ENGINE (").append(reps == null ? 0 : reps.size()).append(" lần lặp):\n");
        Map<String, FaultKnowledge> detected = new LinkedHashMap<>();
        if (reps != null) {
            for (RepResultDto rep : reps) {
                sb.append("- Lần ").append(rep.repIndex())
                        .append(", ").append(String.format(Locale.US, "%.1fs", rep.durationMs() / 1000.0));
                List<RepFaultDto> faults = rep.faults() == null ? List.of() : rep.faults();
                if (faults.isEmpty()) {
                    sb.append(": đạt chuẩn\n");
                    continue;
                }
                sb.append(": ");
                List<String> parts = new ArrayList<>();
                for (RepFaultDto f : faults) {
                    parts.add(String.format(Locale.US, "%s (đo %s%s, ngưỡng %s%s)",
                            f.nameVi(), fmt(f.measuredValue()), unitSuffix(f.unit()),
                            fmt(f.thresholdValue()), unitSuffix(f.unit())));
                    FaultKnowledge k = knowledge.faultsByErrorType().get(f.errorType());
                    if (k != null) {
                        detected.putIfAbsent(f.errorType(), k);
                    }
                }
                sb.append(String.join("; ", parts)).append('\n');
            }
        }
        sb.append("KIẾN THỨC VỀ CÁC LỖI ĐÃ PHÁT HIỆN:\n");
        if (detected.isEmpty()) {
            sb.append("- Không có lỗi nào vượt ngưỡng.\n");
        } else {
            for (FaultKnowledge k : detected.values()) {
                sb.append("- ").append(k.nameVi()).append(". Lý do: ").append(k.whyVi())
                        .append(" Cách sửa: ").append(k.fixVi()).append('\n');
            }
        }
        if (knowledge.sourceTitles() != null && !knowledge.sourceTitles().isEmpty()) {
            sb.append("NGUỒN THAM KHẢO: ").append(String.join("; ", knowledge.sourceTitles())).append('\n');
        }
        sb.append("Hãy giải thích ngắn gọn cho hội viên, chỉ dựa trên số đo và kiến thức ở trên.");
        return sb.toString();
    }

    String buildKnowledgeFallback(VideoKnowledgeContext knowledge, List<RepResultDto> reps) {
        String name = knowledge != null ? knowledge.exerciseNameVi() : "bài tập";
        if (reps == null || reps.isEmpty()) {
            return "Chưa ghi nhận lần lặp hợp lệ cho bài " + name + ".";
        }
        long flagged = reps.stream().filter(RepResultDto::aiFlagged).count();
        StringBuilder sb = new StringBuilder();
        sb.append(String.format(Locale.US, "Kết quả chấm bài %s (%d lần lặp): ", name, reps.size()));
        if (flagged == 0) {
            sb.append("tất cả các lần lặp đều đạt biên độ và nhịp độ theo ngưỡng của bài.");
            if (knowledge != null && knowledge.cuesVi() != null) {
                sb.append(" Giữ kỹ thuật: ").append(knowledge.cuesVi());
            }
            return sb.toString();
        }
        sb.append(String.format(Locale.US, "%d/%d lần lặp cần điều chỉnh.", flagged, reps.size()));
        Map<String, RepFaultDto> firstByType = new LinkedHashMap<>();
        Map<String, Integer> countByType = new LinkedHashMap<>();
        for (RepResultDto rep : reps) {
            if (rep.faults() == null) {
                continue;
            }
            for (RepFaultDto f : rep.faults()) {
                firstByType.putIfAbsent(f.errorType(), f);
                countByType.merge(f.errorType(), 1, Integer::sum);
            }
        }
        for (Map.Entry<String, RepFaultDto> e : firstByType.entrySet()) {
            RepFaultDto f = e.getValue();
            FaultKnowledge k = knowledge != null && knowledge.faultsByErrorType() != null
                    ? knowledge.faultsByErrorType().get(e.getKey())
                    : null;
            sb.append(' ').append(f.nameVi())
                    .append(String.format(Locale.US, " (%d lần).", countByType.getOrDefault(e.getKey(), 1)));
            if (k != null) {
                sb.append(' ').append(k.whyVi());
            }
            if (f.fixVi() != null) {
                sb.append(" Cách sửa: ").append(f.fixVi());
            }
        }
        return sb.toString();
    }

    private static String fmt(Double v) {
        if (v == null) {
            return "?";
        }
        if (Math.abs(v - Math.rint(v)) < 1e-9) {
            return String.valueOf(v.longValue());
        }
        return String.format(Locale.US, "%.2f", v);
    }

    private static String unitSuffix(String unit) {
        if (unit == null || unit.isBlank()) {
            return "";
        }
        return "°".equals(unit) ? "°" : " " + unit;
    }

    private Map<String, Object> chatBody(String systemPrompt, String userPrompt, double temperature, int maxTokens) {
        return Map.of(
                "system_instruction", Map.of(
                        "parts", List.of(Map.of("text", systemPrompt))
                ),
                "contents", List.of(Map.of(
                        "role", "user",
                        "parts", List.of(Map.of("text", userPrompt))
                )),
                "generationConfig", Map.of(
                        "temperature", temperature,
                        "maxOutputTokens", maxTokens
                )
        );
    }

    /**
     * Gọi Gemini lần lượt theo chuỗi model. Model quá tải / hết lượt / không tồn tại (429, 404, 5xx, lỗi mạng)
     * thì thử model kế tiếp. Lỗi khóa (400, 401, 403) thì dừng luôn vì đổi model không giúp được.
     */
    private String generateText(Map<String, Object> requestBody, String traceId) throws Exception {
        long startNs = System.nanoTime();
        String feature = traceId != null && traceId.contains("-") ? traceId.substring(0, traceId.indexOf('-')) : "ai";
        Exception last = null;
        String lastModel = model;
        for (String candidate : models) {
            lastModel = candidate;
            try {
                String rawResponse = restClient.post()
                        .uri(GEMINI_URL_TEMPLATE, candidate)
                        .header(API_KEY_HEADER, apiKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(requestBody)
                        .retrieve()
                        .body(String.class);
                String text = extractGeminiText(rawResponse);
                if (text != null && !text.isBlank()) {
                    boolean usedFallback = !candidate.equals(model);
                    if (usedFallback) {
                        log.info("ai_model_fallback traceId={} model={}", traceId, candidate);
                    }
                    recordTelemetry(feature, candidate, elapsedMs(startNs), "SUCCESS", usedFallback);
                    return text;
                }
                last = new IllegalStateException("Gemini model " + candidate + " trả về nội dung rỗng");
            } catch (RestClientResponseException ex) {
                int status = ex.getStatusCode().value();
                last = new IllegalStateException("Gemini model " + candidate + " trả HTTP " + status);
                log.warn("ai_model_error traceId={} model={} status={}", traceId, candidate, status);
                if (status == 400 || status == 401 || status == 403) {
                    break;
                }
            } catch (Exception ex) {
                last = new IllegalStateException("Gemini model " + candidate + " lỗi kết nối: "
                        + ex.getClass().getSimpleName());
                log.warn("ai_model_error traceId={} model={} error={}", traceId, candidate, ex.getClass().getSimpleName());
            }
        }
        recordTelemetry(feature, lastModel, elapsedMs(startNs), "FALLBACK", true);
        throw last != null ? last : new IllegalStateException("Không có model Gemini nào được cấu hình");
    }

    private void recordTelemetry(String feature, String modelUsed, long latencyMs, String status, boolean fallbackUsed) {
        if (aiCallLogRepository == null) return;
        try {
            aiCallLogRepository.save(new AiCallLog(
                    feature,
                    modelUsed,
                    (int) Math.min(Integer.MAX_VALUE, Math.max(0L, latencyMs)),
                    status,
                    fallbackUsed
            ));
        } catch (Exception ex) {
            log.warn("ai_telemetry_save_failed feature={} error={}", feature, ex.getMessage());
        }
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
