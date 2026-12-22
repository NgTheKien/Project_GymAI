import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  EmptyState,
  SectionCard,
  StatTile,
  StatusBadge,
} from "../../shared/ui/GymFlowPrimitives";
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

  // Live batch fault ratio computed only from revealed DB clips (Strict Blind Mode)
  const batchFaultRatioPct = useMemo(() => {
    if (!overview) return 0;
    const revealedClips = overview.clips.filter((c) => c.revealed !== false && c.majorityLabel != null);
    if (revealedClips.length === 0) return 0;
    const faulty = revealedClips.filter((c) => c.majorityLabel !== "GOOD_FORM").length;
    return Math.round((faulty / revealedClips.length) * 1000) / 10;
  }, [overview]);

  return (
    <SectionCard
      title={isEn ? "Inter-Rater Blind Labeling Consensus & Fault Ratio" : "Độ đồng thuận gắn nhãn HLV & Tỷ lệ mẫu lỗi (DB)"}
      subtitle={
        isEn
          ? "Submit independent labels per clip to measure trainer agreement and live batch fault rate."
          : "Gửi nhãn đánh giá độc lập cho từng clip để tính nhãn số đông, tỷ lệ đồng thuận và tỷ lệ mẫu lỗi thực tế."
      }
    >
      <div className="gf-bento-grid">
        <StatTile label={isEn ? "Total votes" : "Tổng lượt gắn nhãn"} value={overview?.totalVotes ?? 0} />
        <StatTile label={isEn ? "Evaluated clips" : "Số clip đánh giá"} value={overview?.evaluatedClips ?? 0} />
        <StatTile
          label={isEn ? "Avg agreement" : "Đồng thuận TB"}
          value={`${overview?.averageAgreementPct ?? 0}%`}
          tone="accent"
        />
        <StatTile
          label={isEn ? "Batch fault ratio" : "Tỷ lệ clip có lỗi"}
          value={`${batchFaultRatioPct}%`}
          tone={batchFaultRatioPct > 40 ? "warn" : "ok"}
        />
      </div>

      <form onSubmit={handleSubmit} className="gf-form-grid">
        <label className="gf-field">
          <span className="gf-field__label">{isEn ? "Clip" : "Clip đánh giá"}</span>
          <select className="select" value={clipId} onChange={(e) => setClipId(e.target.value)} required>
            <option value="">{isEn ? "-- Select clip --" : "-- Chọn clip --"}</option>
            {clips.map((c) => (
              <option key={c.id} value={c.id}>
                #{c.id} · {c.exerciseName} ({c.sessionDate})
              </option>
            ))}
          </select>
        </label>
        <label className="gf-field">
          <span className="gf-field__label">{isEn ? "Label" : "Nhãn kỹ thuật"}</span>
          <select className="select" value={labelCode} onChange={(e) => setLabelCode(e.target.value as BlindLabelCode)}>
            {LABELS.map((l) => (
              <option key={l.code} value={l.code}>{isEn ? l.en : l.vi}</option>
            ))}
          </select>
        </label>
        <label className="gf-field">
          <span className="gf-field__label">{isEn ? "Confidence (%)" : "Độ tự tin (%)"}</span>
          <input className="input" type="number" min={1} max={100} value={confidencePct} onChange={(e) => setConfidencePct(e.target.value)} />
        </label>
        <button type="submit" disabled={saving || !clipId} className="gf-btn gf-btn--primary">
          {saving ? (isEn ? "Submitting..." : "Đang gửi...") : isEn ? "Submit Vote" : "Gửi nhãn mù"}
        </button>
      </form>

      {!overview || overview.clips.length === 0 ? (
        <EmptyState
          title={isEn ? "No consensus votes yet" : "Chưa có lượt gắn nhãn nào"}
          description={isEn ? "Log a pose snapshot in Reviews and cast your first blind label above." : "Ghi nhận phiên phân tích ở trang Duyệt kỹ thuật rồi chọn clip ở trên để gắn nhãn."}
        />
      ) : (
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
                  <td>
                    {c.revealed === false || !c.majorityLabel ? (
                      <StatusBadge tone="warn">
                        {isEn ? "Locked — submit vote to reveal" : "Đang ẩn — gửi nhãn để mở"}
                      </StatusBadge>
                    ) : (
                      <StatusBadge tone={c.majorityLabel === "GOOD_FORM" ? "ok" : "warn"}>
                        {c.majorityLabel}
                      </StatusBadge>
                    )}
                  </td>
                  <td className="tabular-nums">{c.totalVotes}</td>
                  <td className="tabular-nums" style={{ fontWeight: 600 }}>
                    {c.revealed === false ? "—" : `${c.agreementPct}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}
