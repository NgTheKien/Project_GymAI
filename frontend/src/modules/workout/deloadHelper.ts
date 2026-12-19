export const DELOAD_FACTOR = 0.875;

/**
 * Scales target weight down by 12.5% (rounded to nearest 2.5 kg, min 2.5 kg)
 * when the member's latest daily readiness status is DELOAD.
 */
export function computeDeloadWeightKg(
  weightKg: number,
  statusCode?: string | null
): number {
  if (statusCode !== "DELOAD" || !Number.isFinite(weightKg) || weightKg <= 0) {
    return weightKg;
  }
  const scaled = weightKg * DELOAD_FACTOR;
  const rounded = Math.round(scaled / 2.5) * 2.5;
  return Math.max(2.5, rounded);
}
