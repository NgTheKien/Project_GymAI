package com.gymai.modules.posture;

import com.gymai.common.ApiResponse;
import com.gymai.modules.auth.AuthenticatedUser;
import com.gymai.modules.posture.PostureDtos.AnalyzePostureRequest;
import com.gymai.modules.posture.PostureDtos.PostureAnalysisResponse;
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
@RequestMapping("/api/v1/posture")
public class PostureController {

    private final PostureService postureService;

    public PostureController(PostureService postureService) {
        this.postureService = postureService;
    }

    @PostMapping("/analyze")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<ApiResponse<PostureAnalysisResponse>> analyze(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @Valid @RequestBody AnalyzePostureRequest request
    ) {
        PostureAnalysisResponse response = postureService.analyze(currentUser.id(), request);
        return ResponseEntity.ok(ApiResponse.ok(response, "MSG-01: Đã lưu dữ liệu thành công!"));
    }

    @GetMapping("/analyses")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<ApiResponse<List<PostureAnalysisResponse>>> listHistory(
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(ApiResponse.ok(postureService.listHistory(currentUser.id())));
    }
}
