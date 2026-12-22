export type DayKey = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN";

export const DAYS_OF_WEEK: Array<{ key: DayKey; vi: string; en: string }> = [
  { key: "MON", vi: "Thứ 2", en: "Mon" },
  { key: "TUE", vi: "Thứ 3", en: "Tue" },
  { key: "WED", vi: "Thứ 4", en: "Wed" },
  { key: "THU", vi: "Thứ 5", en: "Thu" },
  { key: "FRI", vi: "Thứ 6", en: "Fri" },
  { key: "SAT", vi: "Thứ 7", en: "Sat" },
  { key: "SUN", vi: "Chủ nhật", en: "Sun" },
];

export const MAX_SLOTS_PER_DAY = 3;
export const PREFERRED_SLOTS_STORAGE_KEY = "gymai.preferred_slots";

export function buildHalfHourOptions(startHour = 5, endHour = 22): string[] {
  const out: string[] = [];
  for (let h = startHour; h <= endHour; h++) {
    const hh = String(h).padStart(2, "0");
    out.push(`${hh}:00`);
    if (h < endHour) {
      out.push(`${hh}:30`);
    }
  }
  return out;
}

export function createEmptyWeeklySlots(): Record<DayKey, string[]> {
  return {
    MON: [],
    TUE: [],
    WED: [],
    THU: [],
    FRI: [],
    SAT: [],
    SUN: [],
  };
}

export function toggleDaySlot(
  slots: string[],
  slot: string,
  maxSlots: number = MAX_SLOTS_PER_DAY
): string[] {
  if (slots.includes(slot)) {
    return slots.filter((s) => s !== slot);
  }
  if (slots.length >= maxSlots) {
    return slots;
  }
  return [...slots, slot].sort();
}

export function copySlotsToDays(
  weekly: Record<DayKey, string[]>,
  sourceDay: DayKey,
  targetDays: DayKey[]
): Record<DayKey, string[]> {
  const source = [...(weekly[sourceDay] ?? [])];
  const next: Record<DayKey, string[]> = { ...weekly };
  for (const d of targetDays) {
    next[d] = [...source];
  }
  return next;
}
