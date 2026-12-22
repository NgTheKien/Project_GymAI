import { describe, expect, it, vi } from "vitest";
import { buildCommandItems } from "./CommandPalette";

describe("buildCommandItems", () => {
  it("keeps group headings contiguous with zero duplicate Navigation headers", () => {
    for (const role of ["MEMBER", "TRAINER", "ADMIN"] as const) {
      for (const locale of ["vi", "en"] as const) {
        const items = buildCommandItems({
          role,
          locale,
          onNavigate: vi.fn(),
          onLogout: vi.fn(),
        });

        const seenFinishedGroups = new Set<string>();
        let prevGroup: string | null = null;
        for (const item of items) {
          if (item.group !== prevGroup) {
            expect(seenFinishedGroups.has(item.group)).toBe(false);
            if (prevGroup !== null) {
              seenFinishedGroups.add(prevGroup);
            }
            prevGroup = item.group;
          }
        }
      }
    }
  });
});
