package com.gymai.modules.eval;

import com.gymai.common.ApiResponse;
import com.gymai.modules.auth.AuthenticatedUser;
import com.gymai.modules.eval.EvalDtos.BlindEvalTaskDto;
import com.gymai.modules.eval.EvalDtos.MyLabelEntry;
import com.gymai.modules.eval.EvalDtos.SubmitVideoLabelsRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/eval")
@PreAuthorize("hasRole('TRAINER')")
public class EvalController {

    private final EvalService evalService;

    public EvalController(EvalService evalService) {
        this.evalService = evalService;
    }

    @GetMapping("/tasks")
    public ResponseEntity<ApiResponse<List<BlindEvalTaskDto>>> listTasks(
            @AuthenticationPrincipal AuthenticatedUser currentTrainer
    ) {
        return ResponseEntity.ok(ApiResponse.ok(evalService.listBlindEvalTasks(currentTrainer.id())));
    }

    @PostMapping("/labels")
    public ResponseEntity<ApiResponse<List<MyLabelEntry>>> submitLabels(
            @AuthenticationPrincipal AuthenticatedUser currentTrainer,
            @Valid @RequestBody SubmitVideoLabelsRequest request
    ) {
        List<MyLabelEntry> saved = evalService.submitLabels(currentTrainer.id(), request);
        return ResponseEntity.ok(ApiResponse.ok(saved, "MSG-01: Đã lưu nhãn đánh giá ẩn danh!"));
    }
}
