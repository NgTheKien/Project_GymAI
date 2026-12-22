package com.gymai.modules.template;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
public class WorkoutTemplateService {

    private static final Set<String> VALID_SPLITS = Set.of(
            "FULL_BODY", "UPPER_LOWER", "PUSH_PULL_LEGS", "CUSTOM"
    );

    private final WorkoutTemplateRepository templateRepository;
    private final WorkoutTemplateExerciseRepository exerciseRepository;

    public WorkoutTemplateService(
            WorkoutTemplateRepository templateRepository,
            WorkoutTemplateExerciseRepository exerciseRepository
    ) {
        this.templateRepository = templateRepository;
        this.exerciseRepository = exerciseRepository;
    }

    @Transactional(readOnly = true)
    public List<WorkoutTemplateDtos.TemplateItem> listByMember(Long memberId) {
        List<WorkoutTemplate> templates = templateRepository.findTop20ByMemberIdOrderByCreatedAtDescIdDesc(memberId);
        if (templates.isEmpty()) {
            return List.of();
        }
        List<Long> templateIds = templates.stream()
                .map(WorkoutTemplate::getId)
                .filter(Objects::nonNull)
                .toList();

        Map<Long, List<WorkoutTemplateExercise>> byTemplate = new HashMap<>();
        if (!templateIds.isEmpty()) {
            for (WorkoutTemplateExercise ex : exerciseRepository
                    .findByTemplateIdInOrderByTemplateIdAscSortOrderAscIdAsc(templateIds)) {
                byTemplate.computeIfAbsent(ex.getTemplateId(), k -> new ArrayList<>()).add(ex);
            }
        }

        return templates.stream()
                .map(t -> toTemplateItem(t, byTemplate.getOrDefault(t.getId(), List.of())))
                .toList();
    }

    @Transactional
    public WorkoutTemplateDtos.TemplateItem create(
            Long memberId,
            WorkoutTemplateDtos.CreateTemplateRequest req
    ) {
        ValidatedTemplate validated = validateTemplate(req);
        WorkoutTemplate saved = templateRepository.save(
                new WorkoutTemplate(memberId, validated.name(), validated.splitType(), validated.description())
        );
        List<WorkoutTemplateExercise> savedExercises = replaceExercises(saved.getId(), req.exercises(), false);
        return toTemplateItem(saved, savedExercises);
    }

    @Transactional
    public Optional<WorkoutTemplateDtos.TemplateItem> updateOwned(
            Long memberId,
            Long templateId,
            WorkoutTemplateDtos.CreateTemplateRequest req
    ) {
        ValidatedTemplate validated = validateTemplate(req);
        Optional<WorkoutTemplate> existingOpt = templateRepository.findByIdAndMemberId(templateId, memberId);
        if (existingOpt.isEmpty()) {
            return Optional.empty();
        }
        WorkoutTemplate existing = existingOpt.get();
        existing.updateMetadata(validated.name(), validated.splitType(), validated.description());
        WorkoutTemplate saved = templateRepository.save(existing);
        List<WorkoutTemplateExercise> savedExercises = replaceExercises(saved.getId(), req.exercises(), true);
        return Optional.of(toTemplateItem(saved, savedExercises));
    }

    private record ValidatedTemplate(String name, String splitType, String description) {}

    private ValidatedTemplate validateTemplate(WorkoutTemplateDtos.CreateTemplateRequest req) {
        if (req == null || req.name() == null || req.name().isBlank()) {
            throw new IllegalArgumentException("Template name is required");
        }
        String cleanName = req.name().trim();
        if (cleanName.length() > 120) {
            throw new IllegalArgumentException("Template name max length is 120");
        }
        String split = req.splitType() == null ? "FULL_BODY" : req.splitType().trim().toUpperCase();
        if (!VALID_SPLITS.contains(split)) {
            throw new IllegalArgumentException("Invalid splitType: " + split);
        }
        String desc = req.description() == null || req.description().isBlank()
                ? null
                : req.description().trim().substring(0, Math.min(255, req.description().trim().length()));
        return new ValidatedTemplate(cleanName, split, desc);
    }

