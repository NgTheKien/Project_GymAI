package com.gymai.modules.pt;

import com.gymai.common.ApiResponse;
import com.gymai.modules.auth.AuthenticatedUser;
import com.gymai.modules.pt.PtDtos.AssignedMemberSummary;
import com.gymai.modules.pt.PtDtos.PtVideoReviewItem;
import com.gymai.modules.pt.PtDtos.SubmitPtReviewRequest;
import com.gymai.modules.video.ReviewStatus;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/pt")
@PreAuthorize("hasRole('TRAINER')")
public class PtController {

    private final PtService ptService;

    public PtController(PtService ptService) {
        this.ptService = ptService;
    }

    @GetMapping("/members")
    public ResponseEntity<ApiResponse<List<AssignedMemberSummary>>> listMembers(
            @AuthenticationPrincipal AuthenticatedUser currentTrainer
    ) {
        return ResponseEntity.ok(ApiResponse.ok(ptService.listAssignedMembers(currentTrainer.id())));
    }

    @GetMapping("/reviews")
    public ResponseEntity<ApiResponse<List<PtVideoReviewItem>>> listReviews(
            @AuthenticationPrincipal AuthenticatedUser currentTrainer,
            @RequestParam(required = false) ReviewStatus status
    ) {
        return ResponseEntity.ok(ApiResponse.ok(ptService.listReviewQueue(currentTrainer.id(), status)));
    }

    @PatchMapping("/reviews/{id}")
    public ResponseEntity<ApiResponse<PtVideoReviewItem>> reviewVideo(
            @AuthenticationPrincipal AuthenticatedUser currentTrainer,
            @PathVariable Long id,
            @Valid @RequestBody SubmitPtReviewRequest request
    ) {
        PtVideoReviewItem updated = ptService.reviewVideo(currentTrainer.id(), id, request);
        return ResponseEntity.ok(ApiResponse.ok(updated, "MSG-01: Đã cập nhật kết quả duyệt bài!"));
    }
}
