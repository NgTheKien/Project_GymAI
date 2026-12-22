package com.gymai.modules.admin;

import com.gymai.common.ApiResponse;
import com.gymai.modules.admin.AdminDtos.AdminDashboardResponse;
import com.gymai.modules.admin.AdminDtos.AdminUserSummary;
import com.gymai.modules.admin.AdminDtos.AdminVideoEvalItem;
import com.gymai.modules.admin.AdminDtos.AssignTrainerRequest;
import com.gymai.modules.admin.AdminDtos.AssignmentResponse;
import com.gymai.modules.admin.AdminDtos.BulkTransferTrainerRequest;
import com.gymai.modules.admin.AdminDtos.BulkTransferTrainerResponse;
import com.gymai.modules.admin.AdminDtos.UpdateEvalSetRequest;
import com.gymai.modules.admin.AdminDtos.UpdateUserStatusRequest;
import com.gymai.modules.auth.AuthenticatedUser;
import com.gymai.modules.user.AuditLog;
import com.gymai.modules.user.Role;
import com.gymai.modules.user.UserStatus;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<AdminUserSummary>>> listUsers(
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) UserStatus status
    ) {
        return ResponseEntity.ok(ApiResponse.ok(adminService.listUsers(role, status)));
    }

    @PatchMapping("/users/{id}/status")
    public ResponseEntity<ApiResponse<AdminUserSummary>> updateUserStatus(
            @AuthenticationPrincipal AuthenticatedUser currentAdmin,
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserStatusRequest request
    ) {
        AdminUserSummary updated = adminService.updateUserStatus(currentAdmin.id(), id, request.status());
        return ResponseEntity.ok(ApiResponse.ok(updated, "MSG-01: Đã lưu dữ liệu thành công!"));
    }

    @PostMapping("/assignments")
    public ResponseEntity<ApiResponse<AssignmentResponse>> assignTrainer(
            @AuthenticationPrincipal AuthenticatedUser currentAdmin,
            @Valid @RequestBody AssignTrainerRequest request
    ) {
        AssignmentResponse response = adminService.assignTrainer(currentAdmin.id(), request);
        return ResponseEntity.ok(ApiResponse.ok(response, "MSG-01: Đã lưu dữ liệu thành công!"));
    }

    @PostMapping("/trainers/{id}/transfer-members")
    public ResponseEntity<ApiResponse<BulkTransferTrainerResponse>> transferTrainerMembers(
            @AuthenticationPrincipal AuthenticatedUser currentAdmin,
            @PathVariable Long id,
            @Valid @RequestBody BulkTransferTrainerRequest request
    ) {
        BulkTransferTrainerResponse response = adminService.transferTrainerMembers(currentAdmin.id(), id, request);
        return ResponseEntity.ok(ApiResponse.ok(response, "MSG-01: Đã chuyển hội viên sang PT mới thành công!"));
    }

    @PatchMapping("/videos/{id}/eval-set")
    public ResponseEntity<ApiResponse<AdminVideoEvalItem>> updateVideoEvalSet(
            @AuthenticationPrincipal AuthenticatedUser currentAdmin,
            @PathVariable Long id,
            @Valid @RequestBody UpdateEvalSetRequest request
    ) {
        AdminVideoEvalItem updated = adminService.toggleVideoEvalSet(
                currentAdmin.id(), id, Boolean.TRUE.equals(request.inEvalSet())
        );
        return ResponseEntity.ok(ApiResponse.ok(updated, "MSG-01: Đã cập nhật tập đánh giá AI!"));
    }

    @GetMapping("/audit-logs")
    public ResponseEntity<ApiResponse<List<AuditLog>>> listAuditLogs() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.listAuditLogs()));
    }

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<AdminDashboardResponse>> getDashboard() {
        return ResponseEntity.ok(ApiResponse.ok(adminService.getDashboard()));
    }
}