    private List<WorkoutTemplateExercise> replaceExercises(
            Long templateId,
            List<WorkoutTemplateDtos.ExerciseInput> exercises,
            boolean clearExisting
    ) {
        if (clearExisting) {
            exerciseRepository.deleteByTemplateId(templateId);
        }
        List<WorkoutTemplateExercise> toSave = new ArrayList<>();
        if (exercises != null) {
            int order = 0;
            for (WorkoutTemplateDtos.ExerciseInput ex : exercises) {
                if (ex == null || ex.exerciseName() == null || ex.exerciseName().isBlank()) continue;
                int sets = Math.max(1, Math.min(20, ex.targetSets()));
                int reps = Math.max(1, Math.min(100, ex.targetReps()));
                double weight = Math.max(0.0, Math.min(500.0, ex.targetWeightKg()));
                int rest = Math.max(15, Math.min(600, ex.restSeconds() > 0 ? ex.restSeconds() : 90));
                BigDecimal rpe = ex.targetRpe() != null && ex.targetRpe() >= 1.0 && ex.targetRpe() <= 10.0
                        ? BigDecimal.valueOf(ex.targetRpe()).setScale(1, RoundingMode.HALF_UP)
                        : null;

                toSave.add(new WorkoutTemplateExercise(
                        templateId,
                        ex.exerciseName().trim(),
                        sets,
                        reps,
                        BigDecimal.valueOf(weight).setScale(2, RoundingMode.HALF_UP),
                        rpe,
                        rest,
                        order++
                ));
            }
        }
        return toSave.isEmpty() ? List.of() : exerciseRepository.saveAll(toSave);
    }

    @Transactional
    public boolean deleteOwned(Long memberId, Long templateId) {
        return templateRepository.findByIdAndMemberId(templateId, memberId)
                .map(found -> {
                    templateRepository.delete(found);
                    return true;
                })
                .orElse(false);
    }

    public WorkoutTemplateDtos.ProgressionSuggestion evaluateProgression(
            WorkoutTemplateDtos.ProgressionCheckRequest req
    ) {
        if (req == null || req.currentWeightKg() <= 0 || req.targetReps() <= 0) {
            throw new IllegalArgumentException("currentWeightKg and targetReps must be positive");
        }
        double current = Math.round(req.currentWeightKg() * 10.0) / 10.0;
        Double rpe = req.actualRpe();

        if (req.completedReps() >= req.targetReps() && (rpe == null || rpe <= 7.5)) {
            double next = Math.round((current + 2.5) * 10.0) / 10.0;
            return new WorkoutTemplateDtos.ProgressionSuggestion(
                    "INCREASE",
                    next,
                    "Hoàn thành đủ rep với RPE kiểm soát tốt — gợi ý tăng +2.5 kg ở buổi tới.",
                    "Target reps met at controlled RPE — ready to increase by +2.5 kg next session."
            );
        }

        if (req.completedReps() < req.targetReps() || (rpe != null && rpe >= 9.5)) {
            double next = Math.max(0.0, Math.round((current - 2.5) * 10.0) / 10.0);
            return new WorkoutTemplateDtos.ProgressionSuggestion(
                    "DELOAD",
                    next,
                    "Chưa đạt mục tiêu rep hoặc RPE quá cao — nên giảm nhẹ 2.5 kg để giữ chuẩn kỹ thuật.",
                    "Missed target reps or RPE too high — consider a light -2.5 kg deload to protect form."
            );
        }

        return new WorkoutTemplateDtos.ProgressionSuggestion(
                "MAINTAIN",
                current,
                "Giữ nguyên mức tạ hiện tại thêm 1–2 buổi để củng cố kỹ thuật và độ ổn định.",
                "Maintain current load for 1–2 sessions to consolidate technique and stability."
        );
    }

    private WorkoutTemplateDtos.TemplateItem toTemplateItem(
            WorkoutTemplate t,
            List<WorkoutTemplateExercise> exerciseEntities
    ) {
        List<WorkoutTemplateDtos.ExerciseItem> exercises = exerciseEntities
                .stream()
                .map(e -> new WorkoutTemplateDtos.ExerciseItem(
                        e.getId(),
                        e.getExerciseName(),
                        e.getTargetSets(),
                        e.getTargetReps(),
                        e.getTargetWeightKg().doubleValue(),
                        e.getTargetRpe() != null ? e.getTargetRpe().doubleValue() : null,
                        e.getRestSeconds(),
                        e.getSortOrder()
                ))
                .toList();

        return new WorkoutTemplateDtos.TemplateItem(
                t.getId(),
                t.getName(),
                t.getSplitType(),
                t.getDescription(),
                t.getCreatedAt(),
                exercises
        );
    }
}
