package com.gymai.modules.kb;

import com.gymai.common.ApiResponse;
import com.gymai.modules.kb.KbDtos.KbExerciseDto;
import com.gymai.modules.kb.KbDtos.KbPatternDto;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/kb")
public class KbController {

    private final KbService kbService;

    public KbController(KbService kbService) {
        this.kbService = kbService;
    }

    @GetMapping("/exercises")
    @PreAuthorize("hasAnyRole('MEMBER','TRAINER','ADMIN')")
    public ResponseEntity<ApiResponse<List<KbExerciseDto>>> listExercises(
            @RequestParam(name = "pattern", required = false) String pattern
    ) {
        return ResponseEntity.ok(ApiResponse.ok(kbService.listExercises(pattern), "OK"));
    }

    @GetMapping("/exercises/{code}")
    @PreAuthorize("hasAnyRole('MEMBER','TRAINER','ADMIN')")
    public ResponseEntity<ApiResponse<KbExerciseDto>> getExercise(@PathVariable("code") String code) {
        return ResponseEntity.ok(ApiResponse.ok(kbService.getExercise(code), "OK"));
    }

    @GetMapping("/patterns")
    @PreAuthorize("hasAnyRole('MEMBER','TRAINER','ADMIN')")
    public ResponseEntity<ApiResponse<List<KbPatternDto>>> listPatterns() {
        return ResponseEntity.ok(ApiResponse.ok(kbService.listPatterns(), "OK"));
    }
}
