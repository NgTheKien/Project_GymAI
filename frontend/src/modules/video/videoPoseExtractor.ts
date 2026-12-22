import { MESSAGES } from "../../shared/constants/messages";
import { MEDIAPIPE_LANDMARK_NAMES } from "../posture/poseExtractor";
import type { ExerciseType, FrameKeypoints, Keypoint } from "./videoApi";

export class VideoPoseExtractionError extends Error {
  readonly code = "MSG-02" as const;

  constructor(message: string = MESSAGES["MSG-02"]) {
    super(message);
    this.name = "VideoPoseExtractionError";
  }
}

interface MediaPipeLandmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

interface MediaPipePoseLandmarker {
  detect(image: HTMLCanvasElement | HTMLImageElement | ImageBitmap): {
    landmarks?: MediaPipeLandmark[][];
  };
}

interface MediaPipeVisionModule {
  FilesetResolver: {
    forVisionTasks(wasmPath: string): Promise<unknown>;
  };
  PoseLandmarker: {
    createFromOptions(
      vision: unknown,
      options: {
        baseOptions: {
          modelAssetPath: string;
          delegate?: "GPU" | "CPU";
        };
        runningMode: "IMAGE";
        numPoses: number;
      }
    ): Promise<MediaPipePoseLandmarker>;
  };
}

const MEDIAPIPE_CDN =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
const MEDIAPIPE_WASM_ROOT = `${MEDIAPIPE_CDN}/wasm`;
const POSE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

const TARGET_FPS = 10;
const MAX_SAMPLE_FRAMES = 150; // Up to 15 seconds at 10 fps
const MAX_SAMPLE_DIMENSION = 640;
const MEDIA_TIMEOUT_MS = 8000;

export function computeSampleDimensions(
  videoWidth: number,
  videoHeight: number,
  maxDimLimit = MAX_SAMPLE_DIMENSION
): { width: number; height: number } {
  if (!Number.isFinite(videoWidth) || !Number.isFinite(videoHeight) || videoWidth <= 0 || videoHeight <= 0) {
    throw new VideoPoseExtractionError(
      "MSG-02: Video không có khung hình hợp lệ hoặc codec không được hỗ trợ."
    );
  }
  const maxDim = Math.max(videoWidth, videoHeight);
  const scale = maxDim > maxDimLimit ? maxDimLimit / maxDim : 1;
  return {
    width: Math.max(1, Math.round(videoWidth * scale)),
    height: Math.max(1, Math.round(videoHeight * scale)),
  };
}

export function computeEffectiveFps(totalSamples: number, durationSec: number): number {
  if (!Number.isFinite(durationSec) || durationSec <= 0 || totalSamples <= 0) {
    return TARGET_FPS;
  }
  return Math.max(1, Math.min(60, Math.round(totalSamples / durationSec)));
}

let videoLandmarkerPromise: Promise<MediaPipePoseLandmarker> | null = null;

async function getVideoPoseLandmarker(): Promise<MediaPipePoseLandmarker> {
  if (!videoLandmarkerPromise) {
    videoLandmarkerPromise = (async () => {
      const visionModule = (await import(
        /* @vite-ignore */ MEDIAPIPE_CDN
      )) as MediaPipeVisionModule;
      const vision =
        await visionModule.FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_ROOT);
      return visionModule.PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: POSE_MODEL_URL,
          delegate: "CPU",
        },
        runningMode: "IMAGE",
        numPoses: 1,
      });
    })().catch((err) => {
      videoLandmarkerPromise = null;
      throw err;
    });
  }
  return videoLandmarkerPromise;
}

function loadVideoMetadata(video: HTMLVideoElement, src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new VideoPoseExtractionError("MSG-02: Hết thời gian tải thông tin video."));
    }, MEDIA_TIMEOUT_MS);
    const onLoaded = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new VideoPoseExtractionError());
    };
    const cleanup = () => {
      clearTimeout(timer);
      video.removeEventListener("loadedmetadata", onLoaded);
      video.removeEventListener("error", onError);
    };
    video.addEventListener("loadedmetadata", onLoaded);
    video.addEventListener("error", onError);
    video.src = src;
    video.load();
  });
}

