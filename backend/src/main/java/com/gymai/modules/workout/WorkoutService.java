package com.gymai.modules.workout;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.ai.GymAiOrchestrator;
import com.gymai.modules.ai.GymAiOrchestrator.ParsedWorkoutItem;
import com.gymai.modules.ai.GymAiOrchestrator.WorkoutParseResult;
import com.gymai.modules.user.MemberProfile;
import com.gymai.modules.user.MemberProfileRepository;
import com.gymai.modules.user.User;
import com.gymai.modules.user.UserRepository;
import com.gymai.modules.workout.WorkoutDtos.ParseWorkoutRequest;
import com.gymai.modules.workout.WorkoutDtos.ParseWorkoutResponse;
import com.gymai.modules.workout.WorkoutDtos.SaveWorkoutRequest;
import com.gymai.modules.workout.WorkoutDtos.WorkoutSessionResponse;
import com.gymai.modules.workout.WorkoutDtos.WorkoutSetDto;
import com.gymai.modules.workout.WorkoutDtos.WorkoutSetInput;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WorkoutService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final GymAiOrchestrator aiOrchestrator;
    private final WorkoutSessionRepository sessionRepository;
    private final WorkoutSetRepository setRepository;
    private final UserRepository userRepository;
    private final MemberProfileRepository memberProfileRepository;
    private final ObjectMapper objectMapper;

    public WorkoutService(
            GymAiOrchestrator aiOrchestrator,
            WorkoutSessionRepository sessionRepository,
            WorkoutSetRepository setRepository,
            UserRepository userRepository,
            MemberProfileRepository memberProfileRepository,
            ObjectMapper objectMapper
    ) {
        this.aiOrchestrator = aiOrchestrator;
        this.sessionRepository = sessionRepository;
        this.setRepository = setRepository;
        this.userRepository = userRepository;
        this.memberProfileRepository = memberProfileRepository;
        this.objectMapper = objectMapper;
    }

    public static double calculateEpley1Rm(BigDecimal weightKg, int reps) {
        double w = weightKg.doubleValue();
        double raw = reps <= 1 ? w : w * (1.0 + reps / 30.0);
        return Math.round(raw * 10.0) / 10.0;
    }

    @Transactional
    public ParseWorkoutResponse parse(Long memberId, ParseWorkoutRequest request) {
        User user = userRepository.findById(memberId)
                .orElseThrow(() -> new GymAiException(ErrorCode.NOT_FOUND, "User not found"));

        Set<String> explicitNames = new java.util.LinkedHashSet<>();
        if (user.getFullName() != null && !user.getFullName().isBlank()) {
            explicitNames.add(user.getFullName());
        }
        if (user.getEmail() != null && !user.getEmail().isBlank()) {
            explicitNames.add(user.getEmail());
        }

        WorkoutParseResult result = aiOrchestrator.parseWorkout(request.rawText(), explicitNames);
        if (!result.success()) {
            return new ParseWorkoutResponse(
                    WorkoutSessionStatus.PARSE_FAILED.name(),
                    result.attempts(),
                    result.maskedText(),
                    null,
                    List.of()
            );
        }

        List<WorkoutSetDto> expandedSets = new ArrayList<>();
        int runningSetNo = 1;
        for (ParsedWorkoutItem item : result.items()) {
            for (int s = 1; s <= item.sets(); s++) {
                double est1Rm = calculateEpley1Rm(item.weightKg(), item.reps());
                expandedSets.add(new WorkoutSetDto(
                        null,
                        item.exercise(),
                        runningSetNo++,
                        item.weightKg(),
                        item.reps(),
                        item.rpe(),
                        est1Rm
                ));
            }
        }

        return new ParseWorkoutResponse(
                "PARSED",
                result.attempts(),
                result.maskedText(),
                result.parsedJson(),
                List.copyOf(expandedSets)
        );
    }

    @Transactional
    public WorkoutSessionResponse createWorkout(Long memberId, SaveWorkoutRequest request) {
        boolean hasTrainer = memberProfileRepository.findById(memberId)
                .map(MemberProfile::getTrainerId)
                .isPresent();

        WorkoutSession session = new WorkoutSession();
        session.setMemberId(memberId);
        session.setSessionDate(request.sessionDate() != null ? request.sessionDate() : LocalDate.now(VN_ZONE));
        session.setRawText(resolveRawText(request.rawText(), request.sets()));
        session.setParsedJson(resolveParsedJson(request.parsedJson(), request.sets()));
        session.setParseAttempts(request.parseAttempts() != null && request.parseAttempts() >= 1
                ? request.parseAttempts()
                : 1);
        session.setStatus(hasTrainer ? WorkoutSessionStatus.PENDING_REVIEW : WorkoutSessionStatus.AUTO_APPROVED);

        WorkoutSession savedSession = sessionRepository.save(session);
        List<WorkoutSet> savedSets = persistSets(savedSession.getId(), request.sets());
        return toSessionResponse(savedSession, savedSets);
    }

    @Transactional(readOnly = true)
    public List<WorkoutSessionResponse> listMyWorkouts(Long memberId) {
        List<WorkoutSession> sessions = sessionRepository.findByMemberIdOrderBySessionDateDescCreatedAtDesc(memberId);
        if (sessions.isEmpty()) {
            return List.of();
        }
        List<Long> sessionIds = sessions.stream().map(WorkoutSession::getId).toList();
        Map<Long, List<WorkoutSet>> setsBySession = setRepository
                .findBySessionIdInOrderBySessionIdAscSetNoAscIdAsc(sessionIds)
                .stream()
                .collect(Collectors.groupingBy(WorkoutSet::getSessionId, LinkedHashMap::new, Collectors.toList()));

        return sessions.stream()
                .map(s -> toSessionResponse(s, setsBySession.getOrDefault(s.getId(), List.of())))
                .toList();
    }

    @Transactional(readOnly = true)
    public WorkoutSessionResponse getWorkout(Long memberId, Long sessionId) {
        WorkoutSession session = findOwnedSession(memberId, sessionId);
        List<WorkoutSet> sets = setRepository.findBySessionIdOrderBySetNoAscIdAsc(session.getId());
        return toSessionResponse(session, sets);
    }

    @Transactional
    public WorkoutSessionResponse updateWorkout(Long memberId, Long sessionId, SaveWorkoutRequest request) {
        WorkoutSession session = findOwnedSession(memberId, sessionId);
        if (request.sessionDate() != null) {
            session.setSessionDate(request.sessionDate());
        }
        if (request.rawText() != null && !request.rawText().isBlank()) {
            session.setRawText(request.rawText().trim());
        }
        session.setParsedJson(resolveParsedJson(request.parsedJson(), request.sets()));
        WorkoutSession savedSession = sessionRepository.save(session);

        setRepository.deleteBySessionId(savedSession.getId());
        setRepository.flush();
        List<WorkoutSet> savedSets = persistSets(savedSession.getId(), request.sets());
        return toSessionResponse(savedSession, savedSets);
    }

    @Transactional
    public void deleteWorkout(Long memberId, Long sessionId) {
        WorkoutSession session = findOwnedSession(memberId, sessionId);
        sessionRepository.delete(session);
    }

    private WorkoutSession findOwnedSession(Long memberId, Long sessionId) {
        WorkoutSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new GymAiException(ErrorCode.NOT_FOUND, "Không tìm thấy buổi tập."));
        if (!session.getMemberId().equals(memberId)) {
            throw new GymAiException(ErrorCode.FORBIDDEN, "Access denied");
        }
        return session;
    }

    private List<WorkoutSet> persistSets(Long sessionId, List<WorkoutSetInput> inputs) {
        List<WorkoutSet> entities = new ArrayList<>(inputs.size());
        for (int i = 0; i < inputs.size(); i++) {
            WorkoutSetInput in = inputs.get(i);
            WorkoutSet entity = new WorkoutSet();
            entity.setSessionId(sessionId);
            entity.setExercise(in.exercise());
            entity.setSetNo(in.setNo() > 0 ? in.setNo() : (i + 1));
            entity.setWeightKg(in.weightKg().setScale(2, RoundingMode.HALF_UP));
            entity.setReps(in.reps());
            entity.setRpe(in.rpe());
            entities.add(entity);
        }
        return setRepository.saveAll(entities);
    }

    private WorkoutSessionResponse toSessionResponse(WorkoutSession session, List<WorkoutSet> sets) {
        List<WorkoutSetDto> setDtos = new ArrayList<>(sets.size());
        Map<String, Double> max1RmByExercise = new LinkedHashMap<>();

        for (WorkoutSet set : sets) {
            double est1Rm = calculateEpley1Rm(set.getWeightKg(), set.getReps());
            setDtos.add(new WorkoutSetDto(
                    set.getId(),
                    set.getExercise(),
                    set.getSetNo(),
                    set.getWeightKg(),
                    set.getReps(),
                    set.getRpe(),
                    est1Rm
            ));
            String key = set.getExercise().name();
            max1RmByExercise.merge(key, est1Rm, Math::max);
        }

        return new WorkoutSessionResponse(
                session.getId(),
                session.getMemberId(),
                session.getSessionDate(),
                session.getRawText(),
                session.getParsedJson(),
                session.getParseAttempts(),
                session.getStatus(),
                List.copyOf(setDtos),
                Map.copyOf(max1RmByExercise),
                session.getCreatedAt()
        );
    }

    private String resolveRawText(String rawText, List<WorkoutSetInput> sets) {
        if (rawText != null && !rawText.isBlank()) {
            return rawText.trim();
        }
        WorkoutSetInput first = sets.get(0);
        return String.format("Nhập thủ công: %s %skg × %d (RPE %d)",
                first.exercise().name(), first.weightKg().stripTrailingZeros().toPlainString(),
                first.reps(), first.rpe());
    }

    private String resolveParsedJson(String providedJson, List<WorkoutSetInput> sets) {
        if (providedJson != null && !providedJson.isBlank()) {
            return providedJson;
        }
        try {
            return objectMapper.writeValueAsString(Map.of("sets", sets));
        } catch (JsonProcessingException ex) {
            throw new GymAiException(ErrorCode.INTERNAL_SERVER_ERROR, "Failed to serialize workout payload");
        }
    }
}
