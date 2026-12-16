package com.gymai.modules.kb;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "kb_movement_patterns")
public class KbMovementPattern {

    @Id
    @Column(name = "code", nullable = false)
    private String code;

    @Column(name = "name_vi", nullable = false)
    private String nameVi;

    @Column(name = "description_vi", nullable = false, columnDefinition = "text")
    private String descriptionVi;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    protected KbMovementPattern() {
    }

    public String getCode() {
        return code;
    }

    public String getNameVi() {
        return nameVi;
    }

    public String getDescriptionVi() {
        return descriptionVi;
    }

    public int getSortOrder() {
        return sortOrder;
    }
}
