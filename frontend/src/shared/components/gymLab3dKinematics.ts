export type StudioExercise = "squat" | "bench" | "deadlift";

export type Vec3 = [number, number, number];

export interface WorldLandmark {
  index?: number;
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface Pose3D {
  head: Vec3;
  neck: Vec3;
  lShoulder: Vec3;
  rShoulder: Vec3;
  lElbow: Vec3;
  rElbow: Vec3;
  lWrist: Vec3;
  rWrist: Vec3;
  spineMid: Vec3;
  pelvis: Vec3;
  lHip: Vec3;
  rHip: Vec3;
  lKnee: Vec3;
  rKnee: Vec3;
  lAnkle: Vec3;
  rAnkle: Vec3;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpVec3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/** Smooth One-Euro Filter for 3D landmark jitter suppression */
export class OneEuroFilter3D {
  private prevX: Vec3 | null = null;
  private prevDx: Vec3 = [0, 0, 0];
  private readonly minCutoff: number;
  private readonly beta: number;
  private readonly dCutoff: number;

  constructor(minCutoff = 1.6, beta = 0.04, dCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
  }

  private alpha(cutoff: number, dt: number): number {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / Math.max(dt, 1e-4));
  }

  filter(raw: Vec3, dt = 1 / 60): Vec3 {
    if (!this.prevX) {
      this.prevX = [...raw];
      return [...raw];
    }
    const safeDt = Math.max(dt, 1e-3);
    const aD = this.alpha(this.dCutoff, safeDt);
    const out: Vec3 = [0, 0, 0];
    for (let i = 0; i < 3; i++) {
      const dx = (raw[i] - this.prevX[i]) / safeDt;
      const edx = aD * dx + (1 - aD) * this.prevDx[i];
      this.prevDx[i] = edx;
      const cutoff = this.minCutoff + this.beta * Math.abs(edx);
      const a = this.alpha(cutoff, safeDt);
      out[i] = a * raw[i] + (1 - a) * this.prevX[i];
    }
    this.prevX = out;
    return out;
  }

  reset(): void {
    this.prevX = null;
    this.prevDx = [0, 0, 0];
  }
}

/** Enforce anatomical joint angle / floor constraints on a 3D pose */
export function applyJointConstraints(pose: Pose3D): Pose3D {
  const clampFloor = (v: Vec3, minY = 0.05): Vec3 => [v[0], Math.max(minY, v[1]), v[2]];
  const lAnkle = clampFloor(pose.lAnkle, 0.05);
  const rAnkle = clampFloor(pose.rAnkle, 0.05);
  const lKnee = clampFloor(pose.lKnee, 0.24);
  const rKnee = clampFloor(pose.rKnee, 0.24);
  const pelvis = clampFloor(pose.pelvis, 0.36);

  // Constrain knee valgus inward collapse to realistic biomechanical bounds
  const constrainedLKnee: Vec3 = [clamp(lKnee[0], -0.45, -0.05), lKnee[1], lKnee[2]];
  const constrainedRKnee: Vec3 = [clamp(rKnee[0], 0.05, 0.45), rKnee[1], rKnee[2]];

  return {
    ...pose,
    lAnkle,
    rAnkle,
    lKnee: constrainedLKnee,
    rKnee: constrainedRKnee,
    pelvis,
    lHip: clampFloor(pose.lHip, 0.36),
    rHip: clampFloor(pose.rHip, 0.36),
    lWrist: clampFloor(pose.lWrist, 0.16),
    rWrist: clampFloor(pose.rWrist, 0.16),
  };
}

/**
 * Sample realistic 60fps biomechanical 3D keyframes for Squat, Bench Press, and Deadlift.
 * `repPhase01` in [0..1]: 0 = top/start, 0.5 = bottom/peak fault window, 1 = lockout.
 */
export function sampleExercisePose3D(exercise: StudioExercise, repPhase01: number): Pose3D {
  const p = clamp(repPhase01, 0, 1);
  // Smooth sinusoidal rep curve: 0 at start/end, 1 at bottom peak (0.5)
  const depth = Math.sin(p * Math.PI);

  if (exercise === "squat") {
    const hipY = lerp(0.95, 0.58, depth);
    const hipZ = lerp(0.0, -0.26, depth);
    const kneeY = lerp(0.51, 0.47, depth);
    const kneeZ = lerp(0.02, 0.24, depth);
    // Subtle inward knee valgus collapse near bottom of squat
    const valgus = depth > 0.55 ? (depth - 0.55) * 0.14 : 0;
    const torsoLeanZ = lerp(0.0, 0.15, depth);
    const shoulderY = hipY + lerp(0.49, 0.41, depth);
    const shoulderZ = hipZ + torsoLeanZ;
    const barY = shoulderY + 0.05;
    const barZ = shoulderZ - 0.05;

    return applyJointConstraints({
      head: [0, shoulderY + 0.22, shoulderZ + 0.05],
      neck: [0, shoulderY + 0.06, shoulderZ + 0.01],
      lShoulder: [-0.21, shoulderY, shoulderZ],
      rShoulder: [0.21, shoulderY, shoulderZ],
      lElbow: [-0.34, shoulderY - 0.2, shoulderZ - 0.12],
      rElbow: [0.34, shoulderY - 0.2, shoulderZ - 0.12],
      lWrist: [-0.38, barY, barZ],
      rWrist: [0.38, barY, barZ],
      spineMid: [0, (hipY + shoulderY) / 2, (hipZ + shoulderZ) / 2 - 0.02],
      pelvis: [0, hipY, hipZ],
      lHip: [-0.14, hipY, hipZ],
      rHip: [0.14, hipY, hipZ],
      lKnee: [-0.22 + valgus, kneeY, kneeZ],
      rKnee: [0.22 - valgus, kneeY, kneeZ],
      lAnkle: [-0.21, 0.07, 0.0],
      rAnkle: [0.21, 0.07, 0.0],
    });
  }

  if (exercise === "bench") {
    // Lifter lying supine on bench (bench top y = 0.46), head at -Z, legs at +Z
    const benchY = 0.52;
    const barY = lerp(1.06, 0.65, depth);
    const barZ = lerp(-0.18, -0.06, depth);
    const elbowFlare = lerp(0.32, 0.46, depth);
    const elbowY = lerp(0.76, 0.43, depth);

    return {
      head: [0, benchY + 0.08, -0.56],
      neck: [0, benchY + 0.04, -0.4],
      lShoulder: [-0.21, benchY + 0.03, -0.26],
      rShoulder: [0.21, benchY + 0.03, -0.26],
      lElbow: [-elbowFlare, elbowY, -0.15],
      rElbow: [elbowFlare, elbowY, -0.15],
      lWrist: [-0.39, barY, barZ],
      rWrist: [0.39, barY, barZ],
      spineMid: [0, benchY + 0.04, -0.02],
      pelvis: [0, benchY, 0.22],
      lHip: [-0.14, benchY, 0.22],
      rHip: [0.14, benchY, 0.22],
      lKnee: [-0.22, 0.45, 0.62],
      rKnee: [0.22, 0.45, 0.62],
      lAnkle: [-0.22, 0.07, 0.56],
      rAnkle: [0.22, 0.07, 0.56],
    };
  }

  // DEADLIFT: depth=1 = bottom bar on floor (y = 0.225), depth=0 = standing lockout
  const barY = lerp(0.74, 0.23, depth);
  const barZ = lerp(0.14, 0.18, depth);
  const hipY = lerp(0.95, 0.72, depth);
  const hipZ = lerp(0.0, -0.34, depth);
  const kneeY = lerp(0.51, 0.48, depth);
  const kneeZ = lerp(0.02, 0.14, depth);
  const shoulderY = lerp(1.42, 0.94, depth);
  const shoulderZ = lerp(0.01, 0.16, depth);
  // Subtle lumbar rounding bulge near floor pull
  const lumbarFlex = depth > 0.6 ? (depth - 0.6) * 0.1 : 0;

  return applyJointConstraints({
    head: [0, shoulderY + lerp(0.22, 0.12, depth), shoulderZ + lerp(0.02, 0.16, depth)],
    neck: [0, shoulderY + 0.05, shoulderZ + 0.04],
    lShoulder: [-0.21, shoulderY, shoulderZ],
    rShoulder: [0.21, shoulderY, shoulderZ],
    lElbow: [-0.25, (shoulderY + barY) / 2, (shoulderZ + barZ) / 2],
    rElbow: [0.25, (shoulderY + barY) / 2, (shoulderZ + barZ) / 2],
    lWrist: [-0.28, barY, barZ],
    rWrist: [0.28, barY, barZ],
    spineMid: [0, (hipY + shoulderY) / 2 + lumbarFlex, (hipZ + shoulderZ) / 2 - lumbarFlex * 0.7],
    pelvis: [0, hipY, hipZ],
    lHip: [-0.14, hipY, hipZ],
    rHip: [0.14, hipY, hipZ],
    lKnee: [-0.17, kneeY, kneeZ],
    rKnee: [0.17, kneeY, kneeZ],
    lAnkle: [-0.16, 0.07, 0.0],
    rAnkle: [0.16, 0.07, 0.0],
  });
}

/**
 * Retarget MediaPipe 33 poseWorldLandmarks (or 2D normalized keypoints) into a constrained 3D pose.
 */
export function retargetLandmarksToPose3D(
  landmarks: WorldLandmark[] | undefined,
  fallbackExercise: StudioExercise = "squat",
  fallbackPhase = 0.5
): Pose3D {
  if (!landmarks || landmarks.length < 12) {
    return sampleExercisePose3D(fallbackExercise, fallbackPhase);
  }
  const byIdx = new Map<number, WorldLandmark>();
  landmarks.forEach((lm, i) => {
    byIdx.set(lm.index ?? i, lm);
  });

  // Detect whether coordinates are 2D normalized [0..1] vs MediaPipe world meters [-1..1]
  const sampleAnkle = byIdx.get(27) ?? byIdx.get(28);
  const sampleShoulder = byIdx.get(11) ?? byIdx.get(12);
  if (!sampleAnkle || !sampleShoulder) {
    return sampleExercisePose3D(fallbackExercise, fallbackPhase);
  }
  const isNormalized2D =
    sampleAnkle.x >= 0 &&
    sampleAnkle.x <= 1.2 &&
    sampleAnkle.y >= 0 &&
    sampleAnkle.y <= 1.2 &&
    sampleShoulder.y >= 0 &&
    sampleShoulder.y <= 1.2;

  const base = sampleExercisePose3D(fallbackExercise, fallbackPhase);

  const toVec = (idx: number, fb: Vec3): Vec3 => {
    const lm = byIdx.get(idx);
    if (!lm || (lm.visibility ?? 1) < 0.2) return fb;
    if (isNormalized2D) {
      const zVal = Math.abs(lm.z ?? 0) > 0.01 ? (lm.z ?? 0) * -0.9 : fb[2];
      return [
        (lm.x - 0.5) * 1.4,
        Math.max(0.06, (1 - lm.y) * 1.75),
        zVal,
      ];
    }
    return [-lm.x, -lm.y + 0.96, -(lm.z ?? 0)];
  };

  let lAnkle = toVec(27, base.lAnkle);
  let rAnkle = toVec(28, base.rAnkle);
  let lKnee = toVec(25, base.lKnee);
  let rKnee = toVec(26, base.rKnee);
  let lHip = toVec(23, base.lHip);
  let rHip = toVec(24, base.rHip);
  let lShoulder = toVec(11, base.lShoulder);
  let rShoulder = toVec(12, base.rShoulder);
  let lElbow = toVec(13, base.lElbow);
  let rElbow = toVec(14, base.rElbow);
  let lWrist = toVec(15, base.lWrist);
  let rWrist = toVec(16, base.rWrist);
  let head = toVec(0, [base.head[0], base.head[1], base.head[2]]);

  // Ground lowest ankle to floor (y = 0.07) so 3D athlete never floats or sinks
  const minAnkleY = Math.min(lAnkle[1], rAnkle[1]);
  const groundOffset = 0.07 - minAnkleY;
  if (Math.abs(groundOffset) > 0.01) {
    const shift = (v: Vec3): Vec3 => [v[0], Math.max(0.05, v[1] + groundOffset), v[2]];
    lAnkle = shift(lAnkle);
    rAnkle = shift(rAnkle);
    lKnee = shift(lKnee);
    rKnee = shift(rKnee);
    lHip = shift(lHip);
    rHip = shift(rHip);
    lShoulder = shift(lShoulder);
    rShoulder = shift(rShoulder);
    lElbow = shift(lElbow);
    rElbow = shift(rElbow);
    lWrist = shift(lWrist);
    rWrist = shift(rWrist);
    head = shift(head);
  }

  const neck: Vec3 = [
    (lShoulder[0] + rShoulder[0]) / 2,
    (lShoulder[1] + rShoulder[1]) / 2 + 0.05,
    (lShoulder[2] + rShoulder[2]) / 2,
  ];
  const pelvis: Vec3 = [
    (lHip[0] + rHip[0]) / 2,
    (lHip[1] + rHip[1]) / 2,
    (lHip[2] + rHip[2]) / 2,
  ];
  const spineMid: Vec3 = lerpVec3(pelvis, neck, 0.5);

  return applyJointConstraints({
    head,
    neck,
    lShoulder,
    rShoulder,
    lElbow,
    rElbow,
    lWrist,
    rWrist,
    spineMid,
    pelvis,
    lHip,
    rHip,
    lKnee,
    rKnee,
    lAnkle,
    rAnkle,
  });
}
