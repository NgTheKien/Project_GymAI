import { describe, expect, it } from "vitest";
import {
  OneEuroFilter3D,
  retargetLandmarksToPose3D,
  sampleExercisePose3D,
} from "./gymLab3dKinematics";

describe("gymLab3dKinematics", () => {
  it("samples distinct biomechanical 3D poses at top vs bottom across Squat, Bench Press, and Deadlift", () => {
    const squatTop = sampleExercisePose3D("squat", 0);
    const squatBottom = sampleExercisePose3D("squat", 0.5);
    expect(squatBottom.pelvis[1]).toBeLessThan(squatTop.pelvis[1] - 0.25);
    expect(squatBottom.lWrist[1]).toBeGreaterThan(squatBottom.pelvis[1]);

    const benchTop = sampleExercisePose3D("bench", 0);
    const benchBottom = sampleExercisePose3D("bench", 0.5);
    expect(benchBottom.lWrist[1]).toBeLessThan(benchTop.lWrist[1] - 0.3);

    const dlTop = sampleExercisePose3D("deadlift", 0);
    const dlBottom = sampleExercisePose3D("deadlift", 0.5);
    expect(dlBottom.lWrist[1]).toBeLessThan(0.35);
    expect(dlTop.lWrist[1]).toBeGreaterThan(0.65);
  });

  it("smooths 3D jitter with OneEuroFilter3D and retargets MediaPipe landmarks cleanly", () => {
    const filter = new OneEuroFilter3D(1.5, 0.04, 1.0);
    const p0 = filter.filter([0, 1, 0], 1 / 60);
    const p1 = filter.filter([0.2, 1.2, 0], 1 / 60);
    expect(p0).toEqual([0, 1, 0]);
    expect(p1[0]).toBeGreaterThan(0);
    expect(p1[0]).toBeLessThan(0.2);

    const landmarks = Array.from({ length: 33 }, (_, i) => ({
      index: i,
      x: 0.5 + (i % 2 === 0 ? 0.1 : -0.1),
      y: i >= 27 ? 0.92 : i >= 23 ? 0.55 : 0.28,
      z: 0,
      visibility: 0.95,
    }));
    const pose = retargetLandmarksToPose3D(landmarks, "squat", 0.5);
    expect(pose.lAnkle[1]).toBeGreaterThanOrEqual(0.05);
    expect(pose.neck[1]).toBeGreaterThan(pose.pelvis[1]);
  });
});
