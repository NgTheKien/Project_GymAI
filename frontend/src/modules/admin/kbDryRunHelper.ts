export type DryRunFaultCode = "INSUFFICIENT_ROM" | "SHALLOW_DEPTH" | "BACK_ROUNDING";

export interface KbThresholdConfig {
  repPeak?: string | null;
  targetAngleDeg: number;
  minRomDeg: number;
  torsoLeanMaxDeg: number | null;
}

export interface KbDryRunSample {
  measuredAngleDeg: number;
  observedRomDeg: number;
  torsoLeanDeg: number | null;
}

export interface KbDryRunVerdict {
  repDetected: boolean;
  depthOk: boolean;
  torsoOk: boolean;
  passed: boolean;
  faults: DryRunFaultCode[];
}

export interface KbDryRunComparison {
  current: KbDryRunVerdict;
  draft: KbDryRunVerdict;
  changed: boolean;
}

const EPSILON = 1e-6;

export function toWorkAngle(repPeak: string | null | undefined, angleDeg: number): number {
  return (repPeak ?? "MIN_ANGLE").toUpperCase() === "MAX_ANGLE" ? 180 - angleDeg : angleDeg;
}

export function evaluateKbThresholdDryRun(
  thresholds: KbThresholdConfig,
  sample: KbDryRunSample
): KbDryRunVerdict {
  const faults: DryRunFaultCode[] = [];
  const repDetected = sample.observedRomDeg >= thresholds.minRomDeg;
  if (!repDetected) {
    faults.push("INSUFFICIENT_ROM");
  }

  const depthOk =
    toWorkAngle(thresholds.repPeak, sample.measuredAngleDeg) <=
    toWorkAngle(thresholds.repPeak, thresholds.targetAngleDeg) + EPSILON;
  if (!depthOk) {
    faults.push("SHALLOW_DEPTH");
  }

  const torsoOk =
    thresholds.torsoLeanMaxDeg == null ||
    sample.torsoLeanDeg == null ||
    sample.torsoLeanDeg <= thresholds.torsoLeanMaxDeg;
  if (!torsoOk) {
    faults.push("BACK_ROUNDING");
  }

  return {
    repDetected,
    depthOk,
    torsoOk,
    passed: repDetected && depthOk && torsoOk,
    faults,
  };
}

export function compareDryRunVerdicts(
  currentThresholds: KbThresholdConfig,
  draftThresholds: KbThresholdConfig,
  sample: KbDryRunSample
): KbDryRunComparison {
  const current = evaluateKbThresholdDryRun(currentThresholds, sample);
  const draft = evaluateKbThresholdDryRun(draftThresholds, sample);
  const changed =
    current.passed !== draft.passed ||
    current.faults.join(",") !== draft.faults.join(",");
  return { current, draft, changed };
}
