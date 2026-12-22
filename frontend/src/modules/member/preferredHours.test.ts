import { describe, expect, it } from "vitest";
import {
  buildHalfHourOptions,
  copySlotsToDays,
  createEmptyWeeklySlots,
  MAX_SLOTS_PER_DAY,
  toggleDaySlot,
} from "./preferredHours";

describe("preferredHours", () => {
  it("generates half-hour options from 05:00 to 22:00", () => {
    const opts = buildHalfHourOptions(5, 22);
    expect(opts[0]).toBe("05:00");
    expect(opts[1]).toBe("05:30");
    expect(opts[opts.length - 1]).toBe("22:00");
    expect(opts.length).toBe(35);
  });

  it("enforces max 3 slots per day and sorts ascending", () => {
    let slots: string[] = [];
    slots = toggleDaySlot(slots, "18:00");
    slots = toggleDaySlot(slots, "07:30");
    slots = toggleDaySlot(slots, "12:00");
    expect(slots).toEqual(["07:30", "12:00", "18:00"]);
    expect(slots.length).toBe(MAX_SLOTS_PER_DAY);

    // Adding a 4th slot is ignored
    expect(toggleDaySlot(slots, "20:00")).toEqual(["07:30", "12:00", "18:00"]);
    // Toggling existing removes it
    expect(toggleDaySlot(slots, "12:00")).toEqual(["07:30", "18:00"]);
  });

  it("copies slots from source day to target days without shared array mutation", () => {
    const week = createEmptyWeeklySlots();
    week.MON = ["06:00", "17:30"];
    const updated = copySlotsToDays(week, "MON", ["TUE", "WED"]);
    expect(updated.TUE).toEqual(["06:00", "17:30"]);
    expect(updated.WED).toEqual(["06:00", "17:30"]);
    updated.TUE.push("19:00");
    expect(updated.WED).toEqual(["06:00", "17:30"]);
  });
});
