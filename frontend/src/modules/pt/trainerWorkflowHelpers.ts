export interface SetLoadSample {
  weightKg: number;
  reps: number;
  rpe?: number | null;
}

export function computeSetVolumeKg(sets: SetLoadSample[]): number {
  return Math.round(
    sets.reduce((acc, s) => {
      if (s.weightKg > 0 && s.reps > 0) return acc + s.weightKg * s.reps;
      return acc;
    }, 0) * 10
  ) / 10;
}

export function computeAverageRpe(sets: SetLoadSample[]): number | null {
  const valid = sets
    .map((s) => s.rpe)
    .filter((r): r is number => typeof r === "number" && Number.isFinite(r) && r > 0);
  if (valid.length === 0) return null;
  const avg = valid.reduce((a, b) => a + b, 0) / valid.length;
  return Math.round(avg * 10) / 10;
}

export function filterItemsBySearch<T extends { name?: string; fullName?: string; email?: string; title?: string }>(
  items: T[],
  query: string
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter((item) => {
    const hay = [item.name, item.fullName, item.email, item.title]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  });
}
