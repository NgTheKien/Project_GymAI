package com.gymai.modules.kb;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface KbFaultRepository extends JpaRepository<KbFault, Long> {

    List<KbFault> findByPatternCode(String patternCode);
}
