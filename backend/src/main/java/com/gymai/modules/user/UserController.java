package com.gymai.modules.user;

import com.gymai.common.ApiResponse;
import com.gymai.modules.auth.AuthenticatedUser;
import com.gymai.modules.user.UserDtos.UpdateMemberProfileRequest;
import com.gymai.modules.user.UserDtos.UserMeResponse;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserMeResponse>> getMe(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        return ResponseEntity.ok(ApiResponse.ok(userService.getCurrentUser(currentUser.id())));
    }

    @PatchMapping("/me")
    @PreAuthorize("hasRole('MEMBER')")
    public ResponseEntity<ApiResponse<UserMeResponse>> updateMe(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @Valid @RequestBody UpdateMemberProfileRequest request
    ) {
        UserMeResponse updated = userService.updateMemberProfile(currentUser.id(), request);
        return ResponseEntity.ok(ApiResponse.ok(updated, "MSG-01: Đã lưu dữ liệu thành công!"));
    }
}
