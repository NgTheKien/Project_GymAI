import { MESSAGES } from "../../shared/constants/messages";
import type { PostureKeypoint, PostureViewType } from "./postureApi";

export const MEDIAPIPE_LANDMARK_NAMES: readonly string[] = [
  "nose",
  "left_eye_inner",
  "left_eye",
  "left_eye_outer",
  "right_eye_inner",
  "right_eye",
  "right_eye_outer",
  "left_ear",
  "right_ear",
  "mouth_left",
  "mouth_right",
  "left_shoulder",
  "right_shoulder",
  "left_elbow",
  "right_elbow",
  "left_wrist",
  "right_wrist",
  "left_pinky",
  "right_pinky",
  "left_index",
  "right_index",
  "left_thumb",
  "right_thumb",
  "left_hip",
  "right_hip",
  "left_knee",
  "right_knee",
  "left_ankle",
  "right_ankle",
  "left_heel",
  "right_heel",
  "left_foot_index",
  "right_foot_index",
];

export class PoseExtractionError extends Error {
  readonly code = "MSG-02" as const;

  constructor(message: string = MESSAGES["MSG-02"]) {
    super(message);
    this.name = "PoseExtractionError";
  }
}

export interface SamplePostureData {
  imageUrl: string;
  viewType: PostureViewType;
  keypoints: PostureKeypoint[];
}

interface MediaPipeLandmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

interface MediaPipePoseLandmarker {
  detect(image: HTMLImageElement | ImageBitmap): {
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

let landmarkerPromise: Promise<MediaPipePoseLandmarker> | null = null;

async function getPoseLandmarker(): Promise<MediaPipePoseLandmarker> {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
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
      landmarkerPromise = null;
      throw err;
    });
  }
  return landmarkerPromise;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new PoseExtractionError());
    img.src = src;
  });
}

/**
 * Extract 33 normalized MediaPipe Pose landmarks 100% client-side.
 * The raw image never leaves the browser.
 */
export async function extractPoseKeypointsFromFile(
  file: File
): Promise<{ previewUrl: string; keypoints: PostureKeypoint[] }> {
  const previewUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(previewUrl);
    const landmarker = await getPoseLandmarker();
    const result = landmarker.detect(img);
    const raw = result.landmarks?.[0];

    if (!raw || raw.length < 33) {
      throw new PoseExtractionError(MESSAGES["MSG-02"]);
    }

    // Core posture joints: shoulders (11,12), hips (23,24), ankles (27,28)
    // Accept either >=4 visible core joints (FRONT) or one complete visible side (SIDE).
    const coreIndices = [11, 12, 23, 24, 27, 28];
    const isVisible = (idx: number) => (raw[idx]?.visibility ?? 1) >= 0.35;
    const visibleCore = coreIndices.filter(isVisible).length;
    const hasLeftSide = [11, 23, 27].every(isVisible);
    const hasRightSide = [12, 24, 28].every(isVisible);
    if (visibleCore < 4 && !hasLeftSide && !hasRightSide) {
      throw new PoseExtractionError(MESSAGES["MSG-02"]);
    }

    const keypoints: PostureKeypoint[] = raw.slice(0, 33).map((lm, index) => ({
      index,
      name: MEDIAPIPE_LANDMARK_NAMES[index],
      x: Number(lm.x.toFixed(4)),
      y: Number(lm.y.toFixed(4)),
      z: lm.z !== undefined ? Number(lm.z.toFixed(4)) : 0,
      visibility:
        lm.visibility !== undefined ? Number(lm.visibility.toFixed(3)) : 0.95,
    }));

    return { previewUrl, keypoints };
  } catch (err) {
    URL.revokeObjectURL(previewUrl);
    if (err instanceof PoseExtractionError) {
      throw err;
    }
    throw new PoseExtractionError(MESSAGES["MSG-02"]);
  }
}

type RawCoord = [number, number, number];

