import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Button } from "../../shared/components/Button";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { StatusBadge } from "../../shared/ui/GymFlowPrimitives";
import {
  coachingNoteApi,
  type CoachingCategory,
  type CoachingNoteItem,
  type CoachingPriority,
} from "../coaching/coachingNoteApi";
import { readinessApi, type ReadinessHistoryResponse } from "../readiness/readinessApi";
import {
  poseReviewApi,
  type PoseCompareResponse,
  type PoseSessionItem,
} from "../review/poseReviewApi";
import type { AssignedMemberSummary } from "./ptApi";

export interface BmiResult {
  bmi: number;
  categoryVi: string;
  categoryEn: string;
  tone: "ok" | "warn" | "danger";
}

export function computeBmi(heightCm: number | null, weightKg: number | null): BmiResult | null {
  if (!heightCm || !weightKg || heightCm <= 0 || weightKg <= 0) return null;
  const hMeters = heightCm / 100;
  const bmi = Math.round((weightKg / (hMeters * hMeters)) * 10) / 10;
  if (bmi < 18.5) {
    return { bmi, categoryVi: "Thiếu cân", categoryEn: "Underweight", tone: "warn" };
  }
  if (bmi < 25) {
    return { bmi, categoryVi: "Bình thường", categoryEn: "Normal", tone: "ok" };
  }
  if (bmi < 30) {
    return { bmi, categoryVi: "Thừa cân", categoryEn: "Overweight", tone: "warn" };
  }
  return { bmi, categoryVi: "Béo phì", categoryEn: "Obese", tone: "danger" };
}

interface Member360DrawerProps {
  member: AssignedMemberSummary | null;
  onClose: () => void;
}