function seekVideoTo(video: HTMLVideoElement, timeSec: number): Promise<void> {
  if (Math.abs(video.currentTime - timeSec) < 0.001) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new VideoPoseExtractionError("MSG-02: Hết thời gian tua khung hình video."));
    }, MEDIA_TIMEOUT_MS);
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new VideoPoseExtractionError());
    };
    const cleanup = () => {
      clearTimeout(timer);
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onError);
    };
    video.addEventListener("seeked", onSeeked);
    video.addEventListener("error", onError);
    video.currentTime = timeSec;
  });
}

/**
 * Extracts 33 normalized MediaPipe Pose landmarks per sampled frame 100% client-side.
 * The raw video NEVER leaves the browser (BR-02 / NFR-S05).
 * Accepts either a local File or a CORS-enabled video URL string.
 */
export async function extractVideoPoseFrames(
  source: File | string,
  onProgress?: (progressPct: number) => void
): Promise<{ fps: number; frames: FrameKeypoints[] }> {
  const isFile = typeof source !== "string";
  const videoUrl = isFile ? URL.createObjectURL(source) : source;
  let video: HTMLVideoElement | null = null;
  let canvas: HTMLCanvasElement | null = null;
  try {
    video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";

    await loadVideoMetadata(video, videoUrl);

    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0.2) {
      throw new VideoPoseExtractionError(
        "MSG-02: Video quá ngắn hoặc không đọc được thời lượng (tối thiểu 0.3 giây)."
      );
    }

    const { width, height } = computeSampleDimensions(video.videoWidth, video.videoHeight);

    const totalSamples = Math.min(
      MAX_SAMPLE_FRAMES,
      Math.max(12, Math.floor(duration * TARGET_FPS))
    );
    const stepSec = duration / totalSamples;
    const effectiveFps = computeEffectiveFps(totalSamples, duration);

    canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new VideoPoseExtractionError(MESSAGES["MSG-02"]);
    }

    const landmarker = await getVideoPoseLandmarker();
    const frames: FrameKeypoints[] = [];
    const coreIndices = [11, 12, 23, 24, 25, 26];
    let lastValidKeypoints: Keypoint[] | null = null;
    let realDetectedFrames = 0;

    for (let i = 0; i < totalSamples; i++) {
      const targetTime = Math.min(duration - 0.02, i * stepSec);
      await seekVideoTo(video, Math.max(0, targetTime));
      ctx.drawImage(video, 0, 0, width, height);

      const detected = landmarker.detect(canvas);
      const raw = detected.landmarks?.[0];
      if (raw && raw.length >= 33) {
        const visibleCore = coreIndices.filter(
          (idx) => (raw[idx]?.visibility ?? 1) >= 0.35
        ).length;
        if (visibleCore >= 4) {
          const keypoints: Keypoint[] = raw.slice(0, 33).map((lm, index) => ({
            index,
            name: MEDIAPIPE_LANDMARK_NAMES[index],
            x: Number(lm.x.toFixed(4)),
            y: Number(lm.y.toFixed(4)),
            z: lm.z !== undefined ? Number(lm.z.toFixed(4)) : 0,
            visibility:
              lm.visibility !== undefined
                ? Number(lm.visibility.toFixed(3))
                : 0.94,
          }));
          lastValidKeypoints = keypoints;
          realDetectedFrames += 1;
          frames.push({ frameIndex: frames.length, keypoints });
        } else if (lastValidKeypoints) {
          // Keep 1-to-1 timestamp alignment instead of dropping frame index
          frames.push({ frameIndex: frames.length, keypoints: lastValidKeypoints });
        }
      } else if (lastValidKeypoints) {
        frames.push({ frameIndex: frames.length, keypoints: lastValidKeypoints });
      }

      onProgress?.(Math.round(((i + 1) / totalSamples) * 100));
    }

    if (realDetectedFrames < 10) {
      throw new VideoPoseExtractionError(
        `MSG-02: Chỉ nhận diện được ${realDetectedFrames} khung hình rõ khớp (cần tối thiểu 10). Vui lòng quay đủ toàn thân và đủ ánh sáng.`
      );
    }

    return { fps: effectiveFps, frames };
  } catch (err) {
    if (err instanceof VideoPoseExtractionError) {
      throw err;
    }
    throw new VideoPoseExtractionError(MESSAGES["MSG-02"]);
  } finally {
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
    if (video) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    if (isFile) {
      URL.revokeObjectURL(videoUrl);
    }
  }
}

