import { computeDeloadWeightKg } from "./deloadHelper";
import { MemberTodayHubCard } from "./MemberTodayHubCard";
import type { ReadinessStatus } from "../readiness/readinessApi";
import { MemberTrainingWorkspace } from "./MemberTrainingWorkspace";
import type { WorkoutTemplateItem } from "../template/workoutTemplateApi";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { Toast } from "../../shared/components/Toast";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { BorderBeam } from "../../shared/ui/BorderBeam";
import { SegmentedTabs } from "../../shared/ui/GymFlowPrimitives";
import { MorphingPageDots } from "../../shared/ui/MorphingPageDots";
import { SlidingNumber, VoiceWaveIndicator } from "../../shared/ui/MotionPrimitives";
import { formatViKg } from "../auth/StrengthCalculator";
import { InlineLogChips } from "./InlineLogChips";
import {
  computeEpley1Rm,
  EXERCISE_LABELS,
  workoutApi,
  type ParseWorkoutResponse,
  type WorkoutExerciseCode,
  type WorkoutSessionRecord,
  type WorkoutSessionStatus,
} from "./workoutApi";

type WorkoutLogsTab = "LOGS" | "WORKSPACE";

interface EditableSetRow {
  key: string;
  exercise: WorkoutExerciseCode;
  weightKg: string;
  reps: string;
  rpe: string;
}

const SAMPLE_PROMPTS_BY_LOCALE = {
  vi: [
    "Hôm nay Squat 80kg 3 hiệp 5 cái RPE 8",
    "Bench Press 65 ký 4 hiệp 8 lần RPE 7",
    "Deadlift 110kg 3 hiệp 5 lần RPE 9",
  ],
  en: [
    "Squat 80kg 3 sets 5 reps RPE 8",
    "Bench Press 65kg 4 sets 8 reps RPE 7",
    "Deadlift 110kg 3 sets 5 reps RPE 9",
  ],
} as const;

const STATUS_META: Record<
  WorkoutSessionStatus,
  { vi: string; en: string; tone: "success" | "info" | "warning" | "danger" }
> = {
  AUTO_APPROVED: { vi: "Tự động duyệt", en: "Auto-approved", tone: "success" },
  APPROVED: { vi: "PT đã duyệt", en: "PT Approved", tone: "success" },
  REVISED: { vi: "PT đã chỉnh góp ý", en: "PT Revised", tone: "info" },
  PENDING_REVIEW: { vi: "Chờ PT duyệt", en: "Pending PT Review", tone: "warning" },
  REJECTED: { vi: "PT từ chối", en: "PT Rejected", tone: "danger" },
  PARSE_FAILED: { vi: "Cần sửa thủ công", en: "Needs manual edit", tone: "warning" },
};

function todayIsoDate(): string {
  const now = new Date();
  const offsetMs = 7 * 60 * 60 * 1000;
  return new Date(now.getTime() + offsetMs).toISOString().slice(0, 10);
}

