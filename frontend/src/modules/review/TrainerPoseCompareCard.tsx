import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  SectionCard,
  StatusBadge,
} from "../../shared/ui/GymFlowPrimitives";
import { MemberSelectField } from "../../shared/ui/MemberSelectField";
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

  const [memberId, setMemberId] = useState("");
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
    const mid = Number(memberId);
    if (!Number.isInteger(mid) || mid <= 0) {
      setErrorMsg(isEn ? "Please choose a member." : "Vui lòng chọn hội viên.");
      return;
    }
    setSaving(true);
    try {
      await poseReviewApi.createSession({
        memberId: mid,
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
      setErrorMsg(
        isEn
          ? "Could not save pose session. Check selected member and joint angles."
          : "Không lưu được buổi phân tích. Kiểm tra lại hội viên và góc khớp."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SectionCard
      title={isEn ? "Side-by-Side Pose Session Comparison" : "So sánh kỹ thuật 2 buổi tập song song"}
      subtitle={
        isEn
          ? "Compare joint angle range, fault rate, and overall score between baseline and latest clip."
          : "Đối chiếu biên độ góc khớp, tỷ lệ rep lỗi và điểm kỹ thuật giữa buổi gốc và buổi mới nhất."
      }
      actions={
        <StatusBadge tone="accent" dot={false}>
          {sessions.length} {isEn ? "sessions" : "buổi"}
        </StatusBadge>
      }
    >
      <div className="gf-form-grid">
        <label className="gf-field">
          <span className="gf-field__label">{isEn ? "Baseline session (Left)" : "Buổi gốc (Trái)"}</span>
          <select className="select" value={firstId} onChange={(e) => setFirstId(e.target.value)}>
            <option value="">{isEn ? "-- Select session --" : "-- Chọn buổi --"}</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                #{s.id} · {s.memberName} · {s.exerciseName} ({s.sessionDate}) · {s.overallScore}đ
              </option>
            ))}
          </select>
        </label>
        <label className="gf-field">
          <span className="gf-field__label">{isEn ? "Latest session (Right)" : "Buổi mới (Phải)"}</span>
          <select className="select" value={secondId} onChange={(e) => setSecondId(e.target.value)}>
            <option value="">{isEn ? "-- Select session --" : "-- Chọn buổi --"}</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                #{s.id} · {s.memberName} · {s.exerciseName} ({s.sessionDate}) · {s.overallScore}đ
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="gf-btn gf-btn--primary" onClick={() => void handleCompare()}>
          {isEn ? "Compare sessions" : "So sánh 2 buổi"}
        </button>
      </div>

      {comparison && (
        <div className="gf-stack">
          <div className="gf-compare-grid">
            {[
              { title: isEn ? "Baseline" : "Buổi gốc", item: comparison.first },
              { title: isEn ? "Latest" : "Buổi mới", item: comparison.second },
            ].map(({ title, item }) => (
              <div key={title} className="gf-compare-col">
                <div className="gf-inline-row" style={{ justifyContent: "space-between" }}>
                  <span className="gf-field__label">{title} · #{item.id}</span>
                  <span className="gf-field__label tabular-nums">{item.sessionDate}</span>
                </div>
                <strong style={{ fontSize: 15, fontWeight: 600 }}>
                  {item.exerciseName} · {item.memberName}
                </strong>
                <div className="gf-inline-row" style={{ justifyContent: "space-between", fontSize: 13 }}>
                  <span className="tabular-nums">
                    {isEn ? "Score" : "Điểm"}: <strong>{item.overallScore}/100</strong>
                  </span>
                  <StatusBadge tone={item.faultRatePct <= 15 ? "ok" : item.faultRatePct <= 35 ? "warn" : "danger"}>
                    {item.faultRatePct}% {isEn ? "faults" : "lỗi"}
                  </StatusBadge>
                </div>
                <div className="gf-progress-track">
                  <div className="gf-progress-fill" style={{ width: `${item.overallScore}%` }} />
                </div>
                <div className="gf-field__label tabular-nums">
                  {isEn ? "Joint angle" : "Góc khớp"}: {item.minAngleDeg}° – {item.maxAngleDeg}° · {item.faultyReps}/{item.repCount} reps
                </div>
              </div>
            ))}
          </div>

          <div className="gf-callout">
            <strong className="tabular-nums">
              Δ {comparison.scoreDelta >= 0 ? `+${comparison.scoreDelta}` : comparison.scoreDelta} {isEn ? "pts" : "điểm"} ·{" "}
              {comparison.faultRateDeltaPct > 0 ? `+${comparison.faultRateDeltaPct}` : comparison.faultRateDeltaPct}% {isEn ? "faults" : "lỗi"}:{" "}
            </strong>
            {isEn ? comparison.summaryEn : comparison.summaryVi}
          </div>
        </div>
      )}

      <form onSubmit={handleAddSession} className="gf-stack gf-divider-top">
        <strong style={{ fontSize: 13, fontWeight: 600 }}>
          {isEn ? "Log Pose Analysis Snapshot" : "Ghi nhận mẫu chỉ số phân tích buổi tập"}
        </strong>
        <div className="gf-form-grid">
          <MemberSelectField
            value={memberId}
            onChange={setMemberId}
            label={isEn ? "Member" : "Hội viên"}
            placeholder={isEn ? "-- Select member --" : "-- Chọn hội viên --"}
          />
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Exercise" : "Bài tập"}</span>
            <input className="input" value={exerciseName} onChange={(e) => setExerciseName(e.target.value)} required />
          </label>
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Date" : "Ngày tập"}</span>
            <input className="input" type="date" value={sessionDate} onChange={(e) => setSessionDate(e.target.value)} required />
          </label>
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Min / Max angle (°)" : "Góc min / max (°)"}</span>
            <div className="gf-inline-row" style={{ flexWrap: "nowrap" }}>
              <input className="input" type="number" step="0.5" value={minAngleDeg} onChange={(e) => setMinAngleDeg(e.target.value)} />
              <input className="input" type="number" step="0.5" value={maxAngleDeg} onChange={(e) => setMaxAngleDeg(e.target.value)} />
            </div>
          </label>
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Reps / Faulty / Score" : "Rep / Lỗi / Điểm"}</span>
            <div className="gf-inline-row" style={{ flexWrap: "nowrap" }}>
              <input className="input" type="number" value={repCount} onChange={(e) => setRepCount(e.target.value)} />
              <input className="input" type="number" value={faultyReps} onChange={(e) => setFaultyReps(e.target.value)} />
              <input className="input" type="number" value={overallScore} onChange={(e) => setOverallScore(e.target.value)} />
            </div>
          </label>
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Fault codes" : "Mã lỗi"}</span>
            <input className="input" value={faultCodes} onChange={(e) => setFaultCodes(e.target.value)} />
          </label>
        </div>

        <div className="gf-inline-row" style={{ justifyContent: "space-between" }}>
          {errorMsg ? <p className="gf-error-text">{errorMsg}</p> : <span />}
          <button type="submit" disabled={saving} className="gf-btn gf-btn--primary">
            {saving ? (isEn ? "Saving..." : "Đang lưu...") : isEn ? "Save snapshot" : "Lưu phiên phân tích"}
          </button>
        </div>
      </form>
    </SectionCard>
  );
}