function clamp01(v: number): number {
  return Number(Math.max(0.02, Math.min(0.98, v)).toFixed(4));
}

function buildKeypointsFromOverrides(
  base: Array<[number, number, number]>
): Keypoint[] {
  return base.map(([x, y, z], index) => ({
    index,
    name: MEDIAPIPE_LANDMARK_NAMES[index],
    x: clamp01(x),
    y: clamp01(y),
    z: Number(z.toFixed(4)),
    visibility: 0.96,
  }));
}

function repPhaseEnvelope(frame: number, start: number, end: number): number {
  if (frame < start || frame > end) return 0;
  const t = (frame - start) / (end - start);
  // Smooth bell curve peaking at 1.0 in the middle of the rep
  return Math.sin(Math.PI * t);
}

function createStandingBase(): Array<[number, number, number]> {
  return [
    [0.5, 0.14, -0.04], // 0 nose
    [0.512, 0.13, -0.04], // 1 left_eye_inner
    [0.52, 0.13, -0.04], // 2 left_eye
    [0.528, 0.132, -0.04], // 3 left_eye_outer
    [0.488, 0.13, -0.04], // 4 right_eye_inner
    [0.48, 0.13, -0.04], // 5 right_eye
    [0.472, 0.132, -0.04], // 6 right_eye_outer
    [0.538, 0.14, -0.01], // 7 left_ear
    [0.462, 0.14, -0.01], // 8 right_ear
    [0.51, 0.156, -0.03], // 9 mouth_left
    [0.49, 0.156, -0.03], // 10 mouth_right
    [0.6, 0.25, -0.02], // 11 left_shoulder
    [0.4, 0.25, -0.02], // 12 right_shoulder
    [0.65, 0.36, -0.01], // 13 left_elbow
    [0.35, 0.36, -0.01], // 14 right_elbow
    [0.64, 0.26, -0.03], // 15 left_wrist
    [0.36, 0.26, -0.03], // 16 right_wrist
    [0.645, 0.25, -0.03], // 17 left_pinky
    [0.355, 0.25, -0.03], // 18 right_pinky
    [0.64, 0.245, -0.04], // 19 left_index
    [0.36, 0.245, -0.04], // 20 right_index
    [0.635, 0.255, -0.04], // 21 left_thumb
    [0.365, 0.255, -0.04], // 22 right_thumb
    [0.57, 0.5, 0.0], // 23 left_hip
    [0.43, 0.5, 0.0], // 24 right_hip
    [0.58, 0.7, 0.01], // 25 left_knee
    [0.42, 0.7, 0.01], // 26 right_knee
    [0.575, 0.89, 0.02], // 27 left_ankle
    [0.425, 0.89, 0.02], // 28 right_ankle
    [0.57, 0.918, 0.03], // 29 left_heel
    [0.43, 0.918, 0.03], // 30 right_heel
    [0.595, 0.922, -0.02], // 31 left_foot_index
    [0.405, 0.922, -0.02], // 32 right_foot_index
  ];
}

