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
  type KbExerciseThresholdItem,
  type KbFaultRuleItem,
} from "./adminKbTelemetryApi";

type AdminKbTab = "FAULTS" | "THRESHOLDS";

export function AdminKbPage() {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [tab, setTab] = useState<AdminKbTab>("FAULTS");
  const [query, setQuery] = useState("");
  const [faults, setFaults] = useState<KbFaultRuleItem[]>([]);
  const [exercises, setExercises] = useState<KbExerciseThresholdItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ variant: "success" | "error"; message: string } | null>(null);

  const [editingFault, setEditingFault] = useState<KbFaultRuleItem | null>(null);
  const [editingEx, setEditingEx] = useState<KbExerciseThresholdItem | null>(null);

  const loadRules = useCallback(async (q?: string) => {
    setLoading(true);
    try {
      const data = await adminKbTelemetryApi.listKbRules(q);
      setFaults(data.faults);
      setExercises(data.exercises);
    } catch (err) {
      setToast({
        variant: "error",
        message: err instanceof ApiError ? err.message : isEn ? "Failed to load KB rules." : "Không thể tải quy tắc Kho kiến thức.",
      });
    } finally {
      setLoading(false);
    }
  }, [isEn]);

  useEffect(() => {
    void loadRules();
  }, [loadRules]);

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
        setToast({
          variant: "success",
          message: isEn ? "Updated fault rule and logged audit event." : "Đã cập nhật quy tắc lỗi và ghi nhật ký kiểm toán.",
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
        setToast({
          variant: "success",
          message: isEn ? "Updated joint angle thresholds." : "Đã cập nhật ngưỡng góc khớp cho Rule Engine.",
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
            { key: "FAULTS", label: isEn ? "Fault Cues (VI/EN)" : "Hướng dẫn sửa lỗi (VI/EN)", badge: faults.length || undefined },
            { key: "THRESHOLDS", label: isEn ? "Joint Angle Thresholds" : "Ngưỡng góc khớp bài tập", badge: exercises.length || undefined },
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
                    <span className="gf-field__label">Tên lỗi (VI)</span>
                    <input
                      className="input"
                      value={editingFault.nameVi}
                      onChange={(e) => setEditingFault({ ...editingFault, nameVi: e.target.value })}
                    />
                  </label>
                  <label className="gf-field">
                    <span className="gf-field__label">Fault Name (EN)</span>
                    <input
                      className="input"
                      value={editingFault.nameEn ?? ""}
                      onChange={(e) => setEditingFault({ ...editingFault, nameEn: e.target.value })}
                    />
                  </label>
                </div>
                <label className="gf-field">
                  <span className="gf-field__label">Hướng dẫn sửa lỗi (VI)</span>
                  <textarea
                    className="input"
                    rows={2}
                    value={editingFault.fixVi}
                    onChange={(e) => setEditingFault({ ...editingFault, fixVi: e.target.value })}
                  />
                </label>
                <label className="gf-field">
                  <span className="gf-field__label">Coaching Cue (EN)</span>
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
                <div className="gf-inline-row" style={{ justifyContent: "flex-end" }}>
                  <button type="button" className="gf-btn gf-btn--sm" onClick={() => setEditingEx(null)}>
                    {isEn ? "Cancel" : "Hủy"}
                  </button>
                  <button
                    type="button"
                    className="gf-btn gf-btn--sm gf-btn--primary"
                    disabled={savingId === `ex-${editingEx.code}`}
                    onClick={() => void handleSaveExercise()}
                  >
                    {isEn ? "Save thresholds" : "Lưu ngưỡng góc"}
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
                        <button type="button" className="gf-btn gf-btn--sm" onClick={() => setEditingEx({ ...ex })}>
                          {isEn ? "Edit" : "Sửa"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
