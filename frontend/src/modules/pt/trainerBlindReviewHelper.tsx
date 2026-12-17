import { useMemo, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";

export function computeFaultRatePct(faultyCount: number, totalReviewed: number): number {
  if (!Number.isFinite(faultyCount) || !Number.isFinite(totalReviewed) || totalReviewed <= 0) {
    return 0;
  }
  const safeFaulty = Math.max(0, faultyCount);
  return Math.min(100, Math.round((safeFaulty / totalReviewed) * 1000) / 10);
}

export function TrainerBlindReviewHelper() {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [totalReviewed, setTotalReviewed] = useState("20");
  const [faultySamples, setFaultySamples] = useState("4");

  const faultRate = useMemo(
    () => computeFaultRatePct(Number(faultySamples), Number(totalReviewed)),
    [faultySamples, totalReviewed]
  );

  return (
    <section className="gymai-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            {isEn ? "Labeling Batch Fault Ratio" : "Tỷ lệ mẫu có lỗi kỹ thuật trong đợt gắn nhãn"}
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
            {isEn
              ? "Quick ratio check across reviewed clips during blind labeling."
              : "Tính nhanh tỷ lệ mẫu gặp lỗi kỹ thuật trên tổng số mẫu đã rà soát."}
          </p>
        </div>
        <span className="gymai-chip tabular-nums" style={{ fontWeight: 600 }}>
          {faultRate}%
        </span>
      </div>

      <div className="gf-role-metrics">
        <label className="gf-role-metric" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span className="gf-role-metric__label">{isEn ? "Reviewed samples" : "Tổng mẫu đã duyệt"}</span>
          <input className="input" type="number" value={totalReviewed} onChange={(e) => setTotalReviewed(e.target.value)} />
        </label>
        <label className="gf-role-metric" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span className="gf-role-metric__label">{isEn ? "Faulty samples" : "Số mẫu có lỗi"}</span>
          <input className="input" type="number" value={faultySamples} onChange={(e) => setFaultySamples(e.target.value)} />
        </label>
        <div className="gf-role-metric">
          <div className="gf-role-metric__label">{isEn ? "Fault ratio" : "Tỷ lệ lỗi"}</div>
          <div className="gf-role-metric__val tabular-nums">{faultRate}%</div>
        </div>
      </div>
    </section>
  );
}
