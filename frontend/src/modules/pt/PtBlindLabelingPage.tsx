import { TrainerConsensusCard } from "../review/TrainerConsensusCard";
import { useEffect, useState } from "react";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { Toast } from "../../shared/components/Toast";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { SegmentedTabs } from "../../shared/ui/GymFlowPrimitives";
import { EXERCISE_LABELS } from "../workout/workoutApi";
import { ERROR_TYPE_LABELS, ptApi, type BlindEvalTaskDto, type MyLabelEntry, type VideoErrorTypeCode } from "./ptApi";
import { PtSkeletonCanvas } from "./PtSkeletonCanvas";

const ERROR_TYPES: VideoErrorTypeCode[] = ["SHALLOW_DEPTH", "KNEE_VALGUS", "BACK_ROUNDING", "ASYMMETRY"];
type BlindTab = "LABELING" | "CONSENSUS";

export function PtBlindLabelingPage() {
  const { locale, t } = useLocale();
  const isEn = locale === "en";
  const [pageTab, setPageTab] = useState<BlindTab>("LABELING");
  const [tasks, setTasks] = useState<BlindEvalTaskDto[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState<number | null>(null);
  const [labelMap, setLabelMap] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [toast, setToast] = useState<{ variant: "success" | "error"; message: string } | null>(null);

  const hydrateMapFromTask = (task: BlindEvalTaskDto) => {
    const next: Record<string, boolean> = {};
    for (let rep = 1; rep <= Math.max(1, task.repCount); rep++) {
      for (const errType of ERROR_TYPES) {
        next[`${rep}:${errType}`] = false;
      }
    }
    for (const existing of task.myLabels) {
      next[`${existing.repIndex}:${existing.errorType}`] = existing.isError;
    }
    setLabelMap(next);
  };

  useEffect(() => {
    let active = true;
    ptApi.listBlindEvalTasks()
      .then((res) => {
        if (!active) return;
        const list = res.data ?? [];
        setTasks(list);
        if (list.length > 0) {
          setSelectedVideoId(list[0].videoAnalysisId);
          hydrateMapFromTask(list[0]);
        }
      })
      .catch((err) => {
        if (active) setToast({ variant: "error", message: err instanceof ApiError ? err.message : t("Không thể tải danh sách video gắn nhãn.", "Could not load blind labeling tasks.") });
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const activeTask = tasks.find((t) => t.videoAnalysisId === selectedVideoId) ?? tasks[0] ?? null;

  const handleSaveLabels = async () => {
    if (!activeTask) return;
    const entries: MyLabelEntry[] = [];
    for (let rep = 1; rep <= Math.max(1, activeTask.repCount); rep++) {
      for (const errType of ERROR_TYPES) {
        entries.push({ repIndex: rep, errorType: errType, isError: Boolean(labelMap[`${rep}:${errType}`]) });
      }
    }
    setSaving(true);
    try {
      const res = await ptApi.submitBlindLabels(activeTask.videoAnalysisId, entries);
      if (res.data) {
        const refreshed = await ptApi.listBlindEvalTasks();
        if (refreshed.data) {
          setTasks(refreshed.data);
          const updatedTask = refreshed.data.find((x) => x.videoAnalysisId === activeTask.videoAnalysisId);
          if (updatedTask) hydrateMapFromTask(updatedTask);
        } else {
          setTasks((prev) => prev.map((t) => (t.videoAnalysisId === activeTask.videoAnalysisId ? { ...t, myLabels: res.data! } : t)));
        }
        setToast({ variant: "success", message: t(`Đã lưu nhãn chuẩn cho Mẫu ẩn danh #${activeTask.videoAnalysisId}.`, `Saved ground-truth labels for Blind Sample #${activeTask.videoAnalysisId}.`) });
      }
    } catch (err) {
      setToast({ variant: "error", message: err instanceof ApiError ? err.message : t("Không thể lưu nhãn đánh giá.", "Could not save labels.") });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell
      role="TRAINER"
      title={t("Gắn nhãn đánh giá ẩn danh", "Blind AI Evaluation Labeling")}
      subtitle={t(
        "Quan sát khung xương 2D và đánh dấu Có lỗi / Không lỗi độc lập. Thông tin hội viên và kết quả AI được ẩn hoàn toàn để đảm bảo khách quan.",
        "Inspect 2D skeletons and label Fault / Clean independently. Member identity and AI predictions are hidden for unbiased evaluation."
      )}
    >
      {toast && <div style={{ marginBottom: 18 }}><Toast variant={toast.variant} message={toast.message} onClose={() => setToast(null)} /></div>}
      <div className="gf-workspace">
        <SegmentedTabs
          active={pageTab}
          onChange={setPageTab}
          tabs={[
            {
              key: "LABELING",
              label: isEn ? "Blind Labeling" : "Gắn nhãn ẩn danh",
              badge: tasks.filter((t) => t.myLabels.length === 0).length || undefined,
            },
            {
              key: "CONSENSUS",
              label: isEn ? "Trainer Consensus" : "Đồng thuận HLV",
            },
          ]}
        />

        {pageTab === "CONSENSUS" ? (
          <TrainerConsensusCard />
        ) : loading ? (
        <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>{t("Đang tải tập mẫu đánh giá...", "Loading evaluation tasks...")}</p>
      ) : !activeTask ? (
        <div className="gymai-card"><div className="gymai-auth-notice">{t("Chưa có video nào được Quản trị viên đưa vào tập mẫu đánh giá.", "No videos have been added to the evaluation set by an Admin yet.")}</div></div>
      ) : (
        <div className="gymai-posture-grid">
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {tasks.map((task) => {
              const isSelected = task.videoAnalysisId === activeTask.videoAnalysisId;
              const labeled = task.myLabels.length > 0;
              return (
                <button
                  key={task.videoAnalysisId} type="button"
                  onClick={() => { setSelectedVideoId(task.videoAnalysisId); hydrateMapFromTask(task); }}
                  style={{
                    textAlign: "left", padding: 16, borderRadius: 12,
                    background: isSelected ? "var(--bg-demo-box)" : "var(--bg-card)",
                    border: isSelected ? "1px solid var(--brand-orange)" : "1px solid var(--border-subtle)",
                    color: "var(--text-primary)", cursor: "pointer", display: "flex", flexDirection: "column", gap: 6,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <strong>{t("Mẫu ẩn danh", "Blind Sample")} #{task.videoAnalysisId}</strong>
                    <span className={`gymai-chip gymai-chip--${labeled ? "success" : "warning"}`}>{labeled ? t("Đã gắn nhãn", "Labeled") : t("Chưa gắn nhãn", "Unlabeled")}</span>
                  </div>
                  <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                    {EXERCISE_LABELS[task.exercise] ?? task.exercise} · {task.repCount} rep
                  </div>
                </button>
              );
            })}
          </div>

          <section className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
                {t("Mẫu ẩn danh", "Blind Sample")} #{activeTask.videoAnalysisId} · {EXERCISE_LABELS[activeTask.exercise] ?? activeTask.exercise}
              </h2>
              <span className="gymai-chip gymai-chip--info">{t("Mù hoàn toàn (Strict Blind Mode)", "Strict Blind Mode")}</span>
            </div>

            <div className="gymai-auth-notice" style={{ fontSize: 13 }}>
              {activeTask.agreementRevealed ? (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <span>
                    <strong>{t("Độ đồng thuận liên đánh giá (Inter-Rater Agreement):", "Inter-Rater Agreement:")}</strong>{" "}
                    <span className="tabular-nums">
                      {activeTask.interRaterAgreementPct != null
                        ? `${activeTask.interRaterAgreementPct}%`
                        : t("Đang chờ thêm HLV thứ 2 chấm để tính % đồng thuận", "Waiting for a 2nd trainer to compute agreement %")}
                    </span>
                  </span>
                  <span className="gymai-chip gymai-chip--success tabular-nums">
                    {activeTask.raterCount ?? 1} {t("HLV đã gắn nhãn", "trainers labeled")}
                  </span>
                </div>
              ) : (
                <span>
                  {t(
                    "Chế độ mù hoàn toàn đang bật: tên hội viên, kết luận AI và % đồng thuận được ẩn cho tới khi bạn gửi nhãn.",
                    "Strict Blind Mode active: member name, AI verdict, and agreement % stay hidden until you submit labels."
                  )}
                </span>
              )}
            </div>

            <PtSkeletonCanvas frames={activeTask.frames} fps={activeTask.fps} label={`${t("Mẫu ẩn danh", "Blind Sample")} #${activeTask.videoAnalysisId}`} />

            {Array.from({ length: Math.max(1, activeTask.repCount) }, (_, idx) => idx + 1).map((repIndex) => (
              <div key={repIndex} style={{ padding: 14, borderRadius: 12, background: "var(--bg-surface)", border: "1px solid var(--border-subtle)", display: "flex", flexDirection: "column", gap: 10 }}>
                <strong style={{ fontSize: 14 }}>{t("Nhịp tập", "Rep")} {repIndex}</strong>
                <div style={{ display: "grid", gap: 8 }}>
                  {ERROR_TYPES.map((errType) => {
                    const key = `${repIndex}:${errType}`;
                    const isErr = Boolean(labelMap[key]);
                    return (
                      <div key={errType} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                        <span style={{ fontSize: 13 }}>{ERROR_TYPE_LABELS[errType]}</span>
                        <div style={{ display: "flex", gap: 6 }}>
                          <Button type="button" variant={!isErr ? "primary" : "secondary"} size="sm" onClick={() => setLabelMap((prev) => ({ ...prev, [key]: false }))}>
                            {t("✓ Không lỗi", "✓ Clean")}
                          </Button>
                          <Button type="button" variant={isErr ? "danger" : "secondary"} size="sm" onClick={() => setLabelMap((prev) => ({ ...prev, [key]: true }))}>
                            {t("✕ Có lỗi", "✕ Fault")}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <Button type="button" variant="primary" size="md" loading={saving} onClick={() => void handleSaveLabels()}>
                {t("Lưu nhãn đánh giá", "Save Labels")}
              </Button>
            </div>
          </section>
        </div>
      )}
      </div>
    </AppShell>
  );
}
