import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  EmptyState,
  SectionCard,
  StatusBadge,
} from "../../shared/ui/GymFlowPrimitives";
import {
  sanitizeTemplateDrafts,
  type TemplateExerciseDraft,
} from "../../shared/ui/gymFlowHelpers";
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

function makeDraft(index: number): TemplateExerciseDraft {
  return {
    key: `ex-${Date.now()}-${index}`,
    exerciseName: index === 0 ? "Barbell Squat" : "",
    targetSets: 4,
    targetReps: 8,
    targetWeightKg: 60,
    restSeconds: 90,
  };
}

export function WorkoutTemplateAndTimerCard({
  onApplyTemplate,
}: {
  onApplyTemplate?: (template: WorkoutTemplateItem) => void;
}) {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [templates, setTemplates] = useState<WorkoutTemplateItem[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [splitType, setSplitType] = useState<SplitType>("PUSH_PULL_LEGS");
  const [drafts, setDrafts] = useState<TemplateExerciseDraft[]>(() => [makeDraft(0)]);
  const [saving, setSaving] = useState(false);

  // Sticky Rest Timer state
  const [restPreset, setRestPreset] = useState(90);
  const [remainingSec, setRemainingSec] = useState(90);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerExerciseLabel, setTimerExerciseLabel] = useState<string | null>(null);

  // Auto-progression check state
  const [checkWeight, setCheckWeight] = useState("60");
  const [checkReps, setCheckReps] = useState("8");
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

  const startRestCountdown = (sec: number, label?: string) => {
    setRestPreset(sec);
    setRemainingSec(sec);
    setTimerExerciseLabel(label ?? null);
    setTimerRunning(true);
  };

  const updateDraft = (key: string, patch: Partial<TemplateExerciseDraft>) => {
    setDrafts((prev) => prev.map((d) => (d.key === key ? { ...d, ...patch } : d)));
  };

  const handleCreateTemplate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const exercises = sanitizeTemplateDrafts(drafts);
    if (exercises.length === 0) return;

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        splitType,
        exercises,
      };
      if (editingId !== null) {
        await workoutTemplateApi.update(editingId, payload);
      } else {
        await workoutTemplateApi.create(payload);
      }
      setEditingId(null);
      setName("");
      setDrafts([makeDraft(0)]);
      await loadTemplates();
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (tpl: WorkoutTemplateItem) => {
    setEditingId(tpl.id);
    setName(tpl.name);
    setSplitType(tpl.splitType);
    setDrafts(
      tpl.exercises.length > 0
        ? tpl.exercises.map((ex, idx) => ({
            key: `edit-${tpl.id}-${idx}`,
            exerciseName: ex.exerciseName,
            targetSets: ex.targetSets,
            targetReps: ex.targetReps,
            targetWeightKg: ex.targetWeightKg,
            restSeconds: ex.restSeconds,
          }))
        : [makeDraft(0)]
    );
  };

  const handleDelete = async (id: number) => {
    const ok = await workoutTemplateApi.remove(id);
    if (ok) await loadTemplates();
  };

  const handleCheckProgression = async () => {
    const res = await workoutTemplateApi.checkProgression({
      currentWeightKg: Number(checkWeight) || 60,
      completedReps: Number(checkReps) || 8,
      targetReps: Number(checkReps) || 8,
      actualRpe: Number(checkRpe) || 7.5,
    });
    setSuggestion(res);
  };

  const showFloatingTimer = timerRunning || (remainingSec > 0 && remainingSec < restPreset);
  const timerPct = restPreset > 0 ? Math.round((remainingSec / restPreset) * 100) : 0;

  return (
    <>
      <SectionCard
        title={isEn ? "Multi-Exercise Templates, Auto-Progression & Rest Timer" : "Giáo án mẫu đa bài tập, Tăng tạ tự động & Đồng hồ nghỉ"}
        subtitle={
          isEn
            ? "Build multi-exercise templates saved to DB, launch rest timers per lift, and check next-session load."
            : "Tạo giáo án nhiều bài tập lưu DB, bấm đếm ngược thời gian nghỉ theo từng bài và kiểm tra mức tăng tạ."
        }
        actions={
          <div className="gf-inline-row">
            <StatusBadge tone={timerRunning ? "accent" : "neutral"} dot={timerRunning}>
              {formatClock(remainingSec)}
            </StatusBadge>
            {[60, 90, 120].map((sec) => (
              <button
                key={sec}
                type="button"
                className={`gf-btn gf-btn--sm ${restPreset === sec ? "gf-btn--primary" : ""}`}
                onClick={() => startRestCountdown(sec)}
              >
                {sec}s
              </button>
            ))}
          </div>
        }
      >
        <form onSubmit={handleCreateTemplate} className="gf-stack">
          <div className="gf-form-grid">
            <label className="gf-field">
              <span className="gf-field__label">{isEn ? "Template name" : "Tên giáo án mẫu"}</span>
              <input
                className="input"
                placeholder={isEn ? "e.g. Lower Strength A" : "vd: Thân dưới sức mạnh A"}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
            <label className="gf-field">
              <span className="gf-field__label">{isEn ? "Split type" : "Nhóm lịch"}</span>
              <select className="select" value={splitType} onChange={(e) => setSplitType(e.target.value as SplitType)}>
                <option value="FULL_BODY">Full Body</option>
                <option value="UPPER_LOWER">Upper / Lower</option>
                <option value="PUSH_PULL_LEGS">Push / Pull / Legs</option>
                <option value="CUSTOM">{isEn ? "Custom" : "Tùy chỉnh"}</option>
              </select>
            </label>
          </div>

          <div className="gf-stack">
            <div className="gf-inline-row gf-inline-row--between">
              <span className="gf-field__label">
                {isEn ? `Exercises (${drafts.length})` : `Danh sách bài tập (${drafts.length})`}
              </span>
              <button
                type="button"
                className="gf-btn gf-btn--sm"
                onClick={() => setDrafts((prev) => [...prev, makeDraft(prev.length)])}
              >
                + {isEn ? "Add exercise" : "Thêm bài tập"}
              </button>
            </div>

            {drafts.map((row) => (
              <div key={row.key} className="gf-ex-row">
                <input
                  className="input"
                  placeholder={isEn ? "Exercise name" : "Tên bài tập"}
                  value={row.exerciseName}
                  onChange={(e) => updateDraft(row.key, { exerciseName: e.target.value })}
                  required
                />
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={20}
                  title={isEn ? "Sets" : "Số hiệp"}
                  value={row.targetSets}
                  onChange={(e) => updateDraft(row.key, { targetSets: Number(e.target.value) })}
                />
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={100}
                  title="Reps"
                  value={row.targetReps}
                  onChange={(e) => updateDraft(row.key, { targetReps: Number(e.target.value) })}
                />
                <input
                  className="input"
                  type="number"
                  step="0.5"
                  min={0}
                  title="kg"
                  value={row.targetWeightKg}
                  onChange={(e) => updateDraft(row.key, { targetWeightKg: Number(e.target.value) })}
                />
                <input
                  className="input"
                  type="number"
                  step="15"
                  min={15}
                  title={isEn ? "Rest (s)" : "Nghỉ (giây)"}
                  value={row.restSeconds}
                  onChange={(e) => updateDraft(row.key, { restSeconds: Number(e.target.value) })}
                />
                <button
                  type="button"
                  className="gf-btn gf-btn--sm gf-btn--danger"
                  disabled={drafts.length <= 1}
                  onClick={() => setDrafts((prev) => prev.filter((d) => d.key !== row.key))}
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="gf-inline-row gf-inline-row--end">
            {editingId !== null && (
              <button
                type="button"
                className="gf-btn"
                onClick={() => {
                  setEditingId(null);
                  setName("");
                  setDrafts([makeDraft(0)]);
                }}
              >
                {isEn ? "Cancel edit" : "Hủy sửa"}
              </button>
            )}
            <button type="submit" disabled={saving} className="gf-btn gf-btn--primary">
              {saving
                ? isEn ? "Saving..." : "Đang lưu..."
                : editingId !== null
                  ? isEn ? "Update template" : "Cập nhật giáo án"
                  : isEn ? "Save template" : "Lưu giáo án mẫu"}
            </button>
          </div>
        </form>

        <div className="gf-divider-top gf-stack">
          <div className="gf-form-grid">
            <label className="gf-field">
              <span className="gf-field__label">{isEn ? "Current weight (kg)" : "Mức tạ hiện tại (kg)"}</span>
              <input className="input" type="number" step="0.5" value={checkWeight} onChange={(e) => setCheckWeight(e.target.value)} />
            </label>
            <label className="gf-field">
              <span className="gf-field__label">{isEn ? "Completed reps" : "Số rep hoàn thành"}</span>
              <input className="input" type="number" value={checkReps} onChange={(e) => setCheckReps(e.target.value)} />
            </label>
            <label className="gf-field">
              <span className="gf-field__label">{isEn ? "Actual RPE" : "RPE thực tế"}</span>
              <input className="input" type="number" step="0.5" value={checkRpe} onChange={(e) => setCheckRpe(e.target.value)} />
            </label>
            <button type="button" className="gf-btn" onClick={() => void handleCheckProgression()}>
              {isEn ? "Evaluate +2.5 kg" : "Kiểm tra tăng tạ"}
            </button>
          </div>

          {suggestion && (
            <div className="gf-callout">
              <strong className="tabular-nums">
                {suggestion.action} → {suggestion.suggestedWeightKg} kg:{" "}
              </strong>
              {isEn ? suggestion.reasonEn : suggestion.reasonVi}
            </div>
          )}
        </div>

        {templates.length === 0 ? (
          <EmptyState
            title={isEn ? "No saved workout templates" : "Chưa có giáo án mẫu nào"}
            description={isEn ? "Add exercises above and save your first reusable routine." : "Thêm danh sách bài tập ở trên và lưu mẫu buổi tập đầu tiên của bạn."}
          />
        ) : (
          <div className="gf-stack">
            {templates.slice(0, 6).map((t) => (
              <div key={t.id} className="gf-note-card">
                <div className="gf-inline-row gf-inline-row--between">
                  <div className="gf-inline-row">
                    <strong style={{ fontSize: 14, fontWeight: 600 }}>{t.name}</strong>
                    <StatusBadge tone="neutral" dot={false}>{t.splitType}</StatusBadge>
                  </div>
                  <div className="gf-inline-row">
                    {onApplyTemplate && (
                      <button
                        type="button"
                        className="gf-btn gf-btn--sm gf-btn--primary"
                        onClick={() => onApplyTemplate(t)}
                      >
                        {isEn ? "Apply to session" : "Áp dụng vào buổi tập"}
                      </button>
                    )}
                    <button
                      type="button"
                      className="gf-btn gf-btn--sm"
                      onClick={() => handleStartEdit(t)}
                    >
                      {isEn ? "Edit" : "Sửa"}
                    </button>
                    <button
                      type="button"
                      className="gf-btn gf-btn--sm gf-btn--danger"
                      onClick={() => void handleDelete(t.id)}
                    >
                      {isEn ? "Delete" : "Xóa"}
                    </button>
                  </div>
                </div>

                <div className="gf-stack" style={{ gap: 6 }}>
                  {t.exercises.map((ex) => (
                    <div key={ex.id} className="gf-inline-row" style={{ justifyContent: "space-between", fontSize: 13 }}>
                      <span className="tabular-nums">
                        <strong>{ex.exerciseName}</strong> · {ex.targetSets}×{ex.targetReps} @ {ex.targetWeightKg} kg
                      </span>
                      <button
                        type="button"
                        className="gf-btn gf-btn--sm"
                        onClick={() => startRestCountdown(ex.restSeconds, ex.exerciseName)}
                      >
                        {isEn ? `Rest ${ex.restSeconds}s` : `Nghỉ ${ex.restSeconds}s`}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {showFloatingTimer && (
        <aside className="gf-sticky-timer" aria-live="polite">
          <div className="gf-sticky-timer__row">
            <div>
              <div className="gf-field__label">
                {timerExerciseLabel ? `${isEn ? "Rest" : "Nghỉ"} · ${timerExerciseLabel}` : isEn ? "Rest Timer" : "Đồng hồ nghỉ"}
              </div>
              <div className="gf-sticky-timer__clock">{formatClock(remainingSec)}</div>
            </div>
            <div className="gf-inline-row">
              <button
                type="button"
                className="gf-btn gf-btn--sm gf-btn--primary"
                onClick={() => setTimerRunning((v) => !v)}
              >
                {timerRunning ? (isEn ? "Pause" : "Dừng") : isEn ? "Resume" : "Tiếp"}
              </button>
              <button
                type="button"
                className="gf-btn gf-btn--sm"
                onClick={() => {
                  setTimerRunning(false);
                  setRemainingSec(restPreset);
                  setTimerExerciseLabel(null);
                }}
              >
                {isEn ? "Close" : "Đóng"}
              </button>
            </div>
          </div>
          <div className="gf-progress-track">
            <div className="gf-progress-fill" style={{ width: `${timerPct}%` }} />
          </div>
        </aside>
      )}
    </>
  );
}
