import { describe, expect, it } from "vitest";
import { retargetLandmarksToPose3D } from "../../shared/components/gymLab3dKinematics";
import { resolveWorkoutVideoUrl } from "./workoutVideoCatalog";

describe("workoutVideoCatalog & 3D floor-grounding", () => {
  it("resolves CC0 namnq/workout-free-videos URLs for Big-3 and KB exercises", () => {
    expect(resolveWorkoutVideoUrl("BARBELL_BACK_SQUAT", "SQUAT")).toContain("barbell-back-squat.mp4");
    expect(resolveWorkoutVideoUrl(undefined, "BENCH_PRESS")).toContain("close-grip-bench-press.mp4");
    expect(resolveWorkoutVideoUrl(undefined, "DEADLIFT")).toContain("stiff-leg-deadlift.mp4");
    expect(resolveWorkoutVideoUrl("DUMBBELL_BENCH_PRESS", "BENCH_PRESS")).toContain("dumbbell-bench-press.mp4");
  });

  it("grounds lowest ankle near y=0.07 when retargeting 2D normalized keypoints", () => {
    const pose = retargetLandmarksToPose3D(
      [
        { index: 0, x: 0.5, y: 0.15, z: 0, visibility: 1 },
        { index: 11, x: 0.45, y: 0.3, z: 0, visibility: 1 },
        { index: 12, x: 0.55, y: 0.3, z: 0, visibility: 1 },
        { index: 23, x: 0.46, y: 0.55, z: 0, visibility: 1 },
        { index: 24, x: 0.54, y: 0.55, z: 0, visibility: 1 },
        { index: 25, x: 0.46, y: 0.72, z: 0, visibility: 1 },
        { index: 26, x: 0.54, y: 0.72, z: 0, visibility: 1 },
        { index: 27, x: 0.46, y: 0.85, z: 0, visibility: 1 },
        { index: 28, x: 0.54, y: 0.85, z: 0, visibility: 1 },
      ],
      "squat",
      0.5
    );
    expect(Math.min(pose.lAnkle[1], pose.rAnkle[1])).toBeCloseTo(0.07, 2);
  });
});
