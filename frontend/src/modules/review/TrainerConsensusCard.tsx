import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  poseReviewApi,
  type BlindLabelCode,
  type ConsensusOverviewResponse,
  type PoseSessionItem,
} from "./poseReviewApi";

const LABELS: Array<{ code: BlindLabelCode; vi: string; en: string }> = [
  { code: "GOOD_FORM", vi: "Đúng kỹ thuật", en: "Good Form" },
  { code: "KNEE_VALGUS", vi: "Gối đổ vào trong", en: "Knee Valgus" },
  { code: "SHALLOW_DEPTH", vi: "Độ sâu chưa đạt", en: "Shallow Depth" },
  { code: "ROUNDED_BACK", vi: "Cong lưng", en: "Rounded Back" },
  { code: "BAR_DRIFT", vi: "Lệch trục đòn tạ", en: "Bar Drift" },
];

export function TrainerConsensusCard() {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [clips, setClips] = useState<PoseSessionItem[]>([]);
  const [overview, setOverview] = useState<ConsensusOverviewResponse | null>(null);
  const [clipId, setClipId] = useState<string>("");
  const [labelCode, setLabelCode] = useState<BlindLabelCode>("GOOD_FORM");
  const [confidencePct, setConfidencePct] = useState("85");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [list, cons] = await Promise.all([
      poseReviewApi.listSessions(),
      poseReviewApi.getConsensus(),
    ]);
    setClips(list);
    setOverview(cons);
    if (list[0]) {
      setClipId((prev) => prev || String(list[0]!.id));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const id = Number(clipId);
    if (!id) return;
    setSaving(true);
    try {
      const updated = await poseReviewApi.submitVote({
        clipId: id,
        labelCode,
        confidencePct: Number(confidencePct) || 85,
      });
      if (updated) setOverview(updated);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="gymai-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
          {isEn ? "Inter-Rater Blind Labeling Consensus (DB)" : "Đo độ đồng thuận gắn nhãn giữa các HLV (DB)"}
        </h2>
        <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
          {isEn
            ? "Submit independent labels per clip to measure trainer agreement and majority ground truth."
            : "Gửi nhãn đánh giá độc lập cho từng clip để tính nhãn số đông và tỷ lệ đồng thuận."}
        </p>
      </div>

      {overview && (
        <div className="gf-role-metrics">
          <div className="gf-role-metric">
            <div className="gf-role-metric__label">{isEn ? "Total votes" : "Tổng lượt gắn nhãn"}</div>
            <div className="gf-role-metric__val tabular-nums">{overview.totalVotes}</div>
          </div>
          <div className="gf-role-metric">
            <div className="gf-role-metric__label">{isEn ? "Evaluated clips" : "Số clip đánh giá"}</div>
            <div className="gf-role-metric__val tabular-nums">{overview.evaluatedClips}</div>
          </div>
          <div className="gf-role-metric">
            <div className="gf-role-metric__label">{isEn ? "Avg agreement" : "Đồng thuận TB"}</div>
            <div className="gf-role-metric__val tabular-nums">{overview.averageAgreementPct}%</div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="gf-inline-grid" style={{ alignItems: "end" }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
          <span>{isEn ? "Clip" : "Clip đánh giá"}</span>
          <select className="select" value={clipId} onChange={(e) => setClipId(e.target.value)} required>
            <option value="">{isEn ? "-- Select clip --" : "-- Chọn clip --"}</option>
            {clips.map((c) => (
              <option key={c.id} value={c.id}>
                #{c.id} · {c.exerciseName} ({c.sessionDate})
              </option>
            ))}
          </select>
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
          <span>{isEn ? "Label" : "Nhãn kỹ thuật"}</span>
          <select className="select" value={labelCode} onChange={(e) => setLabelCode(e.target.value as BlindLabelCode)}>
            {LABELS.map((l) => (
              <option key={l.code} value={l.code}>{isEn ? l.en : l.vi}</option>
            ))}
          </select>
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
          <span>{isEn ? "Confidence (%)" : "Độ tự tin (%)"}</span>
          <input className="input" type="number" min={1} max={100} value={confidencePct} onChange={(e) => setConfidencePct(e.target.value)} />
        </label>
        <button
          type="submit"
          disabled={saving || !clipId}
          className="gymai-btn gymai-btn--primary"
          style={{ minHeight: 38, padding: "0 16px", borderRadius: 8, fontWeight: 500, cursor: "pointer" }}
        >
          {saving ? (isEn ? "Submitting..." : "Đang gửi...") : isEn ? "Submit Vote" : "Gửi nhãn mù"}
        </button>
      </form>

      {overview && overview.clips.length > 0 && (
        <div className="gymai-table-wrap">
          <table className="gymai-table">
            <thead>
              <tr>
                <th>Clip</th>
                <th>{isEn ? "Majority Label" : "Nhãn số đông"}</th>
                <th>{isEn ? "Votes" : "Lượt đánh giá"}</th>
                <th>{isEn ? "Agreement" : "Đồng thuận"}</th>
              </tr>
            </thead>
            <tbody>
              {overview.clips.map((c) => (
                <tr key={c.clipId}>
                  <td style={{ fontWeight: 500 }}>#{c.clipId} · {c.exerciseName}</td>
                  <td><span className="gymai-chip">{c.majorityLabel}</span></td>
                  <td className="tabular-nums">{c.totalVotes}</td>
                  <td className="tabular-nums" style={{ fontWeight: 600 }}>{c.agreementPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
