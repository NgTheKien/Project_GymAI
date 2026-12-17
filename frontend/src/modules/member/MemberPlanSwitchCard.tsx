import { memberPreferenceApi } from "./memberPreferenceApi";
import { useEffect, useMemo, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  createPlanSwitchHistoryEntry,
  planFutureSessionsToCancel,
  type PlanScheduleSession,
  type PlanSwitchRecord,
} from "../workout/gymflowPlanSwitcher";

const PLAN_OPTIONS = [
  { id: "fullbody-3x", vi: "Nền tảng toàn thân 3 buổi/tuần", en: "Full Body Foundation (3x/wk)" },
  { id: "upper-lower-4x", vi: "Thân trên / Thân dưới 4 buổi/tuần", en: "Upper / Lower Split (4x/wk)" },
  { id: "strength-focus", vi: "Tăng sức mạnh cơ bản (Squat · Bench · Deadlift)", en: "Strength Focus (Squat · Bench · Deadlift)" },
];

const HISTORY_STORAGE_KEY = "gymai.plan_switch_history";

function loadHistory(): PlanSwitchRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function MemberPlanSwitchCard() {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [currentPlan, setCurrentPlan] = useState<string>(PLAN_OPTIONS[0]!.vi);
  const [targetPlanId, setTargetPlanId] = useState<string>(PLAN_OPTIONS[1]!.id);
  const [note, setNote] = useState<string>("");
  const [history, setHistory] = useState<PlanSwitchRecord[]>(loadHistory);
  const [serverSynced, setServerSynced] = useState(false);

  useEffect(() => {
    let active = true;
    memberPreferenceApi.listPlanSwitches().then((remote) => {
      if (!active || !remote || remote.length === 0) return;
      setHistory(remote);
      setCurrentPlan(remote[0]!.newPlanName);
      setServerSynced(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 10)));
    } catch {
      // ignore storage errors
    }
  }, [history]);

  // Sample upcoming vs completed sessions to illustrate future cleanup rule
  const sampleSessions = useMemo<PlanScheduleSession[]>(() => {
    const now = Date.now();
    return [
      { id: 1, startTime: new Date(now - 2 * 86400000).toISOString(), status: "COMPLETED" },
      { id: 2, startTime: new Date(now + 1 * 86400000).toISOString(), status: "SCHEDULED" },
      { id: 3, startTime: new Date(now + 3 * 86400000).toISOString(), status: "SCHEDULED" },
    ];
  }, []);

  const futureCancelCount = useMemo(
    () => planFutureSessionsToCancel(sampleSessions).length,
    [sampleSessions]
  );

  const handleSwitch = (e: React.FormEvent) => {
    e.preventDefault();
    const chosen = PLAN_OPTIONS.find((p) => p.id === targetPlanId) ?? PLAN_OPTIONS[1]!;
    const chosenName = isEn ? chosen.en : chosen.vi;
    const record = createPlanSwitchHistoryEntry({
      oldPlanName: currentPlan,
      newPlanName: chosenName,
      cancelledFutureCount: futureCancelCount,
      note,
    });
    setCurrentPlan(chosenName);
    setHistory((prev) => [record, ...prev].slice(0, 10));
    memberPreferenceApi.createPlanSwitch({
      oldPlanName: currentPlan,
      newPlanName: chosenName,
      cancelledFutureCount: futureCancelCount,
      note,
    }).then((saved) => {
      if (saved) {
        setServerSynced(true);
        setHistory((prev) => [saved, ...prev.filter((x) => x.id !== record.id)].slice(0, 10));
      }
    });
    setNote("");
  };

  return (
    <section
      className="gymai-card"
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            {isEn ? "Training Plan Switch & History" : "Đổi giáo án & lịch sử chuyển đổi"}
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
            {isEn
              ? `Archives current plan, keeps past completed workouts, and clears ${futureCancelCount} future scheduled session(s).`
              : `Lưu trữ giáo án cũ, giữ nguyên buổi đã tập trong quá khứ và hủy ${futureCancelCount} buổi chưa diễn ra của giáo án cũ.`}
          </p>
        </div>
        <span className="gymai-chip" style={{ fontWeight: 500 }}>
          {isEn ? "Active" : "Đang áp dụng"}: {currentPlan}{serverSynced ? (isEn ? " · DB" : " · Đã lưu DB") : ""}
        </span>
      </div>

      <form onSubmit={handleSwitch} style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <select
          className="select"
          style={{ minWidth: 220, flex: "1 1 220px" }}
          value={targetPlanId}
          onChange={(e) => setTargetPlanId(e.target.value)}
          aria-label={isEn ? "Select new plan" : "Chọn giáo án mới"}
        >
          {PLAN_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {isEn ? opt.en : opt.vi}
            </option>
          ))}
        </select>

        <input
          className="input"
          style={{ minWidth: 180, flex: "1 1 180px" }}
          placeholder={isEn ? "Note (optional)" : "Ghi chú lý do đổi (tùy chọn)"}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />

        <button
          type="submit"
          className="gymai-btn gymai-btn--primary"
          style={{ minHeight: 38, padding: "0 16px", borderRadius: 8, fontWeight: 500, cursor: "pointer" }}
        >
          {isEn ? "Switch plan" : "Áp dụng giáo án"}
        </button>
      </form>

      {history.length > 0 && (
        <div className="gymai-table-wrap">
          <table className="gymai-table">
            <thead>
              <tr>
                <th>{isEn ? "From → To" : "Từ giáo án → Giáo án mới"}</th>
                <th>{isEn ? "Cleared upcoming" : "Buổi tương lai hủy"}</th>
                <th>{isEn ? "Note" : "Ghi chú"}</th>
              </tr>
            </thead>
            <tbody>
              {history.slice(0, 5).map((h) => (
                <tr key={h.id}>
                  <td style={{ fontWeight: 500 }}>
                    {h.oldPlanName ?? "—"} → {h.newPlanName}
                  </td>
                  <td className="tabular-nums">{h.cancelledFutureCount}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{h.note ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
