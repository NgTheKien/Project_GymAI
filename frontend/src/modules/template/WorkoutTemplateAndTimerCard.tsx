import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  workoutTemplateApi,
  type ProgressionSuggestion,
  type SplitType,
  type WorkoutTemplateItem,
} from "./workoutTemplateApi";

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function WorkoutTemplateAndTimerCard() {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [templates, setTemplates] = useState<WorkoutTemplateItem[]>([]);
  const [name, setName] = useState("");
  const [splitType, setSplitType] = useState<SplitType>("PUSH_PULL_LEGS");
  const [exerciseName, setExerciseName] = useState("Barbell Squat");
  const [targetSets, setTargetSets] = useState("4");
  const [targetReps, setTargetReps] = useState("8");
  const [targetWeightKg, setTargetWeightKg] = useState("60");
  const [restPreset, setRestPreset] = useState(90);
  const [saving, setSaving] = useState(false);

  // Rest timer state
  const [remainingSec, setRemainingSec] = useState(90);
  const [timerRunning, setTimerRunning] = useState(false);

  // Progression check state
  const [checkRpe, setCheckRpe] = useState("7.0");
  const [suggestion, setSuggestion] = useState<ProgressionSuggestion | null>(null);

  const loadTemplates = useCallback(async () => {
    const list = await workoutTemplateApi.list();
    setTemplates(list);
  }, []);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const handleSelectRest = (sec: number) => {
    setRestPreset(sec);
    setRemainingSec(sec);
    setTimerRunning(false);
  };

  const handleCreateTemplate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await workoutTemplateApi.create({
        name: name.trim(),
        splitType,
        exercises: [
          {
            exerciseName: exerciseName.trim() || "Compound Lift",
            targetSets: Number(targetSets) || 3,
            targetReps: Number(targetReps) || 8,
            targetWeightKg: Number(targetWeightKg) || 20,
            restSeconds: restPreset,
          },
        ],
      });
      setName("");
      await loadTemplates();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await workoutTemplateApi.remove(id);
    if (ok) await loadTemplates();
  };

  const handleCheckProgression = async () => {
    const res = await workoutTemplateApi.checkProgression({
      currentWeightKg: Number(targetWeightKg) || 60,
      completedReps: Number(targetReps) || 8,
      targetReps: Number(targetReps) || 8,
      actualRpe: Number(checkRpe) || 7.5,
    });
    setSuggestion(res);
  };

  return (
    <section
      className="gymai-card"
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
    >
      <div className="gf-role-bar" style={{ padding: 0, border: 0, background: "transparent" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            {isEn ? "Workout Templates, Auto-Progression & Rest Timer" : "Giáo án mẫu, Tăng tạ tự động & Đồng hồ nghỉ (DB)"}
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
            {isEn
              ? "Save reusable workout templates, time rest intervals, and calculate next-session load."
              : "Lưu giáo án mẫu vào cơ sở dữ liệu, đếm ngược thời gian nghỉ giữa hiệp và tính mức tạ buổi tới."}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span className="gymai-chip tabular-nums" style={{ fontSize: 15, fontWeight: 600 }}>
            {formatClock(remainingSec)}
          </span>
          {[60, 90, 120].map((sec) => (
            <button
              key={sec}
              type="button"
              className={`gf-pill-btn ${restPreset === sec ? "is-selected" : ""}`}
              onClick={() => handleSelectRest(sec)}
            >
              {sec}s
            </button>
          ))}
          <button
            type="button"
            className="gf-pill-btn is-selected"
            onClick={() => {
              if (remainingSec === 0) setRemainingSec(restPreset);
              setTimerRunning((v) => !v);
            }}
          >
            {timerRunning ? (isEn ? "Pause" : "Tạm dừng") : isEn ? "Start" : "Bắt đầu"}
          </button>
          <button
            type="button"
            className="gf-pill-btn"
            onClick={() => {
              setTimerRunning(false);
              setRemainingSec(restPreset);
            }}
          >
            {isEn ? "Reset" : "Đặt lại"}
          </button>
        </div>
      </div>

      <form onSubmit={handleCreateTemplate} className="gf-inline-grid" style={{ alignItems: "end" }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
          <span>{isEn ? "Template name" : "Tên giáo án mẫu"}</span>
          <input
            className="input"
            placeholder={isEn ? "e.g. Lower Strength A" : "vd: Thân dưới sức mạnh A"}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
          <span>{isEn ? "Split" : "Nhóm lịch"}</span>
          <select className="select" value={splitType} onChange={(e) => setSplitType(e.target.value as SplitType)}>
            <option value="FULL_BODY">Full Body</option>
            <option value="UPPER_LOWER">Upper / Lower</option>
            <option value="PUSH_PULL_LEGS">Push / Pull / Legs</option>
            <option value="CUSTOM">{isEn ? "Custom" : "Tùy chỉnh"}</option>
          </select>
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
          <span>{isEn ? "Main exercise" : "Bài tập chính"}</span>
          <input className="input" value={exerciseName} onChange={(e) => setExerciseName(e.target.value)} />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
          <span>{isEn ? "Sets × Reps" : "Hiệp × Rep"}</span>
          <div style={{ display: "flex", gap: 6 }}>
            <input className="input" type="number" value={targetSets} onChange={(e) => setTargetSets(e.target.value)} />
            <input className="input" type="number" value={targetReps} onChange={(e) => setTargetReps(e.target.value)} />
          </div>
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
          <span>{isEn ? "Load (kg) / RPE" : "Tạ (kg) / RPE"}</span>
          <div style={{ display: "flex", gap: 6 }}>
            <input className="input" type="number" step="0.5" value={targetWeightKg} onChange={(e) => setTargetWeightKg(e.target.value)} />
            <input className="input" type="number" step="0.5" value={checkRpe} onChange={(e) => setCheckRpe(e.target.value)} />
          </div>
        </label>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            type="submit"
            disabled={saving}
            className="gymai-btn gymai-btn--primary"
            style={{ minHeight: 38, padding: "0 14px", borderRadius: 8, fontWeight: 500, cursor: "pointer" }}
          >
            {saving ? (isEn ? "Saving..." : "Đang lưu...") : isEn ? "Save" : "Lưu mẫu"}
          </button>
          <button
            type="button"
            className="gf-pill-btn"
            style={{ minHeight: 38 }}
            onClick={() => void handleCheckProgression()}
          >
            {isEn ? "Check +kg" : "Gợi ý tạ"}
          </button>
        </div>
      </form>

      {suggestion && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: 8,
            border: "1px solid var(--border-subtle, #e5e7eb)",
            fontSize: 13,
            color: "var(--text-secondary)",
          }}
        >
          <strong className="tabular-nums" style={{ color: "var(--text-primary)", fontWeight: 600 }}>
            {suggestion.action} → {suggestion.suggestedWeightKg} kg:{" "}
          </strong>
          {isEn ? suggestion.reasonEn : suggestion.reasonVi}
        </div>
      )}

      {templates.length > 0 && (
        <div className="gymai-table-wrap">
          <table className="gymai-table">
            <thead>
              <tr>
                <th>{isEn ? "Template" : "Tên giáo án"}</th>
                <th>{isEn ? "Split" : "Nhóm lịch"}</th>
                <th>{isEn ? "Primary Lift" : "Bài tập chính"}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {templates.slice(0, 6).map((t) => {
                const ex = t.exercises[0];
                return (
                  <tr key={t.id}>
                    <td style={{ fontWeight: 500 }}>{t.name}</td>
                    <td>{t.splitType}</td>
                    <td className="tabular-nums">
                      {ex
                        ? `${ex.exerciseName} · ${ex.targetSets}×${ex.targetReps} @ ${ex.targetWeightKg} kg (${ex.restSeconds}s)`
                        : "—"}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button type="button" className="gf-pill-btn" onClick={() => void handleDelete(t.id)}>
                        {isEn ? "Delete" : "Xóa"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
