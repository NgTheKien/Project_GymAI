import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { Toast } from "../../shared/components/Toast";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  EmptyState,
  SectionCard,
  SegmentedTabs,
  StatTile,
  StatusBadge,
  type SemanticTone,
} from "../../shared/ui/GymFlowPrimitives";
import { SegmentedMeter } from "../../shared/ui/MotionPrimitives";
import { formatViKg } from "../auth/StrengthCalculator";
import { BodyMetricsTrackerCard } from "../body/BodyMetricsTrackerCard";
import { DailyReadinessCard } from "../readiness/DailyReadinessCard";
import { EXERCISE_LABELS, type WorkoutExerciseCode } from "../workout/workoutApi";
import {
  progressApi,
  type OneRmDataPoint,
  type OneRmProgressResponse,
} from "./progressApi";

type ProgressTab = "STRENGTH" | "ACTIVITY" | "BODY" | "READINESS";

const EXERCISE_COLORS: Record<WorkoutExerciseCode, string> = {
  SQUAT: "var(--brand-pine)",
  BENCH_PRESS: "#0369A1",
  DEADLIFT: "#6E6A65",
};

const EXERCISE_EN_LABELS: Record<WorkoutExerciseCode, string> = {
  SQUAT: "Squat",
  BENCH_PRESS: "Bench Press",
  DEADLIFT: "Deadlift",
};

const BIG3_ORDER: WorkoutExerciseCode[] = ["SQUAT", "BENCH_PRESS", "DEADLIFT"];

