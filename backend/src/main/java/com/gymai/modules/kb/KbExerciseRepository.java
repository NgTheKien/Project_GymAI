package com.gymai.modules.kb;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface KbExerciseRepository extends JpaRepository<KbExercise, String> {

    List<KbExercise> findByActiveTrue();
}