function generateSquatFrame(frameIndex: number): FrameKeypoints {
  const pts = createStandingBase();

  // 3 reps across 60 frames (10 fps = 6s):
  // Rep 1 (0..17, peak ~9): clean full-depth squat
  // Rep 2 (18..35, peak ~27): knee valgus + shallow depth
  // Rep 3 (36..59, peak ~48): slow rep + mild hip/shoulder asymmetry
  const r1 = repPhaseEnvelope(frameIndex, 1, 17);
  const r2 = repPhaseEnvelope(frameIndex, 19, 35);
  const r3 = repPhaseEnvelope(frameIndex, 37, 58);

  const depth = r1 * 0.255 + r2 * 0.16 + r3 * 0.245;
  const valgus = r2 * 0.055; // Knees cave inward on rep 2
  const asym = r3 * 0.028; // Slight left-right tilt on rep 3

  // Head & torso drop vertically during squat
  for (let i = 0; i <= 10; i++) {
    pts[i][1] += depth * 0.92;
  }

  // Shoulders & bar-holding arms
  pts[11][1] += depth * 0.92 + asym;
  pts[12][1] += depth * 0.92 - asym;
  pts[13][1] += depth * 0.92 + asym;
  pts[14][1] += depth * 0.92 - asym;
  for (let i = 15; i <= 22; i++) {
    pts[i][1] += depth * 0.92 + (i % 2 === 1 ? asym : -asym);
  }

  // Hips drop below knee level (y=0.70+) on clean reps, shallower on rep 2
  pts[23][1] += depth + asym * 0.7;
  pts[24][1] += depth - asym * 0.7;

  // Knees track slightly outward on clean reps, cave inward on rep 2 (valgus)
  pts[25][0] += (r1 + r3) * 0.015 - valgus;
  pts[26][0] -= (r1 + r3) * 0.015 - valgus;
  pts[25][1] += depth * 0.12;
  pts[26][1] += depth * 0.12;

  return {
    frameIndex,
    keypoints: buildKeypointsFromOverrides(pts),
  };
}

function generateBenchPressFrame(frameIndex: number): FrameKeypoints {
  // Side-overhead / chest-level perspective showing supine torso + bar path
  const pts = createStandingBase();

  // Horizontal torso layout for Bench Press
  pts[0] = [0.22, 0.56, -0.02]; // nose
  for (let i = 1; i <= 10; i++) {
    pts[i] = [0.22 + (i % 2 === 0 ? -0.01 : 0.01), 0.55, -0.02];
  }
  pts[11] = [0.35, 0.58, -0.03]; // left_shoulder
  pts[12] = [0.35, 0.56, 0.03]; // right_shoulder
  pts[23] = [0.64, 0.6, -0.02]; // left_hip
  pts[24] = [0.64, 0.59, 0.02]; // right_hip
  pts[25] = [0.78, 0.65, -0.02]; // left_knee
  pts[26] = [0.78, 0.65, 0.02]; // right_knee
  pts[27] = [0.8, 0.86, -0.02]; // left_ankle
  pts[28] = [0.8, 0.86, 0.02]; // right_ankle
  pts[29] = [0.78, 0.89, -0.02];
  pts[30] = [0.78, 0.89, 0.02];
  pts[31] = [0.84, 0.89, -0.02];
  pts[32] = [0.84, 0.89, 0.02];

  // Rep 1 (1..17): clean press
  // Rep 2 (19..35): asymmetry + shallow touch
  // Rep 3 (37..58): slow lockout
  const r1 = repPhaseEnvelope(frameIndex, 1, 17);
  const r2 = repPhaseEnvelope(frameIndex, 19, 35);
  const r3 = repPhaseEnvelope(frameIndex, 37, 58);

  const pressDepth = r1 * 0.24 + r2 * 0.15 + r3 * 0.23;
  const asym = r2 * 0.045;

  // Arms locked out at top (y~0.24) descending toward chest (y~0.50)
  pts[13] = [0.42 + pressDepth * 0.14, 0.41 + pressDepth * 0.65, -0.04]; // left_elbow
  pts[14] = [0.42 + pressDepth * 0.14, 0.41 + pressDepth * 0.65 + asym, 0.04]; // right_elbow
  pts[15] = [0.37 + pressDepth * 0.06, 0.24 + pressDepth, -0.04]; // left_wrist
  pts[16] = [0.37 + pressDepth * 0.06, 0.24 + pressDepth + asym, 0.04]; // right_wrist

  for (let i = 17; i <= 22; i++) {
    const isLeft = i % 2 === 1;
    const wrist = isLeft ? pts[15] : pts[16];
    pts[i] = [wrist[0], wrist[1] - 0.015, wrist[2]];
  }

  return {
    frameIndex,
    keypoints: buildKeypointsFromOverrides(pts),
  };
}

