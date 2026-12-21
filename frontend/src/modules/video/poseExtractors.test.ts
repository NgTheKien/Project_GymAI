import { describe, expect, it, vi } from "vitest";
import {
  extractPoseKeypointsFromFile,
  getSamplePostureData,
} from "../posture/poseExtractor";
import {
  computeEffectiveFps,
  computeSampleDimensions,
  getSampleVideoFrames,
} from "./videoPoseExtractor";

describe("MediaPipe client-side extractors (BR-02)", () => {
  it("caps longest side to 640px for both landscape and portrait videos and rejects invalid dimensions", () => {
    expect(computeSampleDimensions(1920, 1080)).toEqual({ width: 640, height: 360 });
    expect(computeSampleDimensions(1080, 1920)).toEqual({ width: 360, height: 640 });
    expect(computeSampleDimensions(480, 360)).toEqual({ width: 480, height: 360 });
    expect(() => computeSampleDimensions(0, 480)).toThrow(/MSG-02/);
  });

  it("computes effective fps accurately for short, normal, and long videos", () => {
    // 1.0s video with min 12 samples -> 12 fps
    expect(computeEffectiveFps(12, 1.0)).toBe(12);
    // 5.0s video with 50 samples -> 10 fps
    expect(computeEffectiveFps(50, 5.0)).toBe(10);
    // 30.0s video capped at 150 samples -> 5 fps
    expect(computeEffectiveFps(150, 30.0)).toBe(5);
  });

  it("produces 33 normalized keypoints with zero raw media fields in sample payloads", () => {
    const sampleVideo = getSampleVideoFrames("SQUAT");
    expect(sampleVideo.frames.length).toBeGreaterThan(10);
    for (const frame of sampleVideo.frames) {
      expect(frame.keypoints).toHaveLength(33);
      for (const kp of frame.keypoints) {
        expect(Object.keys(kp).sort()).toEqual(["index", "name", "visibility", "x", "y", "z"]);
        expect(kp.x).toBeGreaterThanOrEqual(0);
        expect(kp.x).toBeLessThanOrEqual(1);
        expect(kp.y).toBeGreaterThanOrEqual(0);
        expect(kp.y).toBeLessThanOrEqual(1);
      }
    }
    const serializedVideo = JSON.stringify(sampleVideo);
    expect(serializedVideo).not.toMatch(/blob:|data:image|base64/i);

    const samplePosture = getSamplePostureData("SIDE");
    expect(samplePosture.keypoints).toHaveLength(33);
    expect(JSON.stringify(samplePosture.keypoints)).not.toMatch(/blob:|data:image|base64/i);
  });

  it("revokes objectURL if posture image loading fails", async () => {
    const createSpy = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-posture-url");
    const revokeSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});

    const origImage = globalThis.Image;
    class FailingImage {
      crossOrigin = "";
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_v: string) {
        queueMicrotask(() => this.onerror?.());
      }
    }
    globalThis.Image = FailingImage as unknown as typeof Image;

    try {
      const file = new File([new Uint8Array([1, 2, 3])], "bad.png", { type: "image/png" });
      await expect(extractPoseKeypointsFromFile(file)).rejects.toThrow(/Không thể nhận diện khung xương/);
      expect(createSpy).toHaveBeenCalledTimes(1);
      expect(revokeSpy).toHaveBeenCalledWith("blob:mock-posture-url");
    } finally {
      globalThis.Image = origImage;
      createSpy.mockRestore();
      revokeSpy.mockRestore();
    }
  });
});