// Realistic 33-landmark normalized coordinates for FRONT view (mild uneven shoulder)
const SAMPLE_FRONT_COORDS: readonly RawCoord[] = [
  [0.5, 0.145, -0.05], // 0 nose
  [0.515, 0.132, -0.04], // 1 left_eye_inner
  [0.524, 0.132, -0.04], // 2 left_eye
  [0.533, 0.134, -0.04], // 3 left_eye_outer
  [0.485, 0.132, -0.04], // 4 right_eye_inner
  [0.476, 0.132, -0.04], // 5 right_eye
  [0.467, 0.134, -0.04], // 6 right_eye_outer
  [0.545, 0.142, -0.01], // 7 left_ear
  [0.455, 0.142, -0.01], // 8 right_ear
  [0.514, 0.162, -0.04], // 9 mouth_left
  [0.486, 0.162, -0.04], // 10 mouth_right
  [0.618, 0.258, -0.02], // 11 left_shoulder (slightly lower -> uneven shoulder)
  [0.382, 0.236, -0.02], // 12 right_shoulder
  [0.665, 0.398, -0.01], // 13 left_elbow
  [0.335, 0.384, -0.01], // 14 right_elbow
  [0.688, 0.525, -0.03], // 15 left_wrist
  [0.312, 0.514, -0.03], // 16 right_wrist
  [0.696, 0.556, -0.03], // 17 left_pinky
  [0.304, 0.546, -0.03], // 18 right_pinky
  [0.684, 0.562, -0.04], // 19 left_index
  [0.316, 0.552, -0.04], // 20 right_index
  [0.674, 0.544, -0.04], // 21 left_thumb
  [0.326, 0.534, -0.04], // 22 right_thumb
  [0.578, 0.515, 0.0], // 23 left_hip
  [0.422, 0.515, 0.0], // 24 right_hip
  [0.572, 0.708, 0.01], // 25 left_knee
  [0.428, 0.708, 0.01], // 26 right_knee
  [0.566, 0.888, 0.02], // 27 left_ankle
  [0.434, 0.888, 0.02], // 28 right_ankle
  [0.562, 0.916, 0.03], // 29 left_heel
  [0.438, 0.916, 0.03], // 30 right_heel
  [0.588, 0.922, -0.02], // 31 left_foot_index
  [0.412, 0.922, -0.02], // 32 right_foot_index
];

// Realistic 33-landmark normalized coordinates for SIDE view (facing right, forward head + mild rounded shoulder)
const SAMPLE_SIDE_COORDS: readonly RawCoord[] = [
  [0.605, 0.148, -0.02], // 0 nose
  [0.592, 0.135, -0.02], // 1 left_eye_inner
  [0.588, 0.135, -0.02], // 2 left_eye
  [0.582, 0.136, -0.01], // 3 left_eye_outer
  [0.594, 0.135, 0.01], // 4 right_eye_inner
  [0.59, 0.135, 0.01], // 5 right_eye
  [0.584, 0.136, 0.02], // 6 right_eye_outer
  [0.575, 0.146, -0.03], // 7 left_ear (forward relative to shoulder x=0.49)
  [0.572, 0.146, 0.03], // 8 right_ear
  [0.598, 0.165, -0.01], // 9 mouth_left
  [0.596, 0.165, 0.01], // 10 mouth_right
  [0.515, 0.25, -0.04], // 11 left_shoulder (slightly protracted ahead of hip x=0.475)
  [0.488, 0.252, 0.04], // 12 right_shoulder
  [0.505, 0.392, -0.04], // 13 left_elbow
  [0.492, 0.394, 0.04], // 14 right_elbow
  [0.522, 0.522, -0.04], // 15 left_wrist
  [0.51, 0.524, 0.04], // 16 right_wrist
  [0.528, 0.552, -0.04], // 17 left_pinky
  [0.516, 0.554, 0.04], // 18 right_pinky
  [0.532, 0.556, -0.04], // 19 left_index
  [0.52, 0.558, 0.04], // 20 right_index
  [0.524, 0.542, -0.04], // 21 left_thumb
  [0.512, 0.544, 0.04], // 22 right_thumb
  [0.478, 0.515, -0.03], // 23 left_hip
  [0.472, 0.515, 0.03], // 24 right_hip
  [0.492, 0.708, -0.03], // 25 left_knee
  [0.486, 0.708, 0.03], // 26 right_knee
  [0.48, 0.888, -0.03], // 27 left_ankle
  [0.474, 0.888, 0.03], // 28 right_ankle
  [0.458, 0.916, -0.03], // 29 left_heel
  [0.452, 0.916, 0.03], // 30 right_heel
  [0.536, 0.922, -0.03], // 31 left_foot_index
  [0.53, 0.922, 0.03], // 32 right_foot_index
];

export function getSamplePostureData(
  viewType: PostureViewType
): SamplePostureData {
  const source =
    viewType === "FRONT" ? SAMPLE_FRONT_COORDS : SAMPLE_SIDE_COORDS;
  const keypoints: PostureKeypoint[] = source.map(([x, y, z], index) => ({
    index,
    name: MEDIAPIPE_LANDMARK_NAMES[index],
    x,
    y,
    z,
    visibility: 0.96,
  }));

  return {
    imageUrl: "/images/posture-scan.png",
    viewType,
    keypoints,
  };
}
