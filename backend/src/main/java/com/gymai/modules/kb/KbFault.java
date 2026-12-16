package com.gymai.modules.kb;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/**
 * Tri thức về một loại lỗi trong một nhóm chuyển động: tên lỗi, lý do sinh cơ học, cách sửa, nguồn.
 * error_type: SHALLOW_DEPTH, KNEE_VALGUS, BACK_ROUNDING, ASYMMETRY, SLOW_TEMPO.
 */
@Entity
@Table(name = "kb_faults")
public class KbFault {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "pattern_code", nullable = false)
    private String patternCode;

    @Column(name = "error_type", nullable = false)
    private String errorType;

    @Column(name = "name_vi", nullable = false)
    private String nameVi;

    @Column(name = "why_vi", nullable = false, columnDefinition = "text")
    private String whyVi;

    @Column(name = "fix_vi", nullable = false, columnDefinition = "text")
    private String fixVi;

    @Column(name = "source_code", nullable = false)
    private String sourceCode;

    protected KbFault() {
    }

    public Long getId() {
        return id;
    }

    public String getPatternCode() {
        return patternCode;
    }

    public String getErrorType() {
        return errorType;
    }

    public String getNameVi() {
        return nameVi;
    }

    public String getWhyVi() {
        return whyVi;
    }

    public String getFixVi() {
        return fixVi;
    }

    public String getSourceCode() {
        return sourceCode;
    }
}
