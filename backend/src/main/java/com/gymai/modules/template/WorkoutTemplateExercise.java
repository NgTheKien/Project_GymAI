package com.gymai.modules.template;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "workout_template_exercises")
public class WorkoutTemplateExercise {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "template_id", nullable = false)
    private Long templateId;

    @Column(name = "exercise_name", nullable = false, length = 120)
    private String exerciseName;

    @Column(name = "target_sets", nullable = false)
    private int targetSets;

    @Column(name = "target_reps", nullable = false)
    private int targetReps;

    @Column(name = "target_weight_kg", nullable = false, precision = 5, scale = 2)
    private BigDecimal targetWeightKg;

    @Column(name = "target_rpe", precision = 3, scale = 1)
    private BigDecimal targetRpe;

    @Column(name = "rest_seconds", nullable = false)
    private int restSeconds;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    protected WorkoutTemplateExercise() {}

    public WorkoutTemplateExercise(
            Long templateId,
            String exerciseName,
            int targetSets,
            int targetReps,
            BigDecimal targetWeightKg,
            BigDecimal targetRpe,
            int restSeconds,
            int sortOrder
    ) {
        this.templateId = templateId;
        this.exerciseName = exerciseName;
        this.targetSets = targetSets;
        this.targetReps = targetReps;
        this.targetWeightKg = targetWeightKg;
        this.targetRpe = targetRpe;
        this.restSeconds = restSeconds;
        this.sortOrder = sortOrder;
    }

    public Long getId() { return id; }
    public Long getTemplateId() { return templateId; }
    public String getExerciseName() { return exerciseName; }
    public int getTargetSets() { return targetSets; }
    public int getTargetReps() { return targetReps; }
    public BigDecimal getTargetWeightKg() { return targetWeightKg; }
    public BigDecimal getTargetRpe() { return targetRpe; }
    public int getRestSeconds() { return restSeconds; }
    public int getSortOrder() { return sortOrder; }
}