function makeRow(
  exercise: WorkoutExerciseCode = "SQUAT",
  weightKg = "80",
  reps = "5",
  rpe = "8"
): EditableSetRow {
  return {
    key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    exercise,
    weightKg,
    reps,
    rpe,
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function RestTimerCard() {
  const { t } = useLocale();
  const [durationSec, setDurationSec] = useState<number>(90);
  const [remainingSec, setRemainingSec] = useState<number>(90);
  const [running, setRunning] = useState<boolean>(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const selectPreset = (sec: number) => {
    setDurationSec(sec);
    setRemainingSec(sec);
    setRunning(true);
  };

  const mins = Math.floor(remainingSec / 60);
  const secs = String(remainingSec % 60).padStart(2, "0");
  const pct = durationSec > 0 ? Math.round((remainingSec / durationSec) * 100) : 0;

  return (
    <div
      className="gymai-card"
      style={{
        marginBottom: 22,
        padding: "16px 22px",
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 14,
      }}
    >
      <div>
        <div
          style={{
            fontSize: 11,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
            color: "var(--brand-orange)",
            marginBottom: 3,
          }}
        >
          GymAI Rest Timer · {t("Đồng hồ nghỉ giữa hiệp", "Rest Timer")}
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
          <span
            className="tabular-nums"
            style={{
              fontSize: 28,
              fontWeight: 600,
              color: remainingSec === 0 ? "var(--status-success)" : "var(--text-primary)",
              display: "inline-flex",
              alignItems: "baseline",
            }}
          >
            <SlidingNumber value={mins} />
            <span>:</span>
            <span>{secs}</span>
          </span>
          <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            {remainingSec === 0
              ? t("Hết giờ nghỉ — Sẵn sàng vào hiệp tiếp theo!", "Rest complete — ready for next set!")
              : running
                ? t(`Đang đếm ngược (${pct}%)`, `Counting down (${pct}%)`)
                : t("Chọn mốc thời gian nghỉ sau khi hoàn thành hiệp", "Pick a rest duration after completing a set")}
          </span>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        {[60, 90, 120, 180].map((sec) => (
          <button
            key={sec}
            type="button"
            className={`gymai-voice-box__pill ${
              durationSec === sec ? "gymai-voice-box__pill--active" : ""
            }`}
            onClick={() => selectPreset(sec)}
          >
            {sec}s
          </button>
        ))}
        <Button
          type="button"
          variant={running ? "secondary" : "primary"}
          size="sm"
          onClick={() => {
            if (remainingSec === 0) setRemainingSec(durationSec);
            setRunning((prev) => !prev);
          }}
        >
          {running ? t("Tạm dừng", "Pause") : t("Bắt đầu", "Start")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setRunning(false);
            setRemainingSec(durationSec);
          }}
        >
          {t("Đặt lại", "Reset")}
        </Button>
      </div>
    </div>
  );
}

export function WorkoutLogsPage() {
  const { locale, t } = useLocale();
  const isEn = locale === "en";
  const [pageTab, setPageTab] = useState<WorkoutLogsTab>("LOGS");
  const [searchParams, setSearchParams] = useSearchParams();
  const [sessionDate, setSessionDate] = useState<string>(todayIsoDate);
  const [rawText, setRawText] = useState<string>(SAMPLE_PROMPTS_BY_LOCALE[locale][0]);
  const [listening, setListening] = useState<boolean>(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const [parsing, setParsing] = useState<boolean>(false);
  const [parseResult, setParseResult] = useState<ParseWorkoutResponse | null>(null);
  const [showRawJson, setShowRawJson] = useState<boolean>(false);

  const [manualOpen, setManualOpen] = useState<boolean>(false);
  const [editingSessionId, setEditingSessionId] = useState<number | null>(null);
  const [rows, setRows] = useState<EditableSetRow[]>(() => [makeRow("SQUAT", "80", "5", "8")]);

  const [saving, setSaving] = useState<boolean>(false);
  const [loadingList, setLoadingList] = useState<boolean>(true);
  const [sessions, setSessions] = useState<WorkoutSessionRecord[]>([]);
  const [filterExercise, setFilterExercise] = useState<"ALL" | WorkoutExerciseCode>("ALL");
  const [historyPage, setHistoryPage] = useState<number>(0);
  const [deleteTarget, setDeleteTarget] = useState<WorkoutSessionRecord | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);
  const [readinessStatus, setReadinessStatus] = useState<ReadinessStatus | null>(null);

  const [toast, setToast] = useState<{
    variant: "success" | "error" | "warning" | "info";
    message: string;
  } | null>(null);

  const loadSessions = async () => {
    setLoadingList(true);
    try {
      const res = await workoutApi.listMine();
      setSessions(res.data ?? []);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t("Không thể tải danh sách buổi tập.", "Could not load workout sessions.");
      setToast({ variant: "error", message: msg });
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    void loadSessions();
    const presetRaw = searchParams.get("preset");
    const titleRaw = searchParams.get("templateTitle");
    if (presetRaw) {
      try {
        const parsed = JSON.parse(presetRaw) as Array<{
          exercise: WorkoutExerciseCode;
          weightKg: number;
          reps: number;
          rpe: number;
        }>;
        if (Array.isArray(parsed) && parsed.length > 0) {
          setRows(
            parsed.map((item) =>
              makeRow(item.exercise, String(item.weightKg), String(item.reps), String(item.rpe))
            )
          );
          if (titleRaw) setRawText(`${t("Giáo án", "Template")}: ${titleRaw}`);
          setManualOpen(true);
          setToast({
            variant: "info",
            message: t(
              `Đã nạp ${parsed.length} hiệp từ lịch tập mẫu. Điều chỉnh mức tạ phù hợp rồi bấm Lưu.`,
              `Loaded ${parsed.length} sets from template. Adjust weights as needed and save.`
            ),
          });
          setSearchParams({}, { replace: true });
        }
      } catch {
        // ignore malformed preset query
      }
    }
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleToggleMic = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) {
      setToast({
        variant: "info",
        message: t(
          "Trình duyệt chưa hỗ trợ nhập giọng nói. Bạn có thể gõ trực tiếp vào ô bên trên.",
          "Speech input is not supported in this browser. You can type directly above."
        ),
      });
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = isEn ? "en-US" : "vi-VN";
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onresult = (ev) => {
        const transcript = Array.from({ length: ev.results.length }, (_, idx) =>
          ev.results[idx]?.[0]?.transcript ?? ""
        )
          .join(" ")
          .trim();
        if (transcript) {
          setRawText(transcript);
        }
      };
      rec.onerror = () => {
        setListening(false);
        setToast({ variant: "warning", message: t("Không truy cập được micro lúc này.", "Cannot access microphone right now.") });
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const handleParse = async () => {
    if (parsing) return;
    if (!rawText.trim()) {
      setToast({ variant: "warning", message: t("Vui lòng nhập câu mô tả buổi tập trước khi tách.", "Please enter a workout description before parsing.") });
      return;
    }
    setParsing(true);
    setToast(null);
    try {
      const res = await workoutApi.parse(rawText.trim(), sessionDate);
      const data = res.data;
      setParseResult(data);

      if (data && data.status === "PARSED" && data.sets.length > 0) {
        setRows(
          data.sets.map((s) =>
            makeRow(s.exercise, String(s.weightKg), String(s.reps), String(s.rpe))
          )
        );
        setManualOpen(true);
        setToast({
          variant: "success",
          message: t(
            `Đã nhận diện ${data.sets.length} hiệp tập. Kiểm tra lại và bấm Lưu buổi tập.`,
            `Parsed ${data.sets.length} sets. Review below and click Save Session.`
          ),
        });
      } else {
        setManualOpen(true);
        setToast({
          variant: "warning",
          message: t(
            "Không thể tự động tách thông số sau 2 lần thử (PARSE_FAILED). Hãy nhập hoặc chỉnh thủ công bên dưới.",
            "Could not auto-parse after 2 attempts (PARSE_FAILED). Please enter sets manually below."
          ),
        });
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t("Lỗi khi phân tích câu nhật ký.", "Error parsing workout text.");
      setToast({ variant: "error", message: msg });
    } finally {
      setParsing(false);
    }
  };

  const handleOpenManualNew = () => {
    setEditingSessionId(null);
    setParseResult(null);
    setManualOpen(true);
    if (rows.length === 0) {
      setRows([makeRow("SQUAT", "80", "5", "8")]);
    }
  };

  const handleEditSession = (session: WorkoutSessionRecord) => {
    setEditingSessionId(session.id);
    setSessionDate(session.sessionDate);
    setRawText(session.rawText);
    setParseResult(null);
    setRows(
      session.sets.length > 0
        ? session.sets.map((s) =>
            makeRow(s.exercise, String(s.weightKg), String(s.reps), String(s.rpe))
          )
        : [makeRow("SQUAT", "80", "5", "8")]
    );
    setManualOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveWorkout = async () => {
    if (saving) return;
    if (rows.length === 0) {
      setToast({ variant: "warning", message: t("Cần ít nhất 1 hiệp tập để lưu buổi tập.", "Add at least 1 set to save this session.") });
      return;
    }

    const parsedSets = [];
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const weight = Number(r.weightKg);
      const reps = Number(r.reps);
      const rpe = Number(r.rpe);
      if (!Number.isFinite(weight) || weight <= 0 || weight > 500) {
        setToast({ variant: "error", message: t(`Hiệp ${i + 1}: Mức tạ không hợp lệ (0.5 – 500 kg).`, `Set ${i + 1}: Weight must be between 0.5 and 500 kg.`) });
        return;
      }
      if (!Number.isInteger(reps) || reps < 1 || reps > 100) {
        setToast({ variant: "error", message: t(`Hiệp ${i + 1}: Số nhịp phải là số nguyên (1 – 100).`, `Set ${i + 1}: Reps must be an integer (1–100).`) });
        return;
      }
      if (!Number.isInteger(rpe) || rpe < 1 || rpe > 10) {
        setToast({ variant: "error", message: t(`Hiệp ${i + 1}: RPE phải là số nguyên từ 1 đến 10.`, `Set ${i + 1}: RPE must be an integer from 1 to 10.`) });
        return;
      }
      parsedSets.push({
        exercise: r.exercise,
        setNo: i + 1,
        weightKg: Math.round(weight * 100) / 100,
        reps,
        rpe,
      });
    }

    setSaving(true);
    try {
      const payload = {
        sessionDate,
        rawText: rawText.trim(),
        parsedJson: parseResult?.parsedJson ?? null,
        parseAttempts: parseResult?.parseAttempts ?? 1,
        sets: parsedSets,
      };

      if (editingSessionId !== null) {
        await workoutApi.update(editingSessionId, payload);
        setToast({ variant: "success", message: t("Đã cập nhật buổi tập thành công!", "Workout session updated!") });
      } else {
        await workoutApi.create(payload);
        setToast({ variant: "success", message: t("MSG-01: Đã lưu buổi tập & cập nhật 1RM!", "Workout saved & 1RM updated!") });
      }

      setEditingSessionId(null);
      setParseResult(null);
      await loadSessions();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t("Không thể lưu buổi tập lúc này.", "Could not save workout session.");
      setToast({ variant: "error", message: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await workoutApi.remove(deleteTarget.id);
      setDeleteTarget(null);
      setToast({ variant: "success", message: t("Đã xóa buổi tập khỏi nhật ký.", "Workout session deleted.") });
      await loadSessions();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t("Không thể xóa buổi tập.", "Could not delete workout session.");
      setToast({ variant: "error", message: msg });
    } finally {
      setDeleting(false);
    }
  };

  const stats = useMemo(() => {
    const totalSets = sessions.reduce((acc, s) => acc + s.sets.length, 0);
    let best1Rm = 0;
    let bestExercise = "—";
    for (const s of sessions) {
      for (const [ex, val] of Object.entries(s.maxEstimated1RmByExercise ?? {})) {
        if (val > best1Rm) {
          best1Rm = val;
          bestExercise = EXERCISE_LABELS[ex as WorkoutExerciseCode] ?? ex;
        }
      }
    }
    return {
      totalSessions: sessions.length,
      totalSets,
      best1Rm,
      bestExercise,
      latestStatus: sessions[0]?.status ?? null,
    };
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    if (filterExercise === "ALL") return sessions;
    return sessions.filter((s) => s.sets.some((set) => set.exercise === filterExercise));
  }, [sessions, filterExercise]);

  const SESSIONS_PER_PAGE = 5;
  const totalHistoryPages = Math.max(1, Math.ceil(filteredSessions.length / SESSIONS_PER_PAGE));
  const safeHistoryPage = Math.min(historyPage, totalHistoryPages - 1);
  const pagedSessions = useMemo(
    () =>
      filteredSessions.slice(
        safeHistoryPage * SESSIONS_PER_PAGE,
        (safeHistoryPage + 1) * SESSIONS_PER_PAGE
      ),
    [filteredSessions, safeHistoryPage]
  );

  const handleApplyTemplate = (template: WorkoutTemplateItem) => {
    const mapExercise = (rawName: string): WorkoutExerciseCode => {
      const lower = rawName.toLowerCase();
      if (lower.includes("bench") || lower.includes("đẩy ngực") || lower.includes("press")) return "BENCH_PRESS";
      if (lower.includes("deadlift") || lower.includes("kéo lưng")) return "DEADLIFT";
      return "SQUAT";
    };
    const nextRows: EditableSetRow[] = [];
    for (const ex of template.exercises) {
      const code = mapExercise(ex.exerciseName);
      const count = Math.max(1, Math.min(8, ex.targetSets));
      const adjustedWeight = computeDeloadWeightKg(ex.targetWeightKg, readinessStatus);
      for (let i = 0; i < count; i++) {
        nextRows.push(
          makeRow(
            code,
            String(adjustedWeight),
            String(ex.targetReps),
            String(ex.targetRpe ?? 8)
          )
        );
      }
    }
    if (nextRows.length > 0) {
      setRows(nextRows);
      setEditingSessionId(null);
      setManualOpen(true);
      setPageTab("LOGS");
      const deloadSuffix =
        readinessStatus === "DELOAD"
          ? isEn
            ? " (adjusted -12.5% for Deload readiness)"
            : " (đã tự giảm 12,5% tải theo mức phục hồi Deload)"
          : "";
      setToast({
        variant: "success",
        message: isEn
          ? `Applied template "${template.name}" (${nextRows.length} sets)${deloadSuffix}.`
          : `Đã áp dụng giáo án "${template.name}" (${nextRows.length} hiệp)${deloadSuffix}.`,
      });
    }
  };

  const handleApplyDeloadToDraft = () => {
    setRows((prev) =>
      prev.map((r) => {
        const current = Number(r.weightKg);
        if (!Number.isFinite(current) || current <= 0) return r;
        return {
          ...r,
          weightKg: String(computeDeloadWeightKg(current, "DELOAD")),
        };
      })
    );
    setManualOpen(true);
    setToast({
      variant: "info",
      message: isEn
        ? "Adjusted today's draft sets by -12.5% (rounded to 2.5 kg) for recovery."
        : "Đã giảm 12,5% mức tạ nháp hôm nay (làm tròn bậc 2,5 kg) để tối ưu phục hồi.",
    });
  };

  return (
    <AppShell
      role="MEMBER"
      title={t("Nhật ký tập luyện", "Workout Journal")}
      subtitle={t(
        "Ghi nhanh buổi tập bằng câu tiếng Việt tự nhiên hoặc nhập thủ công. Hệ thống tự ước tính 1RM Epley cho từng hiệp.",
        "Log sessions via quick natural-language parsing or manual entry with automatic Epley 1RM estimation."
      )}
    >
      {toast && (
        <div style={{ marginBottom: 18 }}>
          <Toast
            variant={toast.variant}
            message={toast.message}
            onClose={() => setToast(null)}
          />
        </div>
      )}

      <div className="gf-workspace">
        <SegmentedTabs
          active={pageTab}
          onChange={setPageTab}
          tabs={[
            {
              key: "LOGS",
              label: isEn ? "Workout Journal" : "Nhật ký buổi tập",
              badge: stats.totalSessions || undefined,
            },
            {
              key: "WORKSPACE",
              label: isEn ? "Templates, Timer & PT Notes" : "Giáo án mẫu, Nghỉ & Ghi chú HLV",
            },
          ]}
        />

        {pageTab === "WORKSPACE" ? (
          <MemberTrainingWorkspace onApplyTemplate={handleApplyTemplate} />
        ) : (
        <>
      <MemberTodayHubCard
        onReadinessChange={setReadinessStatus}
        onApplyDeloadToDraft={handleApplyDeloadToDraft}
        onOpenWorkspace={() => setPageTab("WORKSPACE")}
      />

      {/* Top KPI Summary */}
      <div className="gymai-kpi-grid" style={{ marginBottom: 22 }}>
        <div className="gymai-kpi-card">
          <div className="gymai-kpi-card__label">{t("Buổi tập đã ghi", "Logged Sessions")}</div>
          <div className="gymai-kpi-card__value tabular-nums">{stats.totalSessions}</div>
          <div className="gymai-kpi-card__sub">
            {t(`Tổng cộng ${stats.totalSets} hiệp tập`, `${stats.totalSets} total sets`)}
          </div>
        </div>

        <div className="gymai-kpi-card">
          <div className="gymai-kpi-card__label">{t("1RM Epley cao nhất", "Peak Epley 1RM")}</div>
          <div className="gymai-kpi-card__value tabular-nums">
            {stats.best1Rm > 0 ? (
              <SlidingNumber
                value={stats.best1Rm}
                decimals={1}
                decimalSeparator={isEn ? "." : ","}
                unit=" kg"
              />
            ) : (
              "—"
            )}
          </div>
          <div className="gymai-kpi-card__sub">
            {stats.best1Rm > 0
              ? `${t("Bài tập:", "Lift:")} ${stats.bestExercise}`
              : t("Chưa có dữ liệu mức tạ", "No load data yet")}
          </div>
        </div>

        <div className="gymai-kpi-card">
          <div className="gymai-kpi-card__label">{t("Phiên gần nhất", "Latest Session")}</div>
          <div style={{ marginTop: 6, marginBottom: 8 }}>
            {stats.latestStatus ? (
              <span className={`gymai-chip gymai-chip--${STATUS_META[stats.latestStatus].tone}`}>
                {isEn ? STATUS_META[stats.latestStatus].en : STATUS_META[stats.latestStatus].vi}
              </span>
            ) : (
              <span className="gymai-chip gymai-chip--info">
                {t("Sẵn sàng ghi buổi đầu", "Ready for first session")}
              </span>
            )}
          </div>
          <div className="gymai-kpi-card__sub">
            {t("Hỗ trợ Squat, Bench Press & Deadlift", "Supports Squat, Bench Press & Deadlift")}
          </div>
        </div>
      </div>

      <RestTimerCard />

      {/* Natural Vietnamese Parser & Manual Editor Card */}
      <BorderBeam radius={14}>
      <section className="gymai-card" style={{ marginBottom: 0 }}>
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
              {editingSessionId !== null
                ? t(`Đang chỉnh sửa buổi tập #${editingSessionId}`, `Editing workout session #${editingSessionId}`)
                : t("Nhập liệu nhanh · AI + Thủ công", "Quick Log · AI + Manual")}
            </div>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 600 }}>
              {t("Mô tả buổi tập bằng tiếng Việt", "Describe your workout session")}
            </h2>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <label htmlFor="workout-session-date" className="gymai-label">
              {t("Ngày tập", "Date")}
            </label>
            <input
              id="workout-session-date"
              type="date"
              className="gymai-input"
              style={{ width: "auto" }}
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
            />
          </div>
        </div>

        <div className="gymai-voice-box__input-row" style={{ marginBottom: 12 }}>
          <input
            type="text"
            aria-label={t("Câu mô tả buổi tập", "Workout description input")}
            className="gymai-voice-box__input"
            placeholder={t("Ví dụ: Hôm nay Squat 80kg 3 hiệp 5 cái RPE 8", "e.g. Squat 80kg 3 sets 5 reps RPE 8")}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
          />
          <Button
            type="button"
            variant={listening ? "primary" : "secondary"}
            size="md"
            onClick={handleToggleMic}
          >
            {listening ? (
              <span className="inline-flex items-center gap-2">
                <VoiceWaveIndicator active={true} />
                <span>{t("Đang nghe…", "Listening…")}</span>
              </span>
            ) : (
              t("Nói", "Voice")
            )}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            loading={parsing}
            onClick={() => void handleParse()}
          >
            {t("Tách thông số", "Parse Sets")}
          </Button>
          <Button type="button" variant="ghost" size="md" onClick={handleOpenManualNew}>
            {t("Nhập thủ công", "Manual Entry")}
          </Button>
        </div>

        <div className="gymai-voice-box__samples" style={{ marginBottom: 12 }}>
          {SAMPLE_PROMPTS_BY_LOCALE[locale]
            .filter((sample) => sample !== rawText.trim())
            .map((sample) => (
              <button
                key={sample}
                type="button"
                className="gymai-voice-box__pill"
                onClick={() => setRawText(sample)}
              >
                {sample}
              </button>
            ))}
        </div>

        <div style={{ marginBottom: 16 }}>
          <InlineLogChips
            text={rawText}
            onChangeText={setRawText}
            onApplyParsed={(parsed) => {
              setRows(
                Array.from({ length: parsed.sets }, () =>
                  makeRow(parsed.exercise, String(parsed.weightKg), String(parsed.reps), String(parsed.rpe))
                )
              );
            }}
          />
        </div>

        {parseResult && (
          <div
            className="gymai-auth-notice"
            style={{
              marginBottom: 16,
              borderColor:
                parseResult.status === "PARSE_FAILED"
                  ? "rgba(251, 191, 36, 0.5)"
                  : "var(--border-accent)",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
              }}
            >
              <span>
                {t("Trạng thái tách AI:", "AI Parse Status:")}{" "}
                <strong>
                  {parseResult.status === "PARSE_FAILED"
                    ? t(
                        `PARSE_FAILED (đã thử ${parseResult.parseAttempts}/2 lần — chuyển sang sửa thủ công)`,
                        `PARSE_FAILED (${parseResult.parseAttempts}/2 attempts — switched to manual edit)`
                      )
                    : t(
                        `Thành công sau ${parseResult.parseAttempts} lần thử`,
                        `Succeeded in ${parseResult.parseAttempts} attempt(s)`
                      )}
                </strong>
              </span>
              {parseResult.parsedJson && (
                <button
                  type="button"
                  className="gymai-btn gymai-btn--ghost gymai-btn--sm"
                  onClick={() => setShowRawJson((prev) => !prev)}
                >
                  {showRawJson ? t("Ẩn JSON", "Hide JSON") : t("Xem JSON đã tách", "View Parsed JSON")}
                </button>
              )}
            </div>
            {showRawJson && parseResult.parsedJson && (
              <pre
                style={{
                  margin: "10px 0 0",
                  padding: 12,
                  borderRadius: 8,
                  background: "var(--bg-obsidian)",
                  color: "var(--status-info)",
                  fontSize: 12,
                  overflowX: "auto",
                }}
              >
                {parseResult.parsedJson}
              </pre>
            )}
            <div style={{ display: "flex", justifyContent: "center" }}>
              <MorphingPageDots
                total={totalHistoryPages}
                activeIndex={safeHistoryPage}
                onChange={setHistoryPage}
                ariaLabel={t("Phân trang lịch sử buổi tập", "Workout history pagination")}
              />
            </div>
          </div>
        )}

        {/* Editable Sets Table (Auto-opened after parse or manual click) */}
        {manualOpen && (
          <div
            style={{
              paddingTop: 16,
              borderTop: "1px solid var(--border-subtle)",
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <strong style={{ fontSize: 14 }}>
                {t(`Chi tiết từng hiệp tập (${rows.length} hiệp)`, `Set Breakdown (${rows.length} sets)`)}
              </strong>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setRows((prev) => {
                    const last = prev[prev.length - 1];
                    return [
                      ...prev,
                      makeRow(
                        last?.exercise ?? "SQUAT",
                        last?.weightKg ?? "80",
                        last?.reps ?? "5",
                        last?.rpe ?? "8"
                      ),
                    ];
                  })
                }
              >
                {t("+ Thêm hiệp", "+ Add Set")}
              </Button>
            </div>

            <div className="gymai-table-wrap">
              <table className="gymai-table">
                <thead>
                  <tr>
                    <th>{t("Hiệp", "Set")}</th>
                    <th>{t("Bài tập", "Exercise")}</th>
                    <th>{t("Mức tạ (kg)", "Weight (kg)")}</th>
                    <th>{t("Số nhịp", "Reps")}</th>
                    <th>RPE (1–10)</th>
                    <th>{t("Ước tính 1RM", "Est. 1RM")}</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => {
                    const w = Number(row.weightKg);
                    const r = Number(row.reps);
                    const est1Rm =
                      Number.isFinite(w) && w > 0 && Number.isFinite(r) && r >= 1
                        ? formatViKg(computeEpley1Rm(w, r), locale)
                        : "—";
                    return (
                      <tr key={row.key}>
                        <td className="tabular-nums">#{idx + 1}</td>
                        <td>
                          <select
                            aria-label={`Bài tập hiệp ${idx + 1}`}
                            className="gymai-select"
                            value={row.exercise}
                            onChange={(e) => {
                              const nextEx = e.target.value as WorkoutExerciseCode;
                              setRows((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, exercise: nextEx } : item
                                )
                              );
                            }}
                          >
                            <option value="SQUAT">Squat</option>
                            <option value="BENCH_PRESS">Bench Press</option>
                            <option value="DEADLIFT">Deadlift</option>
                          </select>
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.5"
                            min="0.5"
                            max="500"
                            aria-label={`Mức tạ hiệp ${idx + 1}`}
                            className="gymai-input"
                            style={{ minWidth: 96 }}
                            value={row.weightKg}
                            onChange={(e) => {
                              const val = e.target.value;
                              setRows((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, weightKg: val } : item
                                )
                              );
                            }}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            step="1"
                            min="1"
                            max="100"
                            aria-label={`Số nhịp hiệp ${idx + 1}`}
                            className="gymai-input"
                            style={{ minWidth: 84 }}
                            value={row.reps}
                            onChange={(e) => {
                              const val = e.target.value;
                              setRows((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, reps: val } : item
                                )
                              );
                            }}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            step="1"
                            min="1"
                            max="10"
                            aria-label={`RPE hiệp ${idx + 1}`}
                            className="gymai-input"
                            style={{ minWidth: 80 }}
                            value={row.rpe}
                            onChange={(e) => {
                              const val = e.target.value;
                              setRows((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, rpe: val } : item
                                )
                              );
                            }}
                          />
                        </td>
                        <td
                          className="tabular-nums"
                          style={{ fontWeight: 600, color: "var(--brand-orange-light)" }}
                        >
                          {est1Rm}
                        </td>
                        <td>
                          {rows.length > 1 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setRows((prev) => prev.filter((_, i) => i !== idx))
                              }
                            >
                              {t("Xóa", "Remove")}
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, flexWrap: "wrap" }}>
              {editingSessionId !== null && (
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    setEditingSessionId(null);
                    setRows([makeRow("SQUAT", "80", "5", "8")]);
                  }}
                >
                  {t("Hủy sửa", "Cancel Edit")}
                </Button>
              )}
              <Button
                type="button"
                variant="primary"
                size="md"
                loading={saving}
                onClick={() => void handleSaveWorkout()}
              >
                {editingSessionId !== null
                  ? t("Cập nhật buổi tập", "Update Session")
                  : t("Lưu buổi tập", "Save Session")}
              </Button>
            </div>
          </div>
        )}
      </section>
      </BorderBeam>

      <div style={{ height: 24 }} />

      {/* Workout History Section */}
      <section className="gymai-card">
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
            <h2 style={{ margin: "0 0 4px", fontSize: 19, fontWeight: 600 }}>
              {t("Lịch sử buổi tập của bạn", "Your Workout History")}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
              {t(
                "Mỗi buổi tập tự động tính 1RM cao nhất theo từng bài để đồng bộ sang biểu đồ tiến độ.",
                "Each session computes peak Epley 1RM per lift and syncs to your progress chart."
              )}
            </p>
          </div>

          <div className="gymai-segmented" role="tablist" aria-label={t("Lọc lịch sử theo bài tập", "Filter history by exercise")}>
            {(["ALL", "SQUAT", "BENCH_PRESS", "DEADLIFT"] as const).map((code) => (
              <button
                key={code}
                type="button"
                role="tab"
                aria-selected={filterExercise === code}
                className={`gymai-segmented__btn ${
                  filterExercise === code ? "gymai-segmented__btn--active" : ""
                }`}
                onClick={() => {
                  setFilterExercise(code);
                  setHistoryPage(0);
                }}
              >
                {code === "ALL" ? t("Tất cả", "All") : EXERCISE_LABELS[code]}
              </button>
            ))}
          </div>
        </div>

        {loadingList ? (
          <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>
            {t("Đang tải lịch sử buổi tập...", "Loading workout history...")}
          </p>
        ) : filteredSessions.length === 0 ? (
          <div className="gymai-auth-notice" style={{ textAlign: "center", padding: 24 }}>
            {t(
              "Chưa có buổi tập nào trong mục này. Hãy nhập câu mô tả phía trên để lưu buổi đầu tiên.",
              "No sessions in this filter yet. Describe a workout above to log your first session."
            )}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {pagedSessions.map((session) => {
              const meta = STATUS_META[session.status] ?? {
                vi: session.status,
                en: session.status,
                tone: "info" as const,
              };
              return (
                <article
                  key={session.id}
                  style={{
                    padding: 18,
                    borderRadius: 12,
                    background: "var(--bg-surface)",
                    border: "1px solid var(--border-subtle)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                      <strong className="tabular-nums" style={{ fontSize: 15 }}>
                        {t("Ngày", "Date")} {session.sessionDate}
                      </strong>
                      <span className={`gymai-chip gymai-chip--${meta.tone}`}>{isEn ? meta.en : meta.vi}</span>
                      {Object.entries(session.maxEstimated1RmByExercise ?? {}).map(([ex, max1Rm]) => (
                        <span
                          key={ex}
                          className="gymai-chip gymai-chip--info tabular-nums"
                        >
                          1RM {EXERCISE_LABELS[ex as WorkoutExerciseCode] ?? ex}:{" "}
                          {formatViKg(max1Rm, locale)}
                        </span>
                      ))}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => handleEditSession(session)}
                      >
                        {t("Sửa", "Edit")}
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() => setDeleteTarget(session)}
                      >
                        {t("Xóa", "Delete")}
                      </Button>
                    </div>
                  </div>

                  <p
                    style={{
                      margin: 0,
                      fontSize: 13,
                      color: "var(--text-secondary)",
                      fontStyle: "italic",
                    }}
                  >
                    “{session.rawText}”
                  </p>

                  <div className="gymai-table-wrap">
                    <table className="gymai-table">
                      <thead>
                        <tr>
                          <th>{t("Hiệp", "Set")}</th>
                          <th>{t("Bài tập", "Exercise")}</th>
                          <th>{t("Mức tạ", "Weight")}</th>
                          <th>{t("Số nhịp", "Reps")}</th>
                          <th>RPE</th>
                          <th>1RM Epley</th>
                        </tr>
                      </thead>
                      <tbody>
                        {session.sets.map((s, idx) => (
                          <tr key={s.id ?? idx}>
                            <td className="tabular-nums">{t("Hiệp", "Set")} {s.setNo}</td>
                            <td style={{ fontWeight: 600 }}>
                              {EXERCISE_LABELS[s.exercise] ?? s.exercise}
                            </td>
                            <td className="tabular-nums">{formatViKg(s.weightKg, locale)}</td>
                            <td className="tabular-nums">{s.reps} {t("lần", "reps")}</td>
                            <td className="tabular-nums">RPE {s.rpe}/10</td>
                            <td
                              className="tabular-nums"
                              style={{ fontWeight: 600, color: "var(--brand-orange-light)" }}
                            >
                              {s.estimated1Rm !== undefined ? formatViKg(s.estimated1Rm, locale) : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="gymai-modal-backdrop" role="dialog" aria-modal="true">
          <div className="gymai-modal">
            <h3 className="gymai-modal__title">{t("Xác nhận xóa buổi tập?", "Delete workout session?")}</h3>
            <p className="gymai-modal__desc">
              {t(
                `Bạn có chắc muốn xóa nhật ký ngày ${deleteTarget.sessionDate} (${deleteTarget.sets.length} hiệp tập)? Thao tác này không thể hoàn tác.`,
                `Are you sure you want to delete the log on ${deleteTarget.sessionDate} (${deleteTarget.sets.length} sets)? This cannot be undone.`
              )}
            </p>
            <div className="gymai-modal__actions">
              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
              >
                {t("Hủy", "Cancel")}
              </Button>
              <Button
                type="button"
                variant="danger"
                size="md"
                loading={deleting}
                onClick={() => void handleConfirmDelete()}
              >
                {t("Xóa buổi tập", "Delete Session")}
              </Button>
            </div>
          </div>
        </div>
      )}
        </>
        )}
      </div>
    </AppShell>
  );
}
