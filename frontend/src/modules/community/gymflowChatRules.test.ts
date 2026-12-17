import { describe, expect, it } from "vitest";
import {
  canRecallMessage,
  isUserOnline,
  ONLINE_THRESHOLD_MS,
  RECALL_WINDOW_MS,
  splitSearchHighlight,
} from "./gymflowChatRules";

describe("gymflowChatRules", () => {
  it("allows message recall only for sender within 15 minutes", () => {
    const now = Date.parse("2026-12-17T08:00:00Z");
    const within = new Date(now - 5 * 60 * 1000).toISOString();
    const expired = new Date(now - (RECALL_WINDOW_MS + 1000)).toISOString();

    expect(canRecallMessage(within, true, now)).toBe(true);
    expect(canRecallMessage(within, false, now)).toBe(false);
    expect(canRecallMessage(expired, true, now)).toBe(false);
  });

  it("detects online status within 60-second threshold", () => {
    const now = Date.parse("2026-12-17T08:00:00Z");
    expect(isUserOnline(new Date(now - 30 * 1000).toISOString(), now)).toBe(true);
    expect(isUserOnline(new Date(now - ONLINE_THRESHOLD_MS - 1000).toISOString(), now)).toBe(false);
    expect(isUserOnline(null, now)).toBe(false);
  });

  it("splits text into highlighted search segments case-insensitively", () => {
    const parts = splitSearchHighlight("Kinh nghiệm Squat sâu an toàn", "squat");
    expect(parts).toEqual([
      { text: "Kinh nghiệm ", hit: false },
      { text: "Squat", hit: true },
      { text: " sâu an toàn", hit: false },
    ]);
  });
});