function escapeCsvCell(value: unknown): string {
  const s = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function ProgressPage() {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [tab, setTab] = useState<ProgressTab>("STRENGTH");
  const [selectedExercise, setSelectedExercise] = useState<"ALL" | WorkoutExerciseCode>("ALL");
  const [data, setData] = useState<OneRmProgressResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<OneRmDataPoint | null>(null);
  const [exported, setExported] = useState<boolean>(false);

  const labelForExercise = (ex: WorkoutExerciseCode) =>
    isEn ? EXERCISE_EN_LABELS[ex] : EXERCISE_LABELS[ex];

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    progressApi
      .getOneRmProgress()
      .then((res) => {
        if (!active) return;
        setData(res.data);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : isEn
              ? "Could not load 1RM progress data."
              : "Không thể tải dữ liệu tiến độ 1RM."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isEn]);

  const activitySummary = useMemo(() => {
    const all = data?.series ?? [];
    const totalTonnage = Math.round(all.reduce((sum, p) => sum + p.totalVolumeKg, 0));
    const estimatedMetCalories = Math.round(
      all.reduce((sum, p) => {
        const met = p.avgRpe >= 8 ? 6.0 : 5.0;
        return sum + met * 70 * (45 / 60);
      }, 0)
    );
    const activeDatesSet = new Set(all.map((p) => p.date));
    const days: Array<{ date: string; count: number; volume: number }> = [];
    const now = new Date();
    for (let i = 27; i >= 0; i--) {
      const d = new Date(now.getTime() + 7 * 3600 * 1000 - i * 86400 * 1000)
        .toISOString()
        .slice(0, 10);
      const dayPoints = all.filter((p) => p.date === d);
      days.push({
        date: d,
        count: dayPoints.length,
        volume: dayPoints.reduce((s, p) => s + p.totalVolumeKg, 0),
      });
    }
    return {
      totalTonnage,
      estimatedMetCalories,
      activeDaysCount: activeDatesSet.size,
      days,
    };
  }, [data]);

  const visibleSeries = useMemo(() => {
    if (!data) return [];
    if (selectedExercise === "ALL") return data.series;
    return data.series.filter((p) => p.exercise === selectedExercise);
  }, [data, selectedExercise]);

  const chartGeometry = useMemo(() => {
    if (visibleSeries.length === 0) return null;
    const width = 760;
    const height = 280;
    const padLeft = 56;
    const padRight = 24;
    const padTop = 24;
    const padBottom = 38;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const uniqueDates = Array.from(new Set(visibleSeries.map((p) => p.date))).sort();
    const values = visibleSeries.map((p) => p.estimated1Rm);
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const margin = Math.max(5, (rawMax - rawMin) * 0.2);
    const minVal = Math.max(0, Math.floor((rawMin - margin) / 5) * 5);
    const maxVal = Math.ceil((rawMax + margin) / 5) * 5;
    const span = Math.max(10, maxVal - minVal);

    const xForDate = (date: string) => {
      if (uniqueDates.length <= 1) return padLeft + plotW / 2;
      const idx = uniqueDates.indexOf(date);
      return padLeft + (idx / (uniqueDates.length - 1)) * plotW;
    };

    const yForVal = (val: number) => {
      const ratio = (val - minVal) / span;
      return padTop + plotH - ratio * plotH;
    };

    const linesByExercise: Record<
      WorkoutExerciseCode,
      Array<{ point: OneRmDataPoint; x: number; y: number }>
    > = {
      SQUAT: [],
      BENCH_PRESS: [],
      DEADLIFT: [],
    };

    for (const point of visibleSeries) {
      linesByExercise[point.exercise].push({
        point,
        x: xForDate(point.date),
        y: yForVal(point.estimated1Rm),
      });
    }

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const val = Math.round(minVal + t * span);
      return { val, y: yForVal(val) };
    });

    return {
      width,
      height,
      padLeft,
      padRight,
      uniqueDates,
      xForDate,
      yTicks,
      linesByExercise,
    };
  }, [visibleSeries]);

  const handleExportCsv = () => {
    const header = isEn
      ? ["Date", "Exercise", "Top Weight (kg)", "Volume (kg)", "Avg RPE", "Est. 1RM (kg)"]
      : ["Ngày tập", "Bài tập", "Mức tạ đỉnh (kg)", "Tổng khối lượng (kg)", "RPE TB", "1RM Epley (kg)"];
    const rows: unknown[][] = [header];
    for (const r of [...visibleSeries].reverse()) {
      rows.push([
        r.date,
        labelForExercise(r.exercise),
        r.topWeightKg,
        r.totalVolumeKg,
        r.avgRpe,
        r.estimated1Rm,
      ]);
    }
    const csv = "\uFEFF" + rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gymai-progress-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setExported(true);
    window.setTimeout(() => setExported(false), 2500);
  };

  return (
    <AppShell
      role="MEMBER"
      title={isEn ? "Strength & Body Progress" : "Tiến độ sức mạnh & Thể trạng"}
      subtitle={
        isEn
          ? "Track Epley 1RM trends for Big-3 lifts, 28-day training consistency, body composition, and daily readiness."
          : "Theo dõi diễn biến 1RM Epley nhóm Big-3, nhịp độ tập 28 ngày, chỉ số cơ thể và mức độ sẵn sàng hằng ngày."
      }
      headerActions={
        <Link to="/app/logs">
          <Button variant="primary" size="sm">
            {isEn ? "+ Log Workout" : "+ Ghi buổi tập mới"}
          </Button>
        </Link>
      }
    >
      {error && (
        <div style={{ marginBottom: 16 }}>
          <Toast variant="error" message={error} onClose={() => setError(null)} />
        </div>
      )}

      <div className="gf-workspace">
        {/* Unified Top Fernly Stat Strip */}
        <div className="gf-fernly-strip">
          {BIG3_ORDER.map((ex) => {
            const summary = data?.summaryByExercise?.[ex];
            const hasData = summary && summary.current1Rm !== null;
            const delta = summary?.deltaKg ?? 0;
            const tone: SemanticTone = delta > 0 ? "ok" : delta < 0 ? "danger" : "neutral";
            return (
              <StatTile
                key={ex}
                label={`${labelForExercise(ex)} 1RM`}
                value={hasData && summary.current1Rm !== null ? formatViKg(summary.current1Rm, locale) : "—"}
                hint={
                  hasData
                    ? `${delta > 0 ? `+${delta}` : delta} kg · ${summary.sessionCount} ${isEn ? (summary.sessionCount === 1 ? "session" : "sessions") : "buổi"}`
                    : isEn
                      ? "No logs yet"
                      : "Chưa có nhật ký"
                }
                tone={tone}
              />
            );
          })}
          <StatTile
            label={isEn ? "Big-3 Total 1RM" : "Tổng Big-3 1RM"}
            value={data && data.big3Total1Rm > 0 ? formatViKg(data.big3Total1Rm, locale) : "—"}
            hint={`${activitySummary.activeDaysCount} ${isEn ? (activitySummary.activeDaysCount === 1 ? "active day" : "active days") : "ngày tập"}`}
            tone="accent"
          />
        </div>

        {/* Unified Single-Level Navigation Tabs + Export Actions */}
        <SegmentedTabs
          active={tab}
          onChange={setTab}
          tabs={[
            { key: "STRENGTH", label: isEn ? "1RM Trends" : "Biểu đồ 1RM" },
            { key: "ACTIVITY", label: isEn ? "28-Day Activity & PRs" : "Nhịp độ 28 ngày & PR" },
            { key: "BODY", label: isEn ? "Body Metrics" : "Chỉ số cơ thể" },
            { key: "READINESS", label: isEn ? "Readiness & Recovery" : "Sẵn sàng & Phục hồi" },
          ]}
          rightSlot={
            tab === "STRENGTH" ? (
              <>
                <button type="button" className="gf-btn gf-btn--sm" onClick={handleExportCsv}>
                  {exported
                    ? isEn ? "CSV Downloaded" : "Đã tải CSV"
                    : isEn ? "Export CSV" : "Xuất CSV"}
                </button>
                <button type="button" className="gf-btn gf-btn--sm" onClick={() => window.print()}>
                  {isEn ? "Print" : "In báo cáo"}
                </button>
              </>
            ) : undefined
          }
        />

        {tab === "STRENGTH" && (
          <div className="gf-workspace">
            <SectionCard
              title={isEn ? "Epley 1RM Progression" : "Diễn biến 1RM Epley theo ngày tập"}
              subtitle={
                isEn
                  ? "Filter by lift and hover or click any data point to inspect session load and RPE."
                  : "Lọc theo bài tập và di chuột hoặc bấm vào điểm tròn để xem chi tiết mức tạ và RPE."
              }
              actions={
                <SegmentedTabs
                  active={selectedExercise}
                  onChange={(next) => {
                    setSelectedExercise(next);
                    setHoveredPoint(null);
                  }}
                  tabs={[
                    { key: "ALL", label: isEn ? "All Big-3" : "Tất cả Big-3" },
                    { key: "SQUAT", label: labelForExercise("SQUAT") },
                    { key: "BENCH_PRESS", label: labelForExercise("BENCH_PRESS") },
                    { key: "DEADLIFT", label: labelForExercise("DEADLIFT") },
                  ]}
                />
              }
            >
              {loading ? (
                <p className="gf-card__sub">
                  {isEn ? "Loading progress chart..." : "Đang tải biểu đồ tiến độ..."}
                </p>
              ) : !chartGeometry ? (
                <EmptyState
                  title={isEn ? "No workout data yet" : "Chưa có dữ liệu buổi tập"}
                  description={
                    isEn
                      ? "Log at least one Big-3 workout session to plot your 1RM progression."
                      : "Hãy ghi ít nhất 1 buổi tập Squat, Bench Press hoặc Deadlift trong Nhật ký tập luyện."
                  }
                />
              ) : (
                <div className="gf-chart-box">
                  <div className="gf-chart-box__head" style={{ flexWrap: "wrap" }}>
                    <div className="gf-inline-row">
                      {BIG3_ORDER.map((ex) => (
                        <span
                          key={ex}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            opacity: selectedExercise === "ALL" || selectedExercise === ex ? 1 : 0.4,
                            fontWeight: 600,
                            color: "var(--text-primary)",
                          }}
                        >
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              background: EXERCISE_COLORS[ex],
                            }}
                          />
                          {labelForExercise(ex)}
                        </span>
                      ))}
                    </div>

                    <div className="tabular-nums">
                      {hoveredPoint ? (
                        <span>
                          <strong style={{ color: "var(--text-primary)" }}>
                            {labelForExercise(hoveredPoint.exercise)} ({hoveredPoint.date}):
                          </strong>{" "}
                          1RM <strong>{formatViKg(hoveredPoint.estimated1Rm, locale)}</strong> ·{" "}
                          {isEn ? "Top" : "Tạ đỉnh"} {formatViKg(hoveredPoint.topWeightKg, locale)} · RPE{" "}
                          {hoveredPoint.avgRpe}
                        </span>
                      ) : isEn ? (
                        "Select a point to inspect"
                      ) : (
                        "Chọn điểm trên biểu đồ để xem chi tiết"
                      )}
                    </div>
                  </div>

                  <div style={{ width: "100%", overflowX: "auto" }}>
                    <svg
                      viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
                      role="img"
                      aria-label={isEn ? "1RM progression line chart" : "Biểu đồ đường tiến độ 1RM"}
                      style={{ width: "100%", minWidth: 520, height: "auto", display: "block" }}
                    >
                      {chartGeometry.yTicks.map((tick) => (
                        <g key={tick.val}>
                          <line
                            x1={chartGeometry.padLeft}
                            y1={tick.y}
                            x2={chartGeometry.width - chartGeometry.padRight}
                            y2={tick.y}
                            stroke="var(--border-subtle)"
                            strokeDasharray="4 4"
                          />
                          <text
                            x={chartGeometry.padLeft - 10}
                            y={tick.y + 4}
                            textAnchor="end"
                            fill="var(--text-muted)"
                            fontSize="11"
                          >
                            {tick.val}kg
                          </text>
                        </g>
                      ))}

                      {chartGeometry.uniqueDates.map((d) => (
                        <text
                          key={d}
                          x={chartGeometry.xForDate(d)}
                          y={chartGeometry.height - 12}
                          textAnchor="middle"
                          fill="var(--text-muted)"
                          fontSize="11"
                        >
                          {d.slice(5)}
                        </text>
                      ))}

                      {BIG3_ORDER.map((ex) => {
                        const pts = chartGeometry.linesByExercise[ex];
                        if (pts.length === 0) return null;
                        const color = EXERCISE_COLORS[ex];
                        const pathD = pts
                          .map((item, idx) => `${idx === 0 ? "M" : "L"} ${item.x} ${item.y}`)
                          .join(" ");

                        return (
                          <g key={ex}>
                            {pts.length > 1 && (
                              <path
                                d={pathD}
                                fill="none"
                                stroke={color}
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            )}
                            {pts.map((item) => {
                              const isHovered =
                                hoveredPoint?.date === item.point.date &&
                                hoveredPoint?.exercise === item.point.exercise;
                              return (
                                <g
                                  key={`${ex}-${item.point.date}`}
                                  style={{ cursor: "pointer" }}
                                  onMouseEnter={() => setHoveredPoint(item.point)}
                                  onClick={() => setHoveredPoint(item.point)}
                                >
                                  <circle
                                    cx={item.x}
                                    cy={item.y}
                                    r={isHovered ? 7 : 5}
                                    fill={color}
                                    stroke="var(--bg-surface)"
                                    strokeWidth="2"
                                  />
                                </g>
                              );
                            })}
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>
              )}

              {activitySummary.days.length > 0 && (
                <div style={{ marginTop: 18, display: "flex", flexDirection: "column", gap: 16 }}>
                  <SegmentedMeter
                    label={isEn ? "1RM / Deload Load Zone" : "Ngưỡng tải 1RM / Deload"}
                    valueText={
                      data && data.big3Total1Rm > 0
                        ? formatViKg(data.big3Total1Rm, locale)
                        : "—"
                    }
                    percent={Math.min(92, Math.max(18, activitySummary.activeDaysCount * 5))}
                    zones={[
                      { label: isEn ? "Deload" : "Hồi phục", tone: "ok", widthPct: 40 },
                      { label: isEn ? "Optimal" : "Tối ưu", tone: "warn", widthPct: 35 },
                      { label: isEn ? "Peak Load" : "Quá tải", tone: "fault", widthPct: 25 },
                    ]}
                  />

                  <div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 500,
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                        color: "var(--ink-muted)",
                        marginBottom: 10,
                      }}
                    >
                      {isEn ? "Weekly Volume Trend (4 Weeks)" : "Khối lượng tập theo tuần (4 tuần)"}
                    </div>
                    <div
                      className="grid grid-cols-4 gap-3 items-end"
                      style={{ height: 96 }}
                    >
                      {[0, 1, 2, 3].map((wkIdx) => {
                        const slice = activitySummary.days.slice(wkIdx * 7, (wkIdx + 1) * 7);
                        const wkVol = slice.reduce((s, d) => s + d.volume, 0);
                        const maxVol = Math.max(
                          1,
                          ...[0, 1, 2, 3].map((i) =>
                            activitySummary.days
                              .slice(i * 7, (i + 1) * 7)
                              .reduce((s, d) => s + d.volume, 0)
                          )
                        );
                        const hPct = wkVol > 0 ? Math.max(18, Math.round((wkVol / maxVol) * 100)) : 12;
                        const monoShades = ["#E5E5E5", "#C4C2BD", "#71717A", "var(--brand-primary)"];
                        return (
                          <div key={wkIdx} className="flex flex-col items-center gap-1.5 h-full justify-end">
                            <span className="tabular-nums text-[11px]" style={{ color: "var(--ink-muted)" }}>
                              {wkVol > 0 ? `${Math.round(wkVol)}kg` : "0"}
                            </span>
                            <div
                              style={{
                                width: "100%",
                                maxWidth: 44,
                                height: `${hPct}%`,
                                borderRadius: 4,
                                background: monoShades[wkIdx],
                                transition: "height 240ms ease",
                              }}
                            />
                            <span className="tabular-nums text-[11px]" style={{ color: "var(--ink-secondary)" }}>
                              {isEn ? `W${wkIdx + 1}` : `Tuần ${wkIdx + 1}`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </SectionCard>

            {visibleSeries.length > 0 && (
              <SectionCard
                title={isEn ? "1RM Session Milestones" : "Chi tiết các mốc 1RM theo buổi"}
              >
                <div className="gymai-table-wrap">
                  <table className="gymai-table">
                    <thead>
                      <tr>
                        <th>{isEn ? "Date" : "Ngày tập"}</th>
                        <th>{isEn ? "Exercise" : "Bài tập"}</th>
                        <th>{isEn ? "Top Weight" : "Mức tạ đỉnh"}</th>
                        <th>{isEn ? "Total Volume" : "Tổng khối lượng"}</th>
                        <th>{isEn ? "Avg RPE" : "RPE TB"}</th>
                        <th>{isEn ? "Epley 1RM" : "1RM Epley"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...visibleSeries].reverse().map((row) => (
                        <tr key={`${row.date}-${row.exercise}`}>
                          <td className="tabular-nums">{row.date}</td>
                          <td style={{ fontWeight: 600 }}>{labelForExercise(row.exercise)}</td>
                          <td className="tabular-nums">{formatViKg(row.topWeightKg, locale)}</td>
                          <td className="tabular-nums">{formatViKg(row.totalVolumeKg, locale)}</td>
                          <td className="tabular-nums">RPE {row.avgRpe}/10</td>
                          <td className="tabular-nums" style={{ fontWeight: 600, color: "var(--gf-accent)" }}>
                            {formatViKg(row.estimated1Rm, locale)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </SectionCard>
            )}
          </div>
        )}

        {tab === "ACTIVITY" && (
          <SectionCard
            title={isEn ? "28-Day Training Consistency & PRs" : "Nhịp độ tập luyện 28 ngày & Kỷ lục cá nhân (PR)"}
            subtitle={
              isEn
                ? `Total logged tonnage: ${formatViKg(activitySummary.totalTonnage, locale)}`
                : `Tổng khối lượng đã ghi nhận: ${formatViKg(activitySummary.totalTonnage, locale)}`
            }
            actions={
              <div className="gf-inline-row">
                <StatusBadge tone="warn" dot={false}>
                  {isEn ? "Est. MET" : "Calo MET"}:{" "}
                  {activitySummary.estimatedMetCalories.toLocaleString(isEn ? "en-US" : "vi-VN")} kcal
                </StatusBadge>
                <StatusBadge tone="ok" dot={false}>
                  {activitySummary.activeDaysCount} {isEn ? "active days" : "ngày có buổi tập"}
                </StatusBadge>
              </div>
            }
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(14, minmax(0, 1fr))",
                gap: 6,
              }}
              aria-label={isEn ? "28-day activity heatmap" : "Lịch nhiệt hoạt động 28 ngày"}
            >
              {activitySummary.days.map((day) => {
                const active = day.count > 0;
                return (
                  <div
                    key={day.date}
                    title={`${day.date}: ${
                      active
                        ? `${day.count} ${isEn ? "lifts" : "bài"} · ${day.volume} kg`
                        : isEn ? "Rest day" : "Nghỉ ngơi"
                    }`}
                    style={{
                      height: 28,
                      borderRadius: 6,
                      background: active ? "var(--gf-accent-solid)" : "var(--bg-canvas)",
                      opacity: active ? (day.volume >= 1500 ? 1 : 0.72) : 0.65,
                      border: "1px solid var(--border-subtle)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 10,
                      fontWeight: 600,
                      color: active ? "#ffffff" : "var(--text-muted)",
                    }}
                  >
                    {day.date.slice(8)}
                  </div>
                );
              })}
            </div>

            <div className="gf-bento-grid">
              {BIG3_ORDER.map((ex) => {
                const s = data?.summaryByExercise?.[ex];
                return (
                  <StatTile
                    key={ex}
                    label={`${isEn ? "Best Top Weight" : "Kỷ lục tạ đỉnh"} · ${labelForExercise(ex)}`}
                    value={s?.bestWeightKg ? formatViKg(s.bestWeightKg, locale) : "—"}
                    hint={s?.current1Rm ? `PR 1RM ${formatViKg(s.current1Rm, locale)}` : undefined}
                    tone="accent"
                  />
                );
              })}
            </div>
          </SectionCard>
        )}

        {tab === "BODY" && <BodyMetricsTrackerCard />}

        {tab === "READINESS" && <DailyReadinessCard />}
      </div>
    </AppShell>
  );
}
