package com.gymai.modules.kb;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "kb_exercises")
public class KbExercise {

    @Id
    @Column(name = "code", nullable = false)
    private String code;

    @Column(name = "name_vi", nullable = false)
    private String nameVi;

    @Column(name = "name_en", nullable = false)
    private String nameEn;

    @Column(name = "pattern_code", nullable = false)
    private String patternCode;

    @Column(name = "equipment", nullable = false)
    private String equipment;

    @Column(name = "primary_joint", nullable = false)
    private String primaryJoint;

    @Column(name = "rep_peak", nullable = false)
    private String repPeak;

    @Column(name = "target_angle_deg", nullable = false)
    private Double targetAngleDeg;

    @Column(name = "min_rom_deg", nullable = false)
    private Double minRomDeg;

    @Column(name = "torso_lean_max_deg")
    private Double torsoLeanMaxDeg;

    @Column(name = "check_knee_valgus", nullable = false)
    private boolean checkKneeValgus;

    @Column(name = "check_asymmetry", nullable = false)
    private boolean checkAsymmetry;

    @Column(name = "asymmetry_max_diff_deg", nullable = false)
    private Double asymmetryMaxDiffDeg;

    @Column(name = "slow_rep_ms", nullable = false)
    private Integer slowRepMs;

    @Column(name = "camera_view", nullable = false)
    private String cameraView;

    @Column(name = "primary_muscles_vi", nullable = false)
    private String primaryMusclesVi;

    @Column(name = "cues_vi", nullable = false, columnDefinition = "text")
    private String cuesVi;

    @Column(name = "steps_vi", columnDefinition = "text")
    private String stepsVi;

    @Column(name = "common_mistakes_vi", columnDefinition = "text")
    private String commonMistakesVi;

    @Column(name = "safety_notes_vi", columnDefinition = "text")
    private String safetyNotesVi;

    @Column(name = "img_dir")
    private String imgDir;

    @Column(name = "gif_file")
    private String gifFile;

    @Column(name = "technique_source_code", nullable = false)
    private String techniqueSourceCode;

    @Column(name = "threshold_source_code", nullable = false)
    private String thresholdSourceCode;

    @Column(name = "active", nullable = false)
    private boolean active;

    protected KbExercise() {
    }

    public String getCode() { return code; }
    public String getNameVi() { return nameVi; }
    public String getNameEn() { return nameEn; }
    public String getPatternCode() { return patternCode; }
    public String getEquipment() { return equipment; }
    public String getPrimaryJoint() { return primaryJoint; }
    public String getRepPeak() { return repPeak; }
    public Double getTargetAngleDeg() { return targetAngleDeg; }
    public Double getMinRomDeg() { return minRomDeg; }
    public Double getTorsoLeanMaxDeg() { return torsoLeanMaxDeg; }
    public boolean isCheckKneeValgus() { return checkKneeValgus; }
    public boolean isCheckAsymmetry() { return checkAsymmetry; }
    public Double getAsymmetryMaxDiffDeg() { return asymmetryMaxDiffDeg; }
    public Integer getSlowRepMs() { return slowRepMs; }
    public String getCameraView() { return cameraView; }
    public String getPrimaryMusclesVi() { return primaryMusclesVi; }
    public String getCuesVi() { return cuesVi; }
    public String getStepsVi() { return stepsVi; }
    public String getCommonMistakesVi() { return commonMistakesVi; }
    public String getSafetyNotesVi() { return safetyNotesVi; }
    public String getImgDir() { return imgDir; }
    public String getGifFile() { return gifFile; }
    public String getTechniqueSourceCode() { return techniqueSourceCode; }
    public String getThresholdSourceCode() { return thresholdSourceCode; }
    public boolean isActive() { return active; }

    public void updateThresholds(Double targetAngleDeg, Double minRomDeg, Double torsoLeanMaxDeg) {
        if (targetAngleDeg != null && targetAngleDeg >= 10.0 && targetAngleDeg <= 180.0) {
            this.targetAngleDeg = targetAngleDeg;
        }
        if (minRomDeg != null && minRomDeg >= 5.0 && minRomDeg <= 180.0) {
            this.minRomDeg = minRomDeg;
        }
        if (torsoLeanMaxDeg != null && torsoLeanMaxDeg >= 5.0 && torsoLeanMaxDeg <= 90.0) {
            this.torsoLeanMaxDeg = torsoLeanMaxDeg;
        }
    }
}
