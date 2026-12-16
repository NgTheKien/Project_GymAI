import { afterEach, describe, expect, it, vi } from "vitest";
import { analyzePosture, type PostureAnalyzeResponse } from "./postureApi";
import { getSamplePostureData } from "./poseExtractor";

describe("poseExtractor.getSamplePostureData", () => {
  it("returns 33 normalized landmarks and sample image for FRONT view", () => {
    const sample = getSamplePostureData("FRONT");
    expect(sample.viewType).toBe("FRONT");
    expect(sample.imageUrl).toBe("/images/posture-scan.png");
    expect(sample.keypoints).toHaveLength(33);

    sample.keypoints.forEach((kp, idx) => {
      expect(kp.index).toBe(idx);
      expect(kp.name).toBeTruthy();
      expect(kp.x).toBeGreaterThanOrEqual(0);
      expect(kp.x).toBeLessThanOrEqual(1);
      expect(kp.y).toBeGreaterThanOrEqual(0);
      expect(kp.y).toBeLessThanOrEqual(1);
      expect(kp.visibility).toBeGreaterThan(0.5);
    });
  });

  it("returns 33 normalized landmarks and sample image for SIDE view", () => {
    const sample = getSamplePostureData("SIDE");
    expect(sample.viewType).toBe("SIDE");
    expect(sample.imageUrl).toBe("/images/posture-scan.png");
    expect(sample.keypoints).toHaveLength(33);
    expect(sample.keypoints[0].index).toBe(0);
    expect(sample.keypoints[32].index).toBe(32);
  });
});

describe("postureApi.analyzePosture", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("sends POST /api/v1/posture/analyze with viewType and keypoints and returns parsed data", async () => {
    const sample = getSamplePostureData("SIDE");
    const mockData: PostureAnalyzeResponse = {
      id: 42,
      viewType: "SIDE",
      ratios: {
        shoulderToHipRatio: 1.24,
        armToTorsoRatio: 1.02,
        thighToShinRatio: 1.05,
        shoulderTiltDeg: 1.4,
        headForwardOffset: 0.09,
        shoulderProtraction: 0.07,
      },
      findings: [
        {
          code: "FORWARD_HEAD",
          labelVi: "Đầu chúi về trước",
          severity: "MEDIUM",
          measuredValue: 0.09,
          threshold: 0.06,
          ruleExplanation: "Tai lệch về phía trước so với trục vai vượt ngưỡng 0,06.",
        },
      ],
      aiFeedback:
        "Tư thế nhìn nghiêng có dấu hiệu đầu hơi đưa ra trước. Hãy tập bài chin tuck và giãn cơ ngực nhẹ nhàng.",
      createdAt: "2026-12-13T10:00:00+07:00",
    };

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        success: true,
        code: "MSG-10",
        message: "Đã có kết quả phân tích.",
        data: mockData,
        timestamp: "2026-12-13T10:00:00+07:00",
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await analyzePosture({
      viewType: sample.viewType,
      keypoints: sample.keypoints,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/posture/analyze");
    expect(init.method).toBe("POST");

    const parsedBody = JSON.parse(String(init.body));
    expect(parsedBody.viewType).toBe("SIDE");
    expect(parsedBody.keypoints).toHaveLength(33);

    expect(res.success).toBe(true);
    expect(res.data?.id).toBe(42);
    expect(res.data?.ratios.shoulderToHipRatio).toBe(1.24);
    expect(res.data?.findings[0].code).toBe("FORWARD_HEAD");
    expect(res.data?.aiFeedback).toContain("chin tuck");
  });
});
