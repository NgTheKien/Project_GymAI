package com.gymai.modules.video;

import com.gymai.common.ApiResponse;
import com.gymai.modules.auth.AuthenticatedUser;
import com.gymai.modules.video.VideoDtos.AnalyzeVideoRequest;
import com.gymai.modules.video.VideoDtos.VideoAnalysisResponse;
import com.gymai.modules.video.VideoService.AnalyzeVideoOutcome;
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
@RequestMapping("/api/v1/video")
public class VideoController {

    private final VideoService videoService;

    public VideoController(VideoService videoService) {
        this.videoService = videoService;
    }

    @PostMapping("/analyze")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<ApiResponse<VideoAnalysisResponse>> analyze(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @Valid @RequestBody AnalyzeVideoRequest request
    ) {
        AnalyzeVideoOutcome outcome = videoService.analyze(currentUser.id(), request);
        return ResponseEntity.ok(ApiResponse.ok(outcome.response(), outcome.message()));
    }

    @GetMapping("/analyses")
    @PreAuthorize("hasAnyRole('MEMBER','TRAINER')")
    public ResponseEntity<ApiResponse<List<VideoAnalysisResponse>>> listAnalyses(
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        List<VideoAnalysisResponse> analyses = videoService.listAnalyses(currentUser);
        return ResponseEntity.ok(ApiResponse.ok(analyses, "OK"));
    }
}
