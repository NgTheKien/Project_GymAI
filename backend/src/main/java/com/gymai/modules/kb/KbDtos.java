package com.gymai.modules.kb;

import com.gymai.modules.video.ExerciseType;
import java.util.List;
import java.util.Map;

public final class KbDtos {

    private KbDtos() {
    }

    public record KbSourceDto(String code, String title, String publisher, String url) {
    }

    public record KbFaultDto(
            String errorType,
            String nameVi,
            String whyVi,
            String fixVi,
            KbSourceDto source
    ) {
    }

    public record KbPatternDto(
            String code,
            String nameVi,
            String descriptionVi,
            int exerciseCount,
            List<KbFaultDto> faults
    ) {
    }

    public record KbExerciseDto(
            String code,
            String nameVi,
            String nameEn,
            String patternCode,
            String patternNameVi,
            String equipment,
            String primaryJoint,
            String primaryJointVi,
            String repPeak,
            double targetAngleDeg,
            Double torsoLeanMaxDeg,
            boolean checkKneeValgus,
            boolean checkAsymmetry,
            int slowRepMs,
            String cameraView,
            ExerciseType replayProfile,
            String primaryMusclesVi,
            String cuesVi,
            String stepsVi,
            String commonMistakesVi,
            String safetyNotesVi,
            String imgDir,
            String gifFile,
            KbSourceDto techniqueSource,
            KbSourceDto thresholdSource
    ) {
    }

    public record FaultKnowledge(String errorType, String nameVi, String whyVi, String fixVi) {
    }

    public record KbRuleProfile(
            String exerciseCode,
            String exerciseNameVi,
            KbJoint joint,
            KbRepPeak repPeak,
            double targetAngleDeg,
            double minRomDeg,
            Double torsoLeanMaxDeg,
            boolean checkKneeValgus,
            boolean checkAsymmetry,
            double asymmetryMaxDiffDeg,
            int slowRepMs,
            Map<String, FaultKnowledge> faultsByErrorType
    ) {
        public ExerciseType replayProfile() {
            return joint.replayProfile();
        }
    }

    public record VideoKnowledgeContext(
            String exerciseNameVi,
            String patternNameVi,
            String primaryMusclesVi,
            String cuesVi,
            String stepsVi,
            String commonMistakesVi,
            String safetyNotesVi,
            Map<String, FaultKnowledge> faultsByErrorType,
            List<String> sourceTitles
    ) {
    }

    public record KbRuleBundle(KbRuleProfile profile, VideoKnowledgeContext knowledge) {
    }
}