function generateDeadliftFrame(frameIndex: number): FrameKeypoints {
  // Side-profile view (facing right) for hip hinge + lumbar spine tracking
  const pts = createStandingBase();

  // Side-facing standing lockout baseline
  pts[0] = [0.56, 0.15, -0.02]; // nose
  for (let i = 1; i <= 10; i++) {
    pts[i] = [0.54, 0.148, i % 2 === 0 ? 0.02 : -0.02];
  }
  pts[11] = [0.5, 0.26, -0.04]; // left_shoulder
  pts[12] = [0.49, 0.265, 0.04]; // right_shoulder
  pts[23] = [0.48, 0.51, -0.03]; // left_hip
  pts[24] = [0.47, 0.515, 0.03]; // right_hip
  pts[25] = [0.51, 0.71, -0.03]; // left_knee
  pts[26] = [0.5, 0.712, 0.03]; // right_knee
  pts[27] = [0.49, 0.89, -0.03]; // left_ankle
  pts[28] = [0.48, 0.892, 0.03]; // right_ankle
  pts[29] = [0.465, 0.918, -0.03];
  pts[30] = [0.455, 0.92, 0.03];
  pts[31] = [0.545, 0.922, -0.03];
  pts[32] = [0.535, 0.924, 0.03];

  // Rep 1 (1..17): clean hip hinge with neutral spine
  // Rep 2 (19..35): back rounding (excessive thoracic/lumbar drop)
  // Rep 3 (37..58): slow eccentric/concentric pull
  const r1 = repPhaseEnvelope(frameIndex, 1, 17);
  const r2 = repPhaseEnvelope(frameIndex, 19, 35);
  const r3 = repPhaseEnvelope(frameIndex, 37, 58);

  const hinge = r1 * 0.95 + r2 * 0.92 + r3 * 0.94;
  const rounding = r2 * 0.085; // Extra forward/downward shoulder slump on rep 2

  // Hips push back and slightly down
  pts[23][0] -= hinge * 0.14;
  pts[24][0] -= hinge * 0.14;
  pts[23][1] += hinge * 0.12;
  pts[24][1] += hinge * 0.12;

  // Knees push slightly forward
  pts[25][0] += hinge * 0.04;
  pts[26][0] += hinge * 0.04;

  // Shoulders hinge forward over midfoot; rounding drops shoulders lower
  pts[11][0] += hinge * 0.1 + rounding * 0.4;
  pts[12][0] += hinge * 0.1 + rounding * 0.4;
  pts[11][1] += hinge * 0.24 + rounding;
  pts[12][1] += hinge * 0.24 + rounding;

  // Head follows torso hinge
  for (let i = 0; i <= 10; i++) {
    pts[i][0] += hinge * 0.14 + rounding * 0.5;
    pts[i][1] += hinge * 0.25 + rounding * 1.1;
  }

  // Arms hang straight down holding barbell over midfoot (x ~ 0.56)
  pts[13] = [pts[11][0] + 0.01, pts[11][1] + 0.14, -0.04];
  pts[14] = [pts[12][0] + 0.01, pts[12][1] + 0.14, 0.04];
  pts[15] = [0.55, Math.min(0.84, pts[11][1] + 0.28), -0.04];
  pts[16] = [0.54, Math.min(0.84, pts[12][1] + 0.28), 0.04];

  for (let i = 17; i <= 22; i++) {
    const wrist = i % 2 === 1 ? pts[15] : pts[16];
    pts[i] = [wrist[0], wrist[1] + 0.02, wrist[2]];
  }

  return {
    frameIndex,
    keypoints: buildKeypointsFromOverrides(pts),
  };
}

/**
 * Generates a realistic 60-frame (10 fps, 6s) 3-rep biomechanical 33-landmark
 * sequence for SQUAT, BENCH_PRESS, or DEADLIFT so users/reviewers can test
 * POST /api/v1/video/analyze -> SkeletonReplay in 1 click.
 */
export function getSampleVideoFrames(exercise: ExerciseType): {
  fps: number;
  frames: FrameKeypoints[];
} {
  const totalFrames = 60;
  const frames: FrameKeypoints[] = [];

  for (let i = 0; i < totalFrames; i++) {
    if (exercise === "SQUAT") {
      frames.push(generateSquatFrame(i));
    } else if (exercise === "BENCH_PRESS") {
      frames.push(generateBenchPressFrame(i));
    } else {
      frames.push(generateDeadliftFrame(i));
    }
  }

  return { fps: TARGET_FPS, frames };
}
