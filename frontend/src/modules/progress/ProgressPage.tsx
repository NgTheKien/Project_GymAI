import { DailyReadinessCard } from "../readiness/DailyReadinessCard";
import { BodyMetricsTrackerCard } from "../body/BodyMetricsTrackerCard";
import { ProgressExportBar } from "./ProgressExportBar";
import { AsianBodyMetricsCard } from "./AsianBodyMetricsCard";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { Toast } from "../../shared/components/Toast";
import { formatViKg } from "../auth/StrengthCalculator";
import { EXERCISE_LABELS, type WorkoutExerciseCode } from "../workout/workoutApi";
import {
  progressApi,
  type OneRmDataPoint,
  type OneRmProgressResponse,
} from "./progressApi";

const EXERCISE_COLORS: Record<WorkoutExerciseCode, string> = {
  SQUAT: "#ff5a1f",
  BENCH_PRESS: "#38bdf8",
  DEADLIFT: "#4ade80",
};

const BIG3_ORDER: WorkoutExerciseCode[] = ["SQUAT", "BENCH_PRESS", "DEADLIFT"];

export function ProgressPage() {
  const [selectedExercise, setSelectedExercise] = useState<"ALL" | WorkoutExerciseCode>("ALL");
  const [data, setData] = useState<OneRmProgressResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<OneRmDataPoint | null>(null);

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
        setError(err instanceof ApiError ? err.message : "Không thể tải dữ liệu tiến độ 1RM.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const fittrackSummary = useMemo(() => {
    const all = data?.series ?? [];
    const totalTonnage = Math.round(all.reduce((sum, p) => sum + p.totalVolumeKg, 0));
    // 2011 Compendium of Physical Activities (MET = 5.0 Moderate / 6.0 Vigorous Resistance Training, ~45m/buoi, 70kg ref)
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
      padTop,
      padBottom,
      uniqueDates,
      xForDate,
      yTicks,
      linesByExercise,
    };
  }, [visibleSeries]);

  return (
    <AppShell
      role="MEMBER"
      title="Tiến độ sức mạnh 1RM"
      subtitle="Theo dõi diễn biến mức tạ tối đa ước tính (công thức Epley) qua từng buổi tập cho Squat, Bench Press và Deadlift."
      headerActions={
        <Link to="/app/logs">
          <Button variant="primary" size="sm">
            + Ghi buổi tập mới
          </Button>
        </Link>
      }
    >
      {error && (
        <div style={{ marginBottom: 18 }}>
          <Toast variant="error" message={error} onClose={() => setError(null)} />
        </div>
      )}

      {/* Big-3 Summary Cards */}
      <div className="gymai-kpi-grid" style={{ marginBottom: 22 }}>
        {BIG3_ORDER.map((ex) => {
          const summary = data?.summaryByExercise?.[ex];
          const hasData = summary && summary.current1Rm !== null;
          const delta = summary?.deltaKg ?? 0;
          return (
            <div
              key={ex}
              className="gymai-kpi-card"
              style={{ borderColor: selectedExercise === ex ? "var(--brand-orange)" : undefined }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <span className="gymai-kpi-card__label" style={{ marginBottom: 0 }}>
                  {EXERCISE_LABELS[ex]}
                </span>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    background: EXERCISE_COLORS[ex],
                  }}
                />
              </div>
              <div className="gymai-kpi-card__value tabular-nums">
                {hasData && summary.current1Rm !== null ? formatViKg(summary.current1Rm) : "—"}
              </div>
              <div className="gymai-kpi-card__sub tabular-nums">
                {hasData ? (
                  <>
                    <strong
                      style={{
                        color:
                          delta > 0
                            ? "var(--status-success)"
                            : delta < 0
                              ? "var(--status-danger)"
                              : "var(--text-secondary)",
                      }}
                    >
                      {delta > 0 ? `+${delta} kg` : `${delta} kg`} (
                      {summary.deltaPct > 0 ? `+${summary.deltaPct}%` : `${summary.deltaPct}%`})
                    </strong>{" "}
                    · {summary.sessionCount} buổi
                  </>
                ) : (
                  "Chưa có dữ liệu nhật ký"
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive SVG 1RM Line Chart Card */}
      <section className="gymai-card" style={{ marginBottom: 24 }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 18,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "var(--brand-orange)",
                marginBottom: 4,
              }}
            >
              Biểu đồ chuỗi thời gian · Tổng Big-3:{" "}
              {data && data.big3Total1Rm > 0 ? formatViKg(data.big3Total1Rm) : "0 kg"}
            </div>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 600 }}>
              Diễn biến 1RM Epley theo ngày tập
            </h2>
          </div>

          <div className="gymai-segmented" role="tablist" aria-label="Chọn bài tập xem biểu đồ">
            {(["ALL", ...BIG3_ORDER] as const).map((ex) => (
              <button
                key={ex}
                type="button"
                role="tab"
                aria-selected={selectedExercise === ex}
                className={`gymai-segmented__btn ${
                  selectedExercise === ex ? "gymai-segmented__btn--active" : ""
                }`}
                onClick={() => {
                  setSelectedExercise(ex);
                  setHoveredPoint(null);
                }}
              >
                {ex === "ALL" ? "Tất cả Big-3" : EXERCISE_LABELS[ex]}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>
            Đang tải biểu đồ tiến độ...
          </p>
        ) : !chartGeometry ? (
          <div className="gymai-auth-notice" style={{ textAlign: "center", padding: 28 }}>
            Chưa có dữ liệu buổi tập để vẽ biểu đồ. Hãy ghi lại ít nhất 1 buổi tập tại mục{" "}
            <Link
              to="/app/logs"
              style={{ color: "var(--brand-orange-light)", fontWeight: 600 }}
            >
              Nhật ký tập luyện →
            </Link>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {/* Legend + Hover Inspector */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                padding: "10px 14px",
                borderRadius: 10,
                background: "var(--bg-surface)",
                border: "1px solid var(--border-subtle)",
                fontSize: 13,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
                {BIG3_ORDER.map((ex) => (
                  <span
                    key={ex}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      opacity: selectedExercise === "ALL" || selectedExercise === ex ? 1 : 0.4,
                      fontWeight: 600,
                    }}
                  >
                    <span
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: EXERCISE_COLORS[ex],
                      }}
                    />
                    {EXERCISE_LABELS[ex]}
                  </span>
                ))}
              </div>

              <div className="tabular-nums" style={{ color: "var(--text-secondary)" }}>
                {hoveredPoint ? (
                  <span>
                    <strong style={{ color: "var(--text-primary)" }}>
                      {EXERCISE_LABELS[hoveredPoint.exercise]} ({hoveredPoint.date}):
                    </strong>{" "}
                    1RM <strong style={{ color: "var(--brand-orange-light)" }}>{formatViKg(hoveredPoint.estimated1Rm)}</strong> ·
                    Tạ đỉnh {formatViKg(hoveredPoint.topWeightKg)} · RPE {hoveredPoint.avgRpe}
                  </span>
                ) : (
                  "Di chuột hoặc bấm vào điểm tròn trên biểu đồ để xem chi tiết"
                )}
              </div>
            </div>

            <div style={{ width: "100%", overflowX: "auto" }}>
              <svg
                viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
                role="img"
                aria-label="Biểu đồ đường tiến độ 1RM"
                style={{ width: "100%", minWidth: 520, height: "auto", display: "block" }}
              >
                {/* Horizontal gridlines */}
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

                {/* X-axis dates */}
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

                {/* Lines & points per exercise */}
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
                          strokeWidth="2.8"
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
                              stroke="var(--bg-card)"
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
      </section>

      {/* FitTrack 28-Day Activity Heatmap & Personal Records (PR) */}
      <section className="gymai-card" style={{ marginBottom: 24 }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 16,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "var(--brand-orange)",
                marginBottom: 4,
              }}
            >
              FitTrack Activity &amp; PRs · Tổng khối lượng: {formatViKg(fittrackSummary.totalTonnage)}
            </div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>
              Nhịp độ tập luyện 28 ngày &amp; Kỷ lục cá nhân (PR)
            </h2>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <span className="gymai-chip gymai-chip--warning tabular-nums">
              Calo MET ước tính: {fittrackSummary.estimatedMetCalories.toLocaleString("vi-VN")} kcal
            </span>
            <span className="gymai-chip gymai-chip--success tabular-nums">
              {fittrackSummary.activeDaysCount} ngày có buổi tập
            </span>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(14, minmax(0, 1fr))",
            gap: 6,
            marginBottom: 18,
          }}
          aria-label="Lịch nhiệt hoạt động 28 ngày"
        >
          {fittrackSummary.days.map((day) => {
            const active = day.count > 0;
            return (
              <div
                key={day.date}
                title={`${day.date}: ${active ? `${day.count} bài · ${day.volume} kg` : "Nghỉ ngơi"}`}
                style={{
                  height: 28,
                  borderRadius: 6,
                  background: active ? "var(--brand-orange)" : "var(--bg-elevated)",
                  opacity: active ? (day.volume >= 1500 ? 1 : 0.72) : 0.55,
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

        <div className="gymai-kpi-grid">
          {BIG3_ORDER.map((ex) => {
            const s = data?.summaryByExercise?.[ex];
            return (
              <div
                key={ex}
                style={{
                  padding: 14,
                  borderRadius: 12,
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border-subtle)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>
                    Kỷ lục tạ đỉnh · {EXERCISE_LABELS[ex]}
                  </div>
                  <div className="tabular-nums" style={{ fontSize: 18, fontWeight: 600, marginTop: 2 }}>
                    {s?.bestWeightKg ? formatViKg(s.bestWeightKg) : "—"}
                  </div>
                </div>
                <span className="gymai-chip gymai-chip--warning tabular-nums">
                  PR 1RM: {s?.current1Rm ? formatViKg(s.current1Rm) : "—"}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Detailed Milestones Table */}
      {visibleSeries.length > 0 && (
        <section className="gymai-card">
          <h2 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 600 }}>
            Chi tiết các mốc 1RM theo buổi
          </h2>
          <div className="gymai-table-wrap">
            <table className="gymai-table">
              <thead>
                <tr>
                  <th>Ngày tập</th>
                  <th>Bài tập</th>
                  <th>Mức tạ đỉnh</th>
                  <th>Tổng khối lượng</th>
                  <th>RPE TB</th>
                  <th>1RM Epley</th>
                </tr>
              </thead>
              <tbody>
                {[...visibleSeries].reverse().map((row) => (
                  <tr key={`${row.date}-${row.exercise}`}>
                    <td className="tabular-nums">{row.date}</td>
                    <td style={{ fontWeight: 600 }}>{EXERCISE_LABELS[row.exercise]}</td>
                    <td className="tabular-nums">{formatViKg(row.topWeightKg)}</td>
                    <td className="tabular-nums">{formatViKg(row.totalVolumeKg)}</td>
                    <td className="tabular-nums">RPE {row.avgRpe}/10</td>
                    <td
                      className="tabular-nums"
                      style={{ fontWeight: 600, color: "var(--brand-orange-light)" }}
                    >
                      {formatViKg(row.estimated1Rm)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    
      <div style={{ marginTop: 20 }}><AsianBodyMetricsCard /></div>
    
      <div style={{ marginTop: 20 }}><ProgressExportBar /></div>
    
      <div style={{ marginTop: 20 }}><BodyMetricsTrackerCard /></div>
    
      <div style={{ marginTop: 20 }}><DailyReadinessCard /></div>
    </AppShell>
  );
}
