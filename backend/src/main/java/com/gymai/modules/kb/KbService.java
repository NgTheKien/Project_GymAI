package com.gymai.modules.kb;

import com.gymai.common.ErrorCode;
import com.gymai.common.GymAiException;
import com.gymai.modules.kb.KbDtos.FaultKnowledge;
import com.gymai.modules.kb.KbDtos.KbExerciseDto;
import com.gymai.modules.kb.KbDtos.KbFaultDto;
import com.gymai.modules.kb.KbDtos.KbPatternDto;
import com.gymai.modules.kb.KbDtos.KbRuleBundle;
import com.gymai.modules.kb.KbDtos.KbRuleProfile;
import com.gymai.modules.kb.KbDtos.KbSourceDto;
import com.gymai.modules.kb.KbDtos.VideoKnowledgeContext;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class KbService {

    private final KbExerciseRepository exerciseRepository;
    private final KbMovementPatternRepository patternRepository;
    private final KbFaultRepository faultRepository;
    private final KbSourceRepository sourceRepository;

    public KbService(
            KbExerciseRepository exerciseRepository,
            KbMovementPatternRepository patternRepository,
            KbFaultRepository faultRepository,
            KbSourceRepository sourceRepository
    ) {
        this.exerciseRepository = exerciseRepository;
        this.patternRepository = patternRepository;
        this.faultRepository = faultRepository;
        this.sourceRepository = sourceRepository;
    }

    public List<KbExerciseDto> listExercises(String patternCode) {
        Map<String, KbMovementPattern> patterns = patternsByCode();
        Map<String, KbSource> sources = sourcesByCode();
        String filter = patternCode == null || patternCode.isBlank()
                ? null
                : patternCode.trim().toUpperCase(Locale.ROOT);

        return exerciseRepository.findByActiveTrue().stream()
                .filter(e -> filter == null || filter.equals(e.getPatternCode()))
                .sorted(exerciseOrder(patterns))
                .map(e -> toExerciseDto(e, patterns, sources))
                .toList();
    }

    public KbExerciseDto getExercise(String code) {
        KbExercise exercise = requireActiveExercise(code);
        return toExerciseDto(exercise, patternsByCode(), sourcesByCode());
    }

    public List<KbPatternDto> listPatterns() {
        Map<String, KbSource> sources = sourcesByCode();
        Map<String, Long> counts = exerciseRepository.findByActiveTrue().stream()
                .collect(Collectors.groupingBy(KbExercise::getPatternCode, Collectors.counting()));
        Map<String, List<KbFault>> faultsByPattern = faultRepository.findAll().stream()
                .collect(Collectors.groupingBy(KbFault::getPatternCode));

        return patternRepository.findAll().stream()
                .sorted(Comparator.comparingInt(KbMovementPattern::getSortOrder))
                .map(p -> new KbPatternDto(
                        p.getCode(),
                        p.getNameVi(),
                        p.getDescriptionVi(),
                        counts.getOrDefault(p.getCode(), 0L).intValue(),
                        faultsByPattern.getOrDefault(p.getCode(), List.of()).stream()
                                .map(f -> new KbFaultDto(
                                        f.getErrorType(),
                                        f.getNameVi(),
                                        f.getWhyVi(),
                                        f.getFixVi(),
                                        toSourceDto(sources.get(f.getSourceCode()))
                                ))
                                .toList()
                ))
                .toList();
    }

    /** Tham số chấm điểm + tri thức giải thích cho một bài. Ném 404 nếu bài không có hoặc đã tắt. */
    public KbRuleBundle requireRuleBundle(String code) {
        KbExercise exercise = requireActiveExercise(code);
        KbMovementPattern pattern = patternRepository.findById(exercise.getPatternCode())
                .orElseThrow(() -> new GymAiException(ErrorCode.INTERNAL_SERVER_ERROR,
                        "Kho kiến thức thiếu nhóm chuyển động " + exercise.getPatternCode()));
        Map<String, KbSource> sources = sourcesByCode();

        Map<String, FaultKnowledge> faults = new LinkedHashMap<>();
        Set<String> sourceTitles = new LinkedHashSet<>();
        for (KbFault fault : faultRepository.findByPatternCode(pattern.getCode())) {
            faults.put(fault.getErrorType(), new FaultKnowledge(
                    fault.getErrorType(), fault.getNameVi(), fault.getWhyVi(), fault.getFixVi()));
            addTitle(sourceTitles, sources.get(fault.getSourceCode()));
        }
        addTitle(sourceTitles, sources.get(exercise.getTechniqueSourceCode()));
        addTitle(sourceTitles, sources.get(exercise.getThresholdSourceCode()));

        KbRuleProfile profile = new KbRuleProfile(
                exercise.getCode(),
                exercise.getNameVi(),
                parseJoint(exercise),
                parseRepPeak(exercise),
                exercise.getTargetAngleDeg(),
                exercise.getMinRomDeg(),
                exercise.getTorsoLeanMaxDeg(),
                exercise.isCheckKneeValgus(),
                exercise.isCheckAsymmetry(),
                exercise.getAsymmetryMaxDiffDeg(),
                exercise.getSlowRepMs(),
                Map.copyOf(faults)
        );
        VideoKnowledgeContext knowledge = new VideoKnowledgeContext(
                exercise.getNameVi(),
                pattern.getNameVi(),
                exercise.getPrimaryMusclesVi(),
                exercise.getCuesVi(),
                exercise.getStepsVi(),
                exercise.getCommonMistakesVi(),
                exercise.getSafetyNotesVi(),
                Map.copyOf(faults),
                List.copyOf(sourceTitles)
        );
        return new KbRuleBundle(profile, knowledge);
    }

    private KbExercise requireActiveExercise(String code) {
        String normalized = code == null ? "" : code.trim().toUpperCase(Locale.ROOT);
        return exerciseRepository.findById(normalized)
                .filter(KbExercise::isActive)
                .orElseThrow(() -> new GymAiException(ErrorCode.NOT_FOUND,
                        "Không tìm thấy bài tập trong kho kiến thức: " + normalized));
    }

    private KbExerciseDto toExerciseDto(
            KbExercise e,
            Map<String, KbMovementPattern> patterns,
            Map<String, KbSource> sources
    ) {
        KbJoint joint = parseJoint(e);
        KbMovementPattern pattern = patterns.get(e.getPatternCode());
        return new KbExerciseDto(
                e.getCode(),
                e.getNameVi(),
                e.getNameEn(),
                e.getPatternCode(),
                pattern != null ? pattern.getNameVi() : e.getPatternCode(),
                e.getEquipment(),
                joint.name(),
                joint.labelVi(),
                parseRepPeak(e).name(),
                e.getTargetAngleDeg(),
                e.getTorsoLeanMaxDeg(),
                e.isCheckKneeValgus(),
                e.isCheckAsymmetry(),
                e.getSlowRepMs(),
                e.getCameraView(),
                joint.replayProfile(),
                e.getPrimaryMusclesVi(),
                e.getCuesVi(),
                e.getStepsVi(),
                e.getCommonMistakesVi(),
                e.getSafetyNotesVi(),
                e.getImgDir(),
                e.getGifFile(),
                toSourceDto(sources.get(e.getTechniqueSourceCode())),
                toSourceDto(sources.get(e.getThresholdSourceCode()))
        );
    }

    private Comparator<KbExercise> exerciseOrder(Map<String, KbMovementPattern> patterns) {
        Function<KbExercise, Integer> patternOrder = e -> {
            KbMovementPattern p = patterns.get(e.getPatternCode());
            return p != null ? p.getSortOrder() : Integer.MAX_VALUE;
        };
        return Comparator.comparing(patternOrder).thenComparing(KbExercise::getNameVi);
    }

    private KbJoint parseJoint(KbExercise e) {
        try {
            return KbJoint.valueOf(e.getPrimaryJoint().trim().toUpperCase(Locale.ROOT));
        } catch (RuntimeException ex) {
            throw new GymAiException(ErrorCode.INTERNAL_SERVER_ERROR,
                    "Bài " + e.getCode() + " khai báo khớp không hợp lệ: " + e.getPrimaryJoint());
        }
    }

    private KbRepPeak parseRepPeak(KbExercise e) {
        try {
            return KbRepPeak.valueOf(e.getRepPeak().trim().toUpperCase(Locale.ROOT));
        } catch (RuntimeException ex) {
            throw new GymAiException(ErrorCode.INTERNAL_SERVER_ERROR,
                    "Bài " + e.getCode() + " khai báo chiều đo không hợp lệ: " + e.getRepPeak());
        }
    }

    private Map<String, KbMovementPattern> patternsByCode() {
        return patternRepository.findAll().stream()
                .collect(Collectors.toMap(KbMovementPattern::getCode, Function.identity()));
    }

    private Map<String, KbSource> sourcesByCode() {
        return sourceRepository.findAll().stream()
                .collect(Collectors.toMap(KbSource::getCode, Function.identity()));
    }

    private static KbSourceDto toSourceDto(KbSource s) {
        if (s == null) {
            return null;
        }
        return new KbSourceDto(s.getCode(), s.getTitle(), s.getPublisher(), s.getUrl());
    }

    private static void addTitle(Set<String> titles, KbSource s) {
        if (s != null) {
            titles.add(s.getPublisher() == null ? s.getTitle() : s.getTitle() + " (" + s.getPublisher() + ")");
        }
    }
}
