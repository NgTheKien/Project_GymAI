package com.gymai.modules.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "trainer_profiles")
public class TrainerProfile {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "specialty", length = 100)
    private String specialty;

    @Column(name = "bio", columnDefinition = "TEXT")
    private String bio;

    public TrainerProfile() {
    }

    public TrainerProfile(Long userId) {
        this.userId = userId;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getSpecialty() {
        return specialty;
    }

    public void setSpecialty(String specialty) {
        this.specialty = specialty;
    }

    public String getBio() {
        return bio;
    }

    public void setBio(String bio) {
        this.bio = bio;
    }
}
