import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SkeletonReplay } from "../../shared/components/SkeletonReplay";
import {
  analyzeVideo,
  listVideoAnalyses,
  type ExerciseType,
  type RepResultItem,
  type VideoAnalysisResult,
} from "./videoApi";
import { getSampleVideoFrames } from "./videoPoseExtractor";

describe("videoPoseExtractor.getSampleVideoFrames", () => {
  const exercises: ExerciseType[] = ["SQUAT", "BENCH_PRESS", "DEADLIFT"];

  it.each(exercises)(
    "generates >= 30 realistic frames with 33 normalized landmarks for %s",
    (exercise) => {
      const sample = getSampleVideoFrames(exercise);
      expect(sample.fps).toBe(10);
      expect(sample.frames.length).toBeGreaterThanOrEqual(30);
      expect(sample.frames.length).toBe(60);

      for (let i = 0; i < sample.frames.length; i++) {
        const frame = sample.frames[i];
        expect(frame.frameIndex).toBe(i);
        expect(frame.keypoints).toHaveLength(33);
        for (const kp of frame.keypoints) {
          expect(kp.x).toBeGreaterThanOrEqual(0);
          expect(kp.x).toBeLessThanOrEqual(1);
          expect(kp.y).toBeGreaterThanOrEqual(0);
          expect(kp.y).toBeLessThanOrEqual(1);
          expect(kp.visibility).toBeGreaterThan(0.5);
        }
      }
    }
  );
});

describe("videoApi.analyzeVideo & listVideoAnalyses", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const mockRep: RepResultItem = {
    repIndex: 2,
    depthOk: false,
    kneeValgus: true,
    backRounding: false,
    asymmetry: false,
    durationMs: 1600,
    isSlow: false,
    aiFlagged: true,
    peakFrameIndex: 27,
    summaryVi: "Lần 2 hơi chụm gối vào trong và chưa xuống đủ sâu.",
  };

  const mockAnalysis: VideoAnalysisResult = {
    id: 101,
    memberId: 7,
    exercise: "SQUAT",
    fps: 10,
    frameCount: 60,
    repCount: 3,
    status: "PENDING_REVIEW",
    aiFeedback:
      "Lần 1 đạt chuẩn, lần 2 có dấu hiệu chụm gối và chưa đủ sâu. Hãy đẩy gối theo hướng mũi chân.",
    finalFeedback: null,
    inEvalSet: false,
    reps: [
      {
        repIndex: 1,
        depthOk: true,
        kneeValgus: false,
        backRounding: false,
        asymmetry: false,
        durationMs: 1600,
        isSlow: false,
        aiFlagged: false,
        peakFrameIndex: 9,
        summaryVi: "Đạt chuẩn độ sâu và trục gối ổn định.",
      },
      mockRep,
    ],
    createdAt: "2026-12-13T12:00:00+07:00",
  };

  it("posts frames to POST /api/v1/video/analyze and parses result", async () => {
    const sample = getSampleVideoFrames("SQUAT");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        code: "MSG-06",
        message: "Đã gửi kết quả phân tích cho PT duyệt thành công.",
        data: mockAnalysis,
        timestamp: "2026-12-13T12:00:00+07:00",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await analyzeVideo({
      exercise: "SQUAT",
      fps: sample.fps,
      frames: sample.frames,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/video/analyze");
    expect(init.method).toBe("POST");

    const parsed = JSON.parse(String(init.body));
    expect(parsed.exercise).toBe("SQUAT");
    expect(parsed.fps).toBe(10);
    expect(parsed.frames).toHaveLength(60);

    expect(res.success).toBe(true);
    expect(res.data?.id).toBe(101);
    expect(res.data?.status).toBe("PENDING_REVIEW");
    expect(res.data?.reps).toHaveLength(2);
    expect(res.data?.reps[1].kneeValgus).toBe(true);
  });

  it("fetches recent analyses from GET /api/v1/video/analyses", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        code: "MSG-10",
        message: "Đã có kết quả phân tích.",
        data: [mockAnalysis],
        timestamp: "2026-12-13T12:05:00+07:00",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await listVideoAnalyses();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/video/analyses");
    expect(init.method).toBe("GET");
    expect(res.data).toHaveLength(1);
    expect(res.data?.[0].exercise).toBe("SQUAT");
  });

  it("renders SkeletonReplay safely on SSR with canvas, controls, angle HUD, and selected rep tag", () => {
    const sample = getSampleVideoFrames("SQUAT");
    const html = renderToStaticMarkup(
      createElement(SkeletonReplay, {
        frames: sample.frames,
        fps: sample.fps,
        exercise: "SQUAT",
        activeFrame: mockRep.peakFrameIndex,
        selectedRep: mockRep,
      })
    );

    expect(html).toContain("<canvas");
    expect(html).toContain("SkeletonReplay 2D");
    expect(html).toContain("Squat");
    expect(html).toContain("Lần 2");
    expect(html).toContain("Frame 28 / 60");
    expect(html).toContain("Phát");
    expect(html).toContain("0.5x");
    expect(html).toContain("1x");
    expect(html).toContain("Góc gối");
    expect(html).toContain("Góc hông");
  });
});