export function Member360Drawer({ member, onClose }: Member360DrawerProps) {
  const { locale, t } = useLocale();
  const isEn = locale === "en";

  const [loading, setLoading] = useState(false);
  const [readiness, setReadiness] = useState<ReadinessHistoryResponse | null>(null);
  const [sessions, setSessions] = useState<PoseSessionItem[]>([]);
  const [notes, setNotes] = useState<CoachingNoteItem[]>([]);

  const [sessionA, setSessionA] = useState<string>("");
  const [sessionB, setSessionB] = useState<string>("");
  const [comparing, setComparing] = useState(false);
  const [compareResult, setCompareResult] = useState<PoseCompareResponse | null>(null);

  const [exerciseName, setExerciseName] = useState("Barbell Squat");
  const [category, setCategory] = useState<CoachingCategory>("TECHNIQUE");
  const [priority, setPriority] = useState<CoachingPriority>("NORMAL");
  const [content, setContent] = useState("");
  const [sendingNote, setSendingNote] = useState(false);
  const [noteStatus, setNoteStatus] = useState<string | null>(null);

  const loadData = useCallback(async (memberId: number) => {
    setLoading(true);
    setCompareResult(null);
    setNoteStatus(null);
    try {
      const [rd, poseList, noteRes] = await Promise.all([
        readinessApi.getMemberHistory(memberId),
        poseReviewApi.listSessions(memberId),
        coachingNoteApi.listByTrainer(memberId),
      ]);
      setReadiness(rd);
      setSessions(poseList);
      setNotes(noteRes?.items ?? []);
      if (poseList.length >= 2) {
        setSessionA(String(poseList[1]!.id));
        setSessionB(String(poseList[0]!.id));
      } else if (poseList.length === 1) {
        setSessionA(String(poseList[0]!.id));
        setSessionB("");
      } else {
        setSessionA("");
        setSessionB("");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!member) return;
    void loadData(member.memberId);
  }, [member, loadData]);

  useEffect(() => {
    if (!member) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [member, onClose]);

  if (!member) return null;

  const bmiInfo = computeBmi(member.heightCm, member.weightKg);

  const handleCompare = async () => {
    const a = Number(sessionA);
    const b = Number(sessionB);
    if (!a || !b || a === b) return;
    setComparing(true);
    try {
      const res = await poseReviewApi.compare(a, b);
      setCompareResult(res);
    } finally {
      setComparing(false);
    }
  };

  const handleSendNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSendingNote(true);
    setNoteStatus(null);
    try {
      const created = await coachingNoteApi.create({
        memberId: member.memberId,
        exerciseName: exerciseName.trim() || "Squat",
        category,
        priority,
        content: content.trim(),
      });
      if (created) {
        setContent("");
        setNotes((prev) => [created, ...prev]);
        setNoteStatus(t("Đã gửi Coaching Note tới hội viên.", "Coaching Note sent to member."));
      }
    } finally {
      setSendingNote(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        display: "flex",
        justifyContent: "flex-end",
        background: "rgba(0, 0, 0, 0.45)",
      }}
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t(`Hồ sơ 360° · ${member.fullName}`, `360° Profile · ${member.fullName}`)}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(560px, 100vw)",
          height: "100%",
          overflowY: "auto",
          background: "var(--bg-card)",
          borderLeft: "1px solid var(--border-subtle)",
          color: "var(--text-primary)",
          padding: 20,
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--brand-orange)" }}>
              {t("HỒ SƠ HỘI VIÊN 360°", "MEMBER 360° PROFILE")}
            </div>
            <h2 style={{ margin: "4px 0 2px", fontSize: 20, fontWeight: 600 }}>{member.fullName}</h2>
            <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>{member.email}</div>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onClose}
            aria-label={t("Đóng hồ sơ 360°", "Close 360° profile")}
          >
            ✕
          </Button>
        </header>

        {/* 1. Body & BMI */}
        <section
          style={{
            padding: 14,
            borderRadius: 12,
            background: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{t("Chiều cao", "Height")}</div>
            <div style={{ fontSize: 18, fontWeight: 600 }} className="tabular-nums">
              {member.heightCm ? `${member.heightCm} cm` : "—"}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{t("Cân nặng", "Weight")}</div>
            <div style={{ fontSize: 18, fontWeight: 600 }} className="tabular-nums">
              {member.weightKg ? `${member.weightKg} kg` : "—"}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>BMI</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: 18, fontWeight: 600 }} className="tabular-nums">
                {bmiInfo ? bmiInfo.bmi : "—"}
              </span>
              {bmiInfo && (
                <StatusBadge tone={bmiInfo.tone}>
                  {isEn ? bmiInfo.categoryEn : bmiInfo.categoryVi}
                </StatusBadge>
              )}
            </div>
          </div>
        </section>

        {loading ? (
          <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>
            {t("Đang tải dữ liệu 360°...", "Loading 360° member telemetry...")}
          </p>
        ) : (
          <>
            {/* 2. 14-day Readiness */}
            <section
              style={{
                padding: 14,
                borderRadius: 12,
                background: "var(--bg-surface)",
                border: "1px solid var(--border-subtle)",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <strong style={{ fontSize: 14 }}>{t("Readiness 14 ngày", "14-Day Readiness")}</strong>
                <span style={{ fontSize: 12, color: "var(--text-secondary)" }} className="tabular-nums">
                  {t("Mới nhất:", "Latest:")} {readiness?.summary.latestScore ?? "—"} ·{" "}
                  {t("TB 7 ngày:", "7d avg:")} {readiness?.summary.avg7DayScore ?? "—"}
                </span>
              </div>
              {!readiness || readiness.items.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
                  {t("Hội viên chưa check-in Readiness trong 14 ngày qua.", "No readiness check-ins in the last 14 days.")}
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 190, overflowY: "auto" }}>
                  {readiness.items.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "92px 1fr 48px",
                        alignItems: "center",
                        gap: 8,
                        fontSize: 12,
                      }}
                    >
                      <span className="tabular-nums" style={{ color: "var(--text-secondary)" }}>{item.checkDate}</span>
                      <div style={{ height: 8, borderRadius: 999, background: "var(--bg-card)", overflow: "hidden", border: "1px solid var(--border-subtle)" }}>
                        <div
                          style={{
                            width: `${Math.min(100, Math.max(0, item.readinessScore))}%`,
                            height: "100%",
                            background: item.statusCode === "READY" ? "var(--brand-lime, #84cc16)" : item.statusCode === "MODERATE" ? "var(--brand-orange)" : "#ef4444",
                          }}
                        />
                      </div>
                      <span className="tabular-nums" style={{ textAlign: "right", fontWeight: 600 }}>
                        {item.readinessScore}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 3. Technique history & 2-session comparison */}
            <section
              style={{
                padding: 14,
                borderRadius: 12,
                background: "var(--bg-surface)",
                border: "1px solid var(--border-subtle)",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <strong style={{ fontSize: 14 }}>
                {t("Lịch sử kỹ thuật & So sánh 2 buổi", "Technique History & 2-Session Comparison")}
              </strong>
              {sessions.length === 0 ? (
                <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
                  {t("Chưa có phiên phân tích kỹ thuật nào.", "No technique sessions recorded yet.")}
                </p>
              ) : (
                <>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 150, overflowY: "auto" }}>
                    {sessions.slice(0, 6).map((s) => (
                      <div
                        key={s.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 8,
                          fontSize: 12,
                          padding: "6px 8px",
                          borderRadius: 8,
                          background: "var(--bg-card)",
                          border: "1px solid var(--border-subtle)",
                        }}
                      >
                        <span>
                          <strong>#{s.id}</strong> · {s.exerciseName} ({s.sessionDate})
                        </span>
                        <span className="tabular-nums" style={{ fontWeight: 600 }}>
                          {s.overallScore}/100 · {s.faultRatePct}% {t("lỗi", "fault")}
                        </span>
                      </div>
                    ))}
                  </div>

                  {sessions.length >= 2 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8, paddingTop: 4 }}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                        <select className="select" value={sessionA} onChange={(e) => setSessionA(e.target.value)} aria-label={t("Buổi trước", "Earlier session")}>
                          {sessions.map((s) => (
                            <option key={s.id} value={s.id}>#{s.id} · {s.sessionDate}</option>
                          ))}
                        </select>
                        <select className="select" value={sessionB} onChange={(e) => setSessionB(e.target.value)} aria-label={t("Buổi sau", "Later session")}>
                          {sessions.map((s) => (
                            <option key={s.id} value={s.id}>#{s.id} · {s.sessionDate}</option>
                          ))}
                        </select>
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        loading={comparing}
                        disabled={!sessionA || !sessionB || sessionA === sessionB}
                        onClick={() => void handleCompare()}
                      >
                        {t("So sánh 2 buổi", "Compare 2 Sessions")}
                      </Button>

                      {compareResult && (
                        <div className="gymai-auth-notice" style={{ fontSize: 12 }}>
                          <div className="tabular-nums" style={{ fontWeight: 600, marginBottom: 4 }}>
                            {t("Chênh lệch điểm:", "Score delta:")} {compareResult.scoreDelta >= 0 ? `+${compareResult.scoreDelta}` : compareResult.scoreDelta} ·{" "}
                            {t("Tỷ lệ lỗi:", "Fault rate:")} {compareResult.faultRateDeltaPct >= 0 ? `+${compareResult.faultRateDeltaPct}%` : `${compareResult.faultRateDeltaPct}%`} ·{" "}
                            {t("Góc min:", "Min angle:")} {compareResult.minAngleDeltaDeg >= 0 ? `+${compareResult.minAngleDeltaDeg}°` : `${compareResult.minAngleDeltaDeg}°`}
                          </div>
                          <div>{isEn ? compareResult.summaryEn : compareResult.summaryVi}</div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </section>

            {/* 4. Direct Coaching Note */}
            <section
              style={{
                padding: 14,
                borderRadius: 12,
                background: "var(--bg-surface)",
                border: "1px solid var(--border-subtle)",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <strong style={{ fontSize: 14 }}>{t("Gửi Coaching Note trực tiếp", "Send Direct Coaching Note")}</strong>
              <form onSubmit={handleSendNote} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  <input
                    className="gymai-input"
                    value={exerciseName}
                    onChange={(e) => setExerciseName(e.target.value)}
                    placeholder={t("Bài tập", "Exercise")}
                    aria-label={t("Bài tập", "Exercise")}
                  />
                  <select className="select" value={category} onChange={(e) => setCategory(e.target.value as CoachingCategory)} aria-label={t("Nhóm ghi chú", "Category")}>
                    <option value="TECHNIQUE">{t("Kỹ thuật", "Technique")}</option>
                    <option value="LOAD_ADJUSTMENT">{t("Điều chỉnh tải", "Load Adjustment")}</option>
                    <option value="RECOVERY">{t("Phục hồi", "Recovery")}</option>
                    <option value="POSTURE">{t("Tư thế", "Posture")}</option>
                  </select>
                </div>
                <select className="select" value={priority} onChange={(e) => setPriority(e.target.value as CoachingPriority)} aria-label={t("Mức ưu tiên", "Priority")}>
                  <option value="NORMAL">{t("Ưu tiên: Bình thường (NORMAL)", "Priority: NORMAL")}</option>
                  <option value="HIGH">{t("Ưu tiên: Cao (HIGH)", "Priority: HIGH")}</option>
                </select>
                <textarea
                  className="gymai-input"
                  rows={3}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder={t("Nhập chỉ dẫn kỹ thuật hoặc điều chỉnh tải gửi hội viên...", "Enter coaching cue or load adjustment for the member...")}
                  required
                />
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>{noteStatus ?? ""}</span>
                  <Button type="submit" variant="primary" size="sm" loading={sendingNote} disabled={!content.trim()}>
                    {t("Gửi ghi chú", "Send Note")}
                  </Button>
                </div>
              </form>

              {notes.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
                  <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                    {t("Ghi chú gần đây:", "Recent notes:")}
                  </span>
                  {notes.slice(0, 3).map((n) => (
                    <div
                      key={n.id}
                      style={{
                        padding: "8px 10px",
                        borderRadius: 8,
                        background: "var(--bg-card)",
                        border: "1px solid var(--border-subtle)",
                        fontSize: 12,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 6, marginBottom: 2 }}>
                        <strong>{n.exerciseName}</strong>
                        <StatusBadge tone={n.priority === "HIGH" ? "warn" : "ok"}>{n.priority}</StatusBadge>
                      </div>
                      <div style={{ color: "var(--text-secondary)" }}>{n.content}</div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </aside>
    </div>
  );
}
