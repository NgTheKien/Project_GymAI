import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  poseReviewApi,
  type PoseCompareResponse,
  type PoseSessionItem,
} from "./poseReviewApi";

export function TrainerPoseCompareCard() {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [sessions, setSessions] = useState<PoseSessionItem[]>([]);
  const [firstId, setFirstId] = useState<string>("");
  const [secondId, setSecondId] = useState<string>("");
  const [comparison, setComparison] = useState<PoseCompareResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [memberId, setMemberId] = useState("1");
  const [exerciseName, setExerciseName] = useState("Barbell Squat");
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [minAngleDeg, setMinAngleDeg] = useState("86");
  const [maxAngleDeg, setMaxAngleDeg] = useState("174");
  const [repCount, setRepCount] = useState("10");
  const [faultyReps, setFaultyReps] = useState("2");
  const [overallScore, setOverallScore] = useState("84");
  const [faultCodes, setFaultCodes] = useState("KNEE_VALGUS");

  const loadSessions = useCallback(async () => {
    const list = await poseReviewApi.listSessions();
    setSessions(list);
    if (list.length >= 2) {
      setFirstId((prev) => prev || String(list[1]!.id));
      setSecondId((prev) => prev || String(list[0]!.id));
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const handleCompare = async () => {
    setErrorMsg(null);
    const a = Number(firstId);
    const b = Number(secondId);
    if (!a || !b || a === b) {
      setErrorMsg(isEn ? "Select two distinct sessions to compare." : "Vui lòng chọn 2 buổi khác nhau để so sánh.");
      return;
    }
    const res = await poseReviewApi.compare(a, b);
    setComparison(res);
  };

  const handleAddSession = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      await poseReviewApi.createSession({
        memberId: Number(memberId) || 1,
        exerciseName: exerciseName.trim() || "Barbell Squat",
        sessionDate,
        minAngleDeg: Number(minAngleDeg) || 85,
        maxAngleDeg: Number(maxAngleDeg) || 170,
        repCount: Number(repCount) || 8,
        faultyReps: Number(faultyReps) || 0,
        faultCodes: faultCodes.trim() || undefined,
        overallScore: Number(overallScore) || 80,
      });
      await loadSessions();
    } catch {
      setErrorMsg(isEn ? "Could not save pose session. Check Member ID and angles." : "Không lưu được buổi phân tích. Kiểm tra lại mã hội viên và góc khớp.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="gymai-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
          {isEn ? "Side-by-Side Pose Session Comparison (DB)" : "So sánh kỹ thuật 2 buổi tập song song (DB)"}
        </h2>
        <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
          {isEn
            ? "Compare joint angle range, fault rate, and overall score between baseline and latest clip."
            : "Đối chiếu biên độ góc khớp, tỷ lệ rep lỗi và điểm kỹ thuật giữa buổi trước và buổi mới nhất."}
        </p>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end" }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)", flex: "1 1 200px" }}>
          <span>{isEn ? "Baseline session (Left)" : "Buổi gốc (Trái)"}</span>
          <select className="select" value={firstId} onChange={(e) => setFirstId(e.target.value)}>
            <option value="">{isEn ? "-- Select session --" : "-- Chọn buổi --"}</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                #{s.id} · {s.exerciseName} ({s.sessionDate}) · {s.overallScore}đ
              </option>
            ))}
          </select>
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)", flex: "1 1 200px" }}>
          <span>{isEn ? "Latest session (Right)" : "Buổi mới (Phải)"}</span>
          <select className="select" value={secondId} onChange={(e) => setSecondId(e.target.value)}>
            <option value="">{isEn ? "-- Select session --" : "-- Chọn buổi --"}</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                #{s.id} · {s.exerciseName} ({s.sessionDate}) · {s.overallScore}đ
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="gymai-btn gymai-btn--primary"
          style={{ minHeight: 38, padding: "0 16px", borderRadius: 8, fontWeight: 500, cursor: "pointer" }}
          onClick={() => void handleCompare()}
        >
          {isEn ? "Compare" : "So sánh 2 buổi"}
        </button>
      </div>

      {comparison && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
            {[
              { title: isEn ? "Baseline" : "Buổi gốc", item: comparison.first },
              { title: isEn ? "Latest" : "Buổi mới", item: comparison.second },
            ].map(({ title, item }) => (
              <div
                key={title}
                style={{
                  padding: 14,
                  borderRadius: 10,
                  border: "1px solid var(--border-subtle, #e5e7eb)",
                  background: "var(--bg-canvas, #f4f6f8)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-muted)" }}>
                  <span>{title} · #{item.id}</span>
                  <span className="tabular-nums">{item.sessionDate}</span>
                </div>
                <strong style={{ fontSize: 14, fontWeight: 600 }}>{item.exerciseName}</strong>
                <div className="tabular-nums" style={{ fontSize: 13 }}>
                  {isEn ? "Score" : "Điểm"}: <strong>{item.overallScore}/100</strong> ·{" "}
                  {isEn ? "Fault rate" : "Tỷ lệ lỗi"}: <strong>{item.faultRatePct}%</strong>
                </div>
                <div className="tabular-nums" style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                  {isEn ? "Joint angle" : "Góc khớp"}: {item.minAngleDeg}° – {item.maxAngleDeg}° ·{" "}
                  {item.faultyReps}/{item.repCount} reps
                </div>
              </div>
            ))}
          </div>

          <div style={{ padding: "10px 14px", borderRadius: 8, border: "1px solid var(--border-subtle)", fontSize: 13 }}>
            <strong className="tabular-nums" style={{ fontWeight: 600 }}>
              Δ {comparison.scoreDelta >= 0 ? `+${comparison.scoreDelta}` : comparison.scoreDelta} {isEn ? "pts" : "điểm"} ·{" "}
              {comparison.faultRateDeltaPct > 0 ? `+${comparison.faultRateDeltaPct}` : comparison.faultRateDeltaPct}% {isEn ? "faults" : "lỗi"}:{" "}
            </strong>
            <span style={{ color: "var(--text-secondary)" }}>
              {isEn ? comparison.summaryEn : comparison.summaryVi}
            </span>
          </div>
        </div>
      )}

      <form onSubmit={handleAddSession} style={{ display: "flex", flexDirection: "column", gap: 10, paddingTop: 12, borderTop: "1px solid var(--border-subtle)" }}>
        <strong style={{ fontSize: 13, fontWeight: 600 }}>
          {isEn ? "Log Pose Analysis Snapshot" : "Ghi nhận mẫu chỉ số phân tích buổi tập"}
        </strong>
        <div className="gf-inline-grid">
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
            <span>{isEn ? "Member ID" : "Mã hội viên"}</span>
            <input className="input" type="number" value={memberId} onChange={(e) => setMemberId(e.target.value)} required />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
            <span>{isEn ? "Exercise" : "Bài tập"}</span>
            <input className="input" value={exerciseName} onChange={(e) => setExerciseName(e.target.value)} required />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
            <span>{isEn ? "Date" : "Ngày tập"}</span>
            <input className="input" type="date" value={sessionDate} onChange={(e) => setSessionDate(e.target.value)} required />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
            <span>{isEn ? "Min / Max angle (°)" : "Góc min / max (°)"}</span>
            <div style={{ display: "flex", gap: 6 }}>
              <input className="input" type="number" step="0.5" value={minAngleDeg} onChange={(e) => setMinAngleDeg(e.target.value)} />
              <input className="input" type="number" step="0.5" value={maxAngleDeg} onChange={(e) => setMaxAngleDeg(e.target.value)} />
            </div>
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
            <span>{isEn ? "Reps / Faulty / Score" : "Tổng rep / Lỗi / Điểm"}</span>
            <div style={{ display: "flex", gap: 6 }}>
              <input className="input" type="number" value={repCount} onChange={(e) => setRepCount(e.target.value)} />
              <input className="input" type="number" value={faultyReps} onChange={(e) => setFaultyReps(e.target.value)} />
              <input className="input" type="number" value={overallScore} onChange={(e) => setOverallScore(e.target.value)} />
            </div>
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
            <span>{isEn ? "Fault codes" : "Mã lỗi"}</span>
            <input className="input" value={faultCodes} onChange={(e) => setFaultCodes(e.target.value)} />
          </label>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {errorMsg ? <span style={{ fontSize: 13, color: "#dc2626" }}>{errorMsg}</span> : <span />}
          <button
            type="submit"
            disabled={saving}
            className="gf-pill-btn is-selected"
            style={{ minHeight: 36, padding: "0 14px" }}
          >
            {saving ? (isEn ? "Saving..." : "Đang lưu...") : isEn ? "Save snapshot" : "Lưu phiên phân tích"}
          </button>
        </div>
      </form>
    </section>
  );
}
