import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Toast } from "../../shared/components/Toast";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  EmptyState,
  SectionCard,
  SegmentedTabs,
  StatTile,
  StatusBadge,
} from "../../shared/ui/GymFlowPrimitives";
import {
  adminKbTelemetryApi,
  type AiTelemetryResponse,
  type KbAuditHistoryItem,
  type KbExerciseThresholdItem,
  type KbFaultRuleItem,
} from "./adminKbTelemetryApi";
import {
  compareDryRunVerdicts,
  type DryRunFaultCode,
  type KbDryRunSample,
} from "./kbDryRunHelper";

type AdminKbTab = "FAULTS" | "THRESHOLDS" | "HISTORY";

export function AdminKbPage() {
  const { locale, t } = useLocale();
  const isEn = locale === "en";
  const [tab, setTab] = useState<AdminKbTab>("FAULTS");
  const [query, setQuery] = useState("");
  const [faults, setFaults] = useState<KbFaultRuleItem[]>([]);
  const [exercises, setExercises] = useState<KbExerciseThresholdItem[]>([]);
  const [history, setHistory] = useState<KbAuditHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ variant: "success" | "error"; message: string } | null>(null);

  const [editingFault, setEditingFault] = useState<KbFaultRuleItem | null>(null);
  const [editingEx, setEditingEx] = useState<KbExerciseThresholdItem | null>(null);
  const [baselineEx, setBaselineEx] = useState<KbExerciseThresholdItem | null>(null);
  const [dryRunSample, setDryRunSample] = useState<KbDryRunSample>({
    measuredAngleDeg: 88,
    observedRomDeg: 65,
    torsoLeanDeg: 32,
  });

  const loadRules = useCallback(async (q?: string) => {
    setLoading(true);
    try {
      const [data, hist] = await Promise.all([
        adminKbTelemetryApi.listKbRules(q),
        adminKbTelemetryApi.listKbRuleHistory(25),
      ]);
      setFaults(data.faults);
      setExercises(data.exercises);
      setHistory(hist);
    } catch (err) {
      setToast({
        variant: "error",
        message: err instanceof ApiError ? err.message : t("Không thể tải quy tắc Kho kiến thức.", "Failed to load KB rules."),
      });
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void loadRules();
  }, [loadRules]);

  const startEditingExercise = (ex: KbExerciseThresholdItem) => {
    setBaselineEx({ ...ex });
    setEditingEx({ ...ex });
    setDryRunSample({
      measuredAngleDeg: ex.targetAngleDeg,
      observedRomDeg: ex.minRomDeg + 5,
      torsoLeanDeg: ex.torsoLeanMaxDeg != null ? Math.max(5, ex.torsoLeanMaxDeg - 5) : null,
    });
  };

  const dryRunComparison =
    editingEx && baselineEx
      ? compareDryRunVerdicts(baselineEx, editingEx, dryRunSample)
      : null;

  const formatFaultCode = (code: DryRunFaultCode) => {
    if (code === "INSUFFICIENT_ROM") return t("Biên độ ROM chưa đủ", "Insufficient ROM");
    if (code === "SHALLOW_DEPTH") return t("Chưa đạt góc mục tiêu", "Shallow Depth");
    return t("Gập thân vượt ngưỡng", "Torso Lean Exceeded");
  };

  const handleSaveFault = async () => {
    if (!editingFault) return;
    setSavingId(`fault-${editingFault.id}`);
    try {
      const updated = await adminKbTelemetryApi.updateFaultRule(editingFault.id, {
        nameVi: editingFault.nameVi,
        nameEn: editingFault.nameEn,
        fixVi: editingFault.fixVi,
        fixEn: editingFault.fixEn,
      });
      if (updated) {
        setFaults((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
        setEditingFault(null);
        void adminKbTelemetryApi.listKbRuleHistory(25).then(setHistory);
        setToast({
          variant: "success",
          message: t("Đã cập nhật quy tắc lỗi và ghi nhật ký kiểm toán.", "Updated fault rule and logged audit event."),
        });
      }
    } catch (err) {
      setToast({
        variant: "error",
        message: err instanceof ApiError ? err.message : isEn ? "Update failed." : "Cập nhật thất bại.",
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveExercise = async () => {
    if (!editingEx) return;
    setSavingId(`ex-${editingEx.code}`);
    try {
      const updated = await adminKbTelemetryApi.updateExerciseThreshold(editingEx.code, {
        targetAngleDeg: editingEx.targetAngleDeg,
        minRomDeg: editingEx.minRomDeg,
        torsoLeanMaxDeg: editingEx.torsoLeanMaxDeg,
      });
      if (updated) {
        setExercises((prev) => prev.map((e) => (e.code === updated.code ? updated : e)));
        setEditingEx(null);
        setBaselineEx(null);
        void adminKbTelemetryApi.listKbRuleHistory(25).then(setHistory);
        setToast({
          variant: "success",
          message: t("Đã cập nhật ngưỡng góc khớp cho Rule Engine.", "Updated joint angle thresholds."),
        });
      }
    } catch (err) {
      setToast({
        variant: "error",
        message: err instanceof ApiError ? err.message : isEn ? "Update failed." : "Cập nhật thất bại.",
      });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <AppShell
      role="ADMIN"
      title={isEn ? "Knowledge Base & Rule Engine CMS" : "Quản trị Kho kiến thức & Rule Engine"}
      subtitle={
        isEn
          ? "Edit live joint angle thresholds and bilingual coaching cues directly used by the biomechanics Rule Engine."
          : "Chỉnh sửa trực tiếp ngưỡng góc khớp và hướng dẫn sửa lỗi song ngữ đang áp dụng cho Rule Engine."
      }
    >
      {toast && (
        <div style={{ marginBottom: 16 }}>
          <Toast variant={toast.variant} message={toast.message} onClose={() => setToast(null)} />
        </div>
      )}

      <div className="gf-workspace">
        <SegmentedTabs
          active={tab}
          onChange={setTab}
          tabs={[
            { key: "FAULTS", label: t("Hướng dẫn sửa lỗi (VI/EN)", "Fault Cues (VI/EN)"), badge: faults.length || undefined },
            { key: "THRESHOLDS", label: t("Ngưỡng góc khớp bài tập", "Joint Angle Thresholds"), badge: exercises.length || undefined },
            { key: "HISTORY", label: t("Lịch sử chỉnh sửa luật", "Rule Edit History"), badge: history.length || undefined },
          ]}
        />

        {loading ? (
          <p className="gf-card__sub">{isEn ? "Loading knowledge base..." : "Đang tải Kho kiến thức..."}</p>
        ) : tab === "FAULTS" ? (
          <SectionCard
            title={isEn ? "Biomechanical Fault Rules" : "Danh mục lỗi kỹ thuật & cách khắc phục"}
            subtitle={isEn ? "Every save writes an audit record to system_audit_events." : "Mỗi lần lưu đều tự động ghi vết vào nhật ký kiểm toán."}
          >
            {editingFault && (
              <div className="gf-callout gf-stack">
                <strong>
                  {editingFault.patternCode} · {editingFault.errorType}
                </strong>
                <div className="gf-form-grid">
                  <label className="gf-field">
                    <span className="gf-field__label">{t("Tên lỗi (VI)", "Fault Name (VI)")}</span>
                    <input
                      className="input"
                      value={editingFault.nameVi}
                      onChange={(e) => setEditingFault({ ...editingFault, nameVi: e.target.value })}
                    />
                  </label>
                  <label className="gf-field">
                    <span className="gf-field__label">{t("Tên lỗi (EN)", "Fault Name (EN)")}</span>
                    <input
                      className="input"
                      value={editingFault.nameEn ?? ""}
                      onChange={(e) => setEditingFault({ ...editingFault, nameEn: e.target.value })}
                    />
                  </label>
                </div>
                <label className="gf-field">
                  <span className="gf-field__label">{t("Hướng dẫn sửa lỗi (VI)", "Coaching Cue (VI)")}</span>
                  <textarea
                    className="input"
                    rows={2}
                    value={editingFault.fixVi}
                    onChange={(e) => setEditingFault({ ...editingFault, fixVi: e.target.value })}
                  />
                </label>
                <label className="gf-field">
                  <span className="gf-field__label">{t("Hướng dẫn sửa lỗi (EN)", "Coaching Cue (EN)")}</span>
                  <textarea
                    className="input"
                    rows={2}
                    value={editingFault.fixEn ?? ""}
                    onChange={(e) => setEditingFault({ ...editingFault, fixEn: e.target.value })}
                  />
                </label>
                <div className="gf-inline-row" style={{ justifyContent: "flex-end" }}>
                  <button type="button" className="gf-btn gf-btn--sm" onClick={() => setEditingFault(null)}>
                    {isEn ? "Cancel" : "Hủy"}
                  </button>
                  <button
                    type="button"
                    className="gf-btn gf-btn--sm gf-btn--primary"
                    disabled={savingId === `fault-${editingFault.id}`}
                    onClick={() => void handleSaveFault()}
                  >
                    {isEn ? "Save rule" : "Lưu quy tắc"}
                  </button>
                </div>
              </div>
            )}

            {faults.length === 0 ? (
              <EmptyState title={isEn ? "No fault rules found" : "Chưa có quy tắc lỗi"} />
            ) : (
              <div className="gymai-table-wrap">
                <table className="gymai-table">
                  <thead>
                    <tr>
                      <th>Pattern</th>
                      <th>Error Type</th>
                      <th>{isEn ? "Title (VI / EN)" : "Tên lỗi (VI / EN)"}</th>
                      <th>{isEn ? "Fix Cue" : "Hướng dẫn sửa"}</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {faults.map((f) => (
                      <tr key={f.id}>
                        <td><StatusBadge tone="neutral" dot={false}>{f.patternCode}</StatusBadge></td>
                        <td style={{ fontWeight: 600 }}>{f.errorType}</td>
                        <td>
                          <div>{f.nameVi}</div>
                          {f.nameEn && <div className="gf-card__sub">{f.nameEn}</div>}
                        </td>
                        <td style={{ maxWidth: 340, fontSize: 13 }}>{isEn && f.fixEn ? f.fixEn : f.fixVi}</td>
                        <td>
                          <button type="button" className="gf-btn gf-btn--sm" onClick={() => setEditingFault({ ...f })}>
                            {isEn ? "Edit" : "Sửa"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        ) : (
          <SectionCard
            title={isEn ? "Exercise Angle Thresholds" : "Ngưỡng góc khớp theo bài tập"}
            actions={
              <div className="gf-inline-row">
                <input
                  className="input"
                  style={{ minWidth: 200 }}
                  placeholder={isEn ? "Search code or name..." : "Tìm mã hoặc tên bài tập..."}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <button type="button" className="gf-btn gf-btn--sm" onClick={() => void loadRules(query)}>
                  {isEn ? "Filter" : "Lọc"}
                </button>
              </div>
            }
          >
            {editingEx && (
              <div className="gf-callout gf-stack">
                <strong>
                  {editingEx.code} — {isEn ? editingEx.nameEn : editingEx.nameVi}
                </strong>
                <div className="gf-form-grid">
                  <label className="gf-field">
                    <span className="gf-field__label">{isEn ? "Target Angle (°)" : "Góc mục tiêu (°)"}</span>
                    <input
                      className="input"
                      type="number"
                      step="1"
                      min={10}
                      max={180}
                      value={editingEx.targetAngleDeg}
                      onChange={(e) => setEditingEx({ ...editingEx, targetAngleDeg: Number(e.target.value) })}
                    />
                  </label>
                  <label className="gf-field">
                    <span className="gf-field__label">{isEn ? "Min ROM (°)" : "Biên độ ROM tối thiểu (°)"}</span>
                    <input
                      className="input"
                      type="number"
                      step="1"
                      min={5}
                      max={180}
                      value={editingEx.minRomDeg}
                      onChange={(e) => setEditingEx({ ...editingEx, minRomDeg: Number(e.target.value) })}
                    />
                  </label>
                  <label className="gf-field">
                    <span className="gf-field__label">{isEn ? "Max Torso Lean (°)" : "Góc gập thân tối đa (°)"}</span>
                    <input
                      className="input"
                      type="number"
                      step="1"
                      min={5}
                      max={90}
                      value={editingEx.torsoLeanMaxDeg ?? ""}
                      onChange={(e) =>
                        setEditingEx({
                          ...editingEx,
                          torsoLeanMaxDeg: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                    />
                  </label>
                </div>
                <div className="gf-inline-row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                  <span className="gf-field__label">
                    {t("Chiều đo rep:", "Rep peak mode:")} <strong>{editingEx.repPeak ?? "MIN_ANGLE"}</strong>
                  </span>
                </div>

                {/* Dry-run góc khớp trước khi lưu */}
                <div
                  className="gymai-card"
                  style={{ padding: 14, borderStyle: "dashed" }}
                >
                  <div
                    className="gf-inline-row"
                    style={{ justifyContent: "space-between", marginBottom: 10, flexWrap: "wrap", gap: 8 }}
                  >
                    <strong>{t("Thử luật nhanh (Dry-run góc khớp)", "Quick Rule Dry-Run (Joint Angle)")}</strong>
                    <div className="gf-inline-row">
                      <button
                        type="button"
                        className="gf-btn gf-btn--sm"
                        onClick={() =>
                          setDryRunSample({
                            measuredAngleDeg: editingEx.targetAngleDeg,
                            observedRomDeg: editingEx.minRomDeg + 8,
                            torsoLeanDeg:
                              editingEx.torsoLeanMaxDeg != null
                                ? Math.max(5, editingEx.torsoLeanMaxDeg - 4)
                                : null,
                          })
                        }
                      >
                        {t("Mẫu đạt chuẩn", "Pass sample")}
                      </button>
                      <button
                        type="button"
                        className="gf-btn gf-btn--sm"
                        onClick={() =>
                          setDryRunSample({
                            measuredAngleDeg:
                              (editingEx.repPeak ?? "MIN_ANGLE") === "MAX_ANGLE"
                                ? Math.max(10, editingEx.targetAngleDeg - 15)
                                : Math.min(180, editingEx.targetAngleDeg + 15),
                            observedRomDeg: Math.max(5, editingEx.minRomDeg - 6),
                            torsoLeanDeg:
                              editingEx.torsoLeanMaxDeg != null
                                ? editingEx.torsoLeanMaxDeg + 6
                                : null,
                          })
                        }
                      >
                        {t("Mẫu biên độ nông", "Shallow sample")}
                      </button>
                    </div>
                  </div>

                  <div className="gf-form-grid">
                    <label className="gf-field">
                      <span className="gf-field__label">{t("Góc khớp đo được (°)", "Measured Angle (°)")}</span>
                      <input
                        className="input tabular-nums"
                        type="number"
                        step="1"
                        min={0}
                        max={180}
                        value={dryRunSample.measuredAngleDeg}
                        onChange={(e) =>
                          setDryRunSample({ ...dryRunSample, measuredAngleDeg: Number(e.target.value) })
                        }
                      />
                    </label>
                    <label className="gf-field">
                      <span className="gf-field__label">{t("Biên độ ROM quan sát (°)", "Observed ROM (°)")}</span>
                      <input
                        className="input tabular-nums"
                        type="number"
                        step="1"
                        min={0}
                        max={180}
                        value={dryRunSample.observedRomDeg}
                        onChange={(e) =>
                          setDryRunSample({ ...dryRunSample, observedRomDeg: Number(e.target.value) })
                        }
                      />
                    </label>
                    {editingEx.torsoLeanMaxDeg != null && (
                      <label className="gf-field">
                        <span className="gf-field__label">{t("Góc gập thân mẫu (°)", "Sample Torso Lean (°)")}</span>
                        <input
                          className="input tabular-nums"
                          type="number"
                          step="1"
                          min={0}
                          max={90}
                          value={dryRunSample.torsoLeanDeg ?? 0}
                          onChange={(e) =>
                            setDryRunSample({
                              ...dryRunSample,
                              torsoLeanDeg: e.target.value === "" ? null : Number(e.target.value),
                            })
                          }
                        />
                      </label>
                    )}
                  </div>

                  {dryRunComparison && (
                    <div
                      className="gf-inline-row"
                      style={{ marginTop: 12, justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}
                    >
                      <div className="gf-inline-row">
                        <span className="gf-field__label">{t("Ngưỡng hiện tại:", "Current rule:")}</span>
                        <StatusBadge tone={dryRunComparison.current.passed ? "ok" : "danger"}>
                          {dryRunComparison.current.passed
                            ? t("Đạt (PASS)", "PASS")
                            : dryRunComparison.current.faults.map(formatFaultCode).join(", ")}
                        </StatusBadge>
                      </div>
                      <div className="gf-inline-row">
                        <span className="gf-field__label">{t("Ngưỡng mới:", "Draft rule:")}</span>
                        <StatusBadge tone={dryRunComparison.draft.passed ? "ok" : "warn"}>
                          {dryRunComparison.draft.passed
                            ? t("Đạt (PASS)", "PASS")
                            : dryRunComparison.draft.faults.map(formatFaultCode).join(", ")}
                        </StatusBadge>
                        {dryRunComparison.changed && (
                          <StatusBadge tone="accent" dot={false}>
                            {t("Thay đổi kết quả", "Verdict changed")}
                          </StatusBadge>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="gf-inline-row" style={{ justifyContent: "flex-end" }}>
                  <button
                    type="button"
                    className="gf-btn gf-btn--sm"
                    onClick={() => {
                      setEditingEx(null);
                      setBaselineEx(null);
                    }}
                  >
                    {t("Hủy", "Cancel")}
                  </button>
                  <button
                    type="button"
                    className="gf-btn gf-btn--sm gf-btn--primary"
                    disabled={savingId === `ex-${editingEx.code}`}
                    onClick={() => void handleSaveExercise()}
                  >
                    {t("Lưu ngưỡng góc", "Save thresholds")}
                  </button>
                </div>
              </div>
            )}

            <div className="gymai-table-wrap">
              <table className="gymai-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>{isEn ? "Exercise" : "Bài tập"}</th>
                    <th>{isEn ? "Joint" : "Khớp chính"}</th>
                    <th>Target (°)</th>
                    <th>Min ROM (°)</th>
                    <th>Torso Max (°)</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {exercises.map((ex) => (
                    <tr key={ex.code}>
                      <td className="tabular-nums" style={{ fontWeight: 600 }}>{ex.code}</td>
                      <td>{isEn ? ex.nameEn : ex.nameVi}</td>
                      <td>{ex.primaryJoint}</td>
                      <td className="tabular-nums">{ex.targetAngleDeg}°</td>
                      <td className="tabular-nums">{ex.minRomDeg}°</td>
                      <td className="tabular-nums">{ex.torsoLeanMaxDeg != null ? `${ex.torsoLeanMaxDeg}°` : "—"}</td>
                      <td>
                        <button type="button" className="gf-btn gf-btn--sm" onClick={() => startEditingExercise(ex)}>
                          {t("Sửa", "Edit")}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        )}

        {!loading && tab === "HISTORY" && (
          <SectionCard
            title={t("Lịch sử chỉnh sửa luật KB", "KB Rule Edit History")}
            subtitle={t(
              "Kéo trực tiếp từ nhật ký system_audit_events cho kb_faults và kb_exercises.",
              "Pulled directly from system_audit_events for kb_faults and kb_exercises."
            )}
            actions={
              <button type="button" className="gf-btn gf-btn--sm" onClick={() => void loadRules(query)}>
                {t("Làm mới", "Refresh")}
              </button>
            }
          >
            {history.length === 0 ? (
              <EmptyState
                title={t("Chưa có lịch sử chỉnh sửa luật", "No rule edit history yet")}
                description={t(
                  "Mọi thao tác cập nhật lỗi hoặc ngưỡng góc khớp sẽ được ghi lại tại đây.",
                  "Every fault cue or joint threshold update will appear here."
                )}
              />
            ) : (
              <div className="gymai-table-wrap">
                <table className="gymai-table">
                  <thead>
                    <tr>
                      <th>{t("Thời gian", "Time")}</th>
                      <th>{t("Người sửa", "Actor")}</th>
                      <th>{t("Thao tác", "Action")}</th>
                      <th>{t("Đối tượng", "Target")}</th>
                      <th>{t("Chi tiết", "Detail")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((item) => (
                      <tr key={item.id}>
                        <td className="tabular-nums" style={{ fontSize: 12, whiteSpace: "nowrap" }}>
                          {item.createdAt.slice(0, 19).replace("T", " ")}
                        </td>
                        <td style={{ fontWeight: 500 }}>{item.actorName}</td>
                        <td>
                          <StatusBadge tone="accent" dot={false}>
                            {item.actionCode}
                          </StatusBadge>
                        </td>
                        <td className="tabular-nums">
                          {item.entityName}
                          {item.entityId ? ` #${item.entityId}` : ""}
                        </td>
                        <td style={{ color: "var(--text-secondary)" }}>{item.detail ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        )}
      </div>
    </AppShell>
  );
}

export function AdminAiTelemetryCard() {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [telemetry, setTelemetry] = useState<AiTelemetryResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await adminKbTelemetryApi.getAiTelemetry();
    setTelemetry(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <SectionCard
      title={isEn ? "AI Orchestrator Telemetry" : "Giám sát hiệu năng AI Orchestrator"}
      subtitle={
        isEn
          ? "Latency (ms) and model fallback ratio logged from GymAiOrchestrator."
          : "Độ trễ (ms) và tỷ lệ fallback mô hình ghi nhận từ GymAiOrchestrator."
      }
      actions={
        <button type="button" className="gf-btn gf-btn--sm" onClick={() => void load()}>
          {isEn ? "Refresh" : "Làm mới"}
        </button>
      }
    >
      {loading && !telemetry ? (
        <p className="gf-card__sub">{isEn ? "Loading AI telemetry..." : "Đang tải số liệu AI..."}</p>
      ) : (
        <div className="gf-stack">
          <div className="gf-bento-grid">
            <StatTile label={isEn ? "Total AI Calls" : "Tổng lượt gọi AI"} value={telemetry?.totalCalls ?? 0} tone="accent" />
            <StatTile label={isEn ? "Avg Latency" : "Độ trễ trung bình"} value={`${telemetry?.avgLatencyMs ?? 0} ms`} />
            <StatTile
              label={isEn ? "Fallback Rate" : "Tỷ lệ Fallback"}
              value={`${telemetry?.fallbackRatePct ?? 0}%`}
              tone={(telemetry?.fallbackRatePct ?? 0) > 25 ? "warn" : "ok"}
            />
            <StatTile
              label={isEn ? "Non-Success Rate" : "Tỷ lệ lỗi / fallback"}
              value={`${telemetry?.errorRatePct ?? 0}%`}
              tone={(telemetry?.errorRatePct ?? 0) > 15 ? "danger" : "ok"}
            />
          </div>

          {telemetry && telemetry.byFeature.length > 0 ? (
            <div className="gymai-table-wrap">
              <table className="gymai-table">
                <thead>
                  <tr>
                    <th>{isEn ? "Feature" : "Tính năng"}</th>
                    <th>{isEn ? "Calls" : "Số lượt"}</th>
                    <th>{isEn ? "Avg Latency" : "Độ trễ TB"}</th>
                    <th>{isEn ? "Fallback %" : "Tỷ lệ Fallback"}</th>
                  </tr>
                </thead>
                <tbody>
                  {telemetry.byFeature.map((row) => (
                    <tr key={row.feature}>
                      <td style={{ fontWeight: 600 }}>{row.feature}</td>
                      <td className="tabular-nums">{row.callCount}</td>
                      <td className="tabular-nums">{row.avgLatencyMs} ms</td>
                      <td className="tabular-nums">{row.fallbackRatePct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title={isEn ? "No AI calls logged yet" : "Chưa có lượt gọi AI nào được ghi nhận"}
              description={
                isEn
                  ? "Latency and fallback telemetry will appear automatically after AI Coach or Workout Parse runs."
                  : "Số liệu độ trễ và fallback sẽ tự động hiển thị sau khi có lượt gọi Trợ lý AI hoặc phân tích buổi tập."
              }
            />
          )}
        </div>
      )}
    </SectionCard>
  );
}
