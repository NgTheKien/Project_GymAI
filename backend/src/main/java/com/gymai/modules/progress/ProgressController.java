package com.gymai.modules.progress;

import com.gymai.common.ApiResponse;
import com.gymai.modules.auth.AuthenticatedUser;
import com.gymai.modules.progress.ProgressDtos.OneRmProgressResponse;
import com.gymai.modules.progress.ProgressDtos.ProgressAlertDto;
import com.gymai.modules.video.ExerciseType;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
@PreAuthorize("hasRole('MEMBER')")
public class ProgressController {

    private final ProgressService progressService;

    public ProgressController(ProgressService progressService) {
        this.progressService = progressService;
    }

    @GetMapping("/progress/1rm")
    public ResponseEntity<ApiResponse<OneRmProgressResponse>> getOneRmProgress(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @RequestParam(required = false) ExerciseType exercise
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                progressService.getOneRmProgress(currentUser.id(), exercise)
        ));
    }

    @GetMapping("/alerts")
    public ResponseEntity<ApiResponse<List<ProgressAlertDto>>> listAlerts(
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                progressService.evaluateAndListAlerts(currentUser.id())
        ));
    }

    @PatchMapping("/alerts/{id}/read")
    public ResponseEntity<ApiResponse<ProgressAlertDto>> markRead(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                progressService.markAlertRead(currentUser.id(), id),
                "Đã đánh dấu đã đọc."
        ));
    }

    @PatchMapping("/alerts/read-all")
    public ResponseEntity<ApiResponse<List<ProgressAlertDto>>> markAllRead(
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                progressService.markAllAlertsRead(currentUser.id()),
                "Đã đánh dấu tất cả cảnh báo là đã đọc."
        ));
    }
}
