import { afterEach, describe, expect, it, vi } from "vitest";
import { coachingNoteApi } from "./coachingNoteApi";

describe("coachingNoteApi", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads member notes and acknowledges a note", async () => {
    const sample = {
      summary: { total: 1, unacknowledged: 1, highPriority: 1 },
      items: [
        {
          id: 10,
          trainerId: 2,
          trainerName: "HLV Trần Gia Huy",
          memberId: 5,
          memberName: "Nguyễn Minh Khang",
          exerciseName: "Barbell Squat",
          category: "TECHNIQUE",
          priority: "HIGH",
          content: "Giữ gối mở theo mũi chân",
          acknowledgedAt: null,
          createdAt: "2026-12-17T10:00:00Z",
        },
      ],
    };

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: sample }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: { ...sample.items[0], acknowledgedAt: "2026-12-17T10:15:00Z" },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      );

    const list = await coachingNoteApi.listMine();
    expect(list?.summary.unacknowledged).toBe(1);

    const acked = await coachingNoteApi.acknowledge(10);
    expect(acked?.acknowledgedAt).toBeTruthy();
  });
});
