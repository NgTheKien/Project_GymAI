import { useMemo, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  computeWeeklyCardioProgressPct,
  estimateEpley1Rm,
  WHO_WEEKLY_CARDIO_TARGET_MIN,
} from "./memberQuickSummaryLogic";

export function MemberQuickSummaryBar() {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [weightKg, setWeightKg] = useState("80");
  const [reps, setReps] = useState("5");
  const [weeklyMinutes, setWeeklyMinutes] = useState("90");

  const e1rm = useMemo(
    () => estimateEpley1Rm(Number(weightKg), Number(reps)),
    [weightKg, reps]
  );
  const progressPct = useMemo(
    () => computeWeeklyCardioProgressPct(Number(weeklyMinutes)),
    [weeklyMinutes]
  );

  return (
    <section className="gymai-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            {isEn ? "Quick 1RM (Epley) & Weekly Cardio Target" : "Tính nhanh 1RM (Epley) & nhịp vận động tuần"}
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
            {isEn
              ? `Reference against WHO ${WHO_WEEKLY_CARDIO_TARGET_MIN}-minute moderate weekly benchmark.`
              : `Đối chiếu mức khuyến nghị ${WHO_WEEKLY_CARDIO_TARGET_MIN} phút/tuần.`}
          </p>
        </div>
        <span className="gymai-chip tabular-nums" style={{ fontWeight: 600 }}>
          {e1rm != null ? `1RM ~ ${e1rm} kg` : "1RM —"} · {progressPct}%
        </span>
      </div>

      <div className="gf-role-metrics">
        <label className="gf-role-metric" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span className="gf-role-metric__label">{isEn ? "Set weight (kg)" : "Mức tạ hiệp (kg)"}</span>
          <input className="input" type="number" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} />
        </label>
        <label className="gf-role-metric" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span className="gf-role-metric__label">{isEn ? "Completed reps" : "Số rep thực hiện"}</span>
          <input className="input" type="number" value={reps} onChange={(e) => setReps(e.target.value)} />
        </label>
        <label className="gf-role-metric" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span className="gf-role-metric__label">{isEn ? "Weekly minutes" : "Phút tập trong tuần"}</span>
          <input className="input" type="number" value={weeklyMinutes} onChange={(e) => setWeeklyMinutes(e.target.value)} />
        </label>
        <div className="gf-role-metric">
          <div className="gf-role-metric__label">{isEn ? "Est. 1RM / Target" : "1RM ước tính / Mục tiêu"}</div>
          <div className="gf-role-metric__val tabular-nums">
            {e1rm != null ? `${e1rm} kg` : "—"} / {progressPct}%
          </div>
        </div>
      </div>
    </section>
  );
}
