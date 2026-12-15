package com.gymai.modules.workout;

import com.gymai.common.ApiResponse;
import com.gymai.modules.auth.AuthenticatedUser;
import com.gymai.modules.workout.WorkoutDtos.ParseWorkoutRequest;
import com.gymai.modules.workout.WorkoutDtos.ParseWorkoutResponse;
import com.gymai.modules.workout.WorkoutDtos.SaveWorkoutRequest;
import com.gymai.modules.workout.WorkoutDtos.WorkoutSessionResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/workouts")
@PreAuthorize("hasRole('MEMBER')")
public class WorkoutController {

    private final WorkoutService workoutService;

    public WorkoutController(WorkoutService workoutService) {
        this.workoutService = workoutService;
    }

    @PostMapping("/parse")
    public ResponseEntity<ApiResponse<ParseWorkoutResponse>> parse(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @Valid @RequestBody ParseWorkoutRequest request
    ) {
        ParseWorkoutResponse parsed = workoutService.parse(currentUser.id(), request);
        String msg = "PARSE_FAILED".equals(parsed.status())
                ? "Không thể tự động tách thông số sau 2 lần thử. Vui lòng nhập thủ công."
                : "Đã tách thông số buổi tập thành công.";
        return ResponseEntity.ok(ApiResponse.ok(parsed, msg));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<WorkoutSessionResponse>> create(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @Valid @RequestBody SaveWorkoutRequest request
    ) {
        WorkoutSessionResponse created = workoutService.createWorkout(currentUser.id(), request);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "MSG-01: Đã lưu dữ liệu thành công!"));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<WorkoutSessionResponse>>> listMine(
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(ApiResponse.ok(workoutService.listMyWorkouts(currentUser.id())));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<WorkoutSessionResponse>> getOne(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(workoutService.getWorkout(currentUser.id(), id)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<WorkoutSessionResponse>> update(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long id,
            @Valid @RequestBody SaveWorkoutRequest request
    ) {
        WorkoutSessionResponse updated = workoutService.updateWorkout(currentUser.id(), id, request);
        return ResponseEntity.ok(ApiResponse.ok(updated, "MSG-01: Đã lưu dữ liệu thành công!"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(
            @AuthenticationPrincipal AuthenticatedUser currentUser,
            @PathVariable Long id
    ) {
        workoutService.deleteWorkout(currentUser.id(), id);
        return ResponseEntity.ok(ApiResponse.ok(null, "Đã xóa buổi tập."));
    }
}
