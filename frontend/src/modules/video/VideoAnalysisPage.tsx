import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { CameraGuide } from "../../shared/components/CameraGuide";
import {
  MuscleJointMap,
  type MuscleJointFocus,
} from "../../shared/components/MuscleJointMap";
import {
  RepRhythmBar,
  type RepRhythmItem,
} from "../../shared/components/RepRhythmBar";
import { SkeletonReplay } from "../../shared/components/SkeletonReplay";
import { StatusChip } from "../../shared/components/StatusChip";
import { Toast, type ToastVariant } from "../../shared/components/Toast";
import { MESSAGES, type MessageCode } from "../../shared/constants/messages";
import type { PostureViewType } from "../posture/postureApi";
import {
  countChecks,
  DEFAULT_KB_EXERCISE_CODE,
  groupExercisesByPattern,
  LEGACY_EXERCISE_CODES,
  listKbExercises,
  supportsSampleVideo,
  type KbExercise,
} from "./kbApi";
import {
  analyzeVideo,
  listVideoAnalyses,
  type ExerciseType,
  type FrameKeypoints,
  type RepFaultItem,
  type RepResultItem,
  type VideoAnalysisResult,
} from "./videoApi";
import {
  extractVideoPoseFrames,
  getSampleVideoFrames,
  VideoPoseExtractionError,
} from "./videoPoseExtractor";

interface ToastState {
  code?: MessageCode;
  message?: string;
  variant?: ToastVariant;
}

interface ExerciseMeta {
  label: string;
  focus: MuscleJointFocus;
  cameraView: PostureViewType;
  angleBadge: string;
  cameraHint: string;
}

const EXERCISE_META: Record<ExerciseType, ExerciseMeta> = {
  SQUAT: {
    label: "Squat",
    focus: "squat",
    cameraView: "FRONT",
    angleBadge: "Góc trước 30–45° · Squat",
    cameraHint:
      "Đặt máy ngang hông, thấy rõ từ đầu đến cổ chân để đo độ sâu hông và hướng khớp gối.",
  },
  BENCH_PRESS: {
    label: "Bench Press",
    focus: "bench",
    cameraView: "SIDE",
    angleBadge: "Góc ngang băng ghế · Bench Press",
    cameraHint:
      "Quay ngang thân ghế, đảm bảo thấy đủ hai vai, khuỷu tay và cổ tay xuyên suốt quỹ đạo đẩy.",
  },
  DEADLIFT: {
    label: "Deadlift",
    focus: "deadlift",
    cameraView: "SIDE",
    angleBadge: "Góc nghiêng 90° · Deadlift",
    cameraHint:
      "Đặt máy vuông góc bên hông để hệ thống theo dõi độ thẳng lưng dưới và đường kéo thanh đòn.",
  },
};

const EXERCISES: readonly ExerciseType[] = ["SQUAT", "BENCH_PRESS", "DEADLIFT"];

function formatDateTimeVi(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getRepFaultTags(rep: RepResultItem): string[] {
  if (rep.faults && rep.faults.length > 0) {
    return rep.faults.map((f) => f.nameVi);
  }
  const tags: string[] = [];
  if (!rep.depthOk) tags.push("Chưa đủ sâu");
  if (rep.kneeValgus) tags.push("Chụm gối");
  if (rep.backRounding) tags.push("Cong lưng");
  if (rep.asymmetry) tags.push("Lệch trục");
  if (rep.isSlow) tags.push("Nhịp chậm");
  return tags;
}

function formatMeasure(value: number | null, unit: string | null): string {
  if (value == null) return "—";
  if (unit === "°") return `${Math.round(value)}°`;
  if (unit === "ms") return `${(value / 1000).toFixed(1).replace(".", ",")}s`;
  return value.toFixed(2).replace(".", ",");
}

function describeFault(fault: RepFaultItem): string {
  const measured = formatMeasure(fault.measuredValue, fault.unit);
  const threshold = formatMeasure(fault.thresholdValue, fault.unit);
  const fix = fault.fixVi ? ` ${fault.fixVi}` : "";
  return `${fault.nameVi}: đo ${measured}, ngưỡng ${threshold}.${fix}`;
}

function toRhythmItems(reps: RepResultItem[]): RepRhythmItem[] {
  return reps.map((rep) => ({
    rep: rep.repIndex,
    durationSec: Math.max(0.4, rep.durationMs / 1000),
    status: rep.isSlow ? "slow" : rep.aiFlagged ? "warn" : "ok",
    note: rep.summaryVi,
  }));
}

function analysisLabel(item: VideoAnalysisResult): string {
  return item.exerciseNameVi ?? EXERCISE_META[item.exercise]?.label ?? item.exercise;
}

export function VideoAnalysisPage() {
  const [legacyExercise, setLegacyExercise] = useState<ExerciseType>("SQUAT");
  const [kbExercises, setKbExercises] = useState<KbExercise[]>([]);
  const [exerciseCode, setExerciseCode] = useState<string>(DEFAULT_KB_EXERCISE_CODE);
  const [frames, setFrames] = useState<FrameKeypoints[]>([]);
  const [result, setResult] = useState<VideoAnalysisResult | null>(null);
  const [selectedRepIndex, setSelectedRepIndex] = useState<number | null>(null);
  const [activeFrame, setActiveFrame] = useState<number>(0);

  const [extracting, setExtracting] = useState(false);
  const [extractProgress, setExtractProgress] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const [history, setHistory] = useState<VideoAnalysisResult[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await listVideoAnalyses();
      if (res.data) {
        setHistory(res.data);
      }
    } catch {
      // Keep page usable even if history endpoint is empty or offline
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    void loadHistory();
    listKbExercises()
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setKbExercises(res.data);
        }
      })
      .catch(() => {
        // Kho kiến thức chưa sẵn sàng: trang vẫn dùng được với 3 bài cũ
      });
  }, []);

  const kbReady = kbExercises.length > 0;
  const kbGroups = useMemo(() => groupExercisesByPattern(kbExercises), [kbExercises]);
  const selectedKb = useMemo(
    () => kbExercises.find((e) => e.code === exerciseCode) ?? null,
    [kbExercises, exerciseCode]
  );
  const exercise: ExerciseType =
    kbReady && selectedKb ? selectedKb.replayProfile : legacyExercise;
  const sampleSupported = !kbReady || supportsSampleVideo(selectedKb);

  const selectedRep = useMemo(() => {
    if (!result || selectedRepIndex === null) return null;
    return result.reps.find((r) => r.repIndex === selectedRepIndex) ?? null;
  }, [result, selectedRepIndex]);

  const rhythmItems = useMemo(
    () => (result ? toRhythmItems(result.reps) : []),
    [result]
  );

  const handleSelectRep = (repNumber: number) => {
    setSelectedRepIndex(repNumber);
    const matched = result?.reps.find((r) => r.repIndex === repNumber);
    if (matched) {
      setActiveFrame(matched.peakFrameIndex);
    }
  };

  const runServerAnalysis = async (
    targetExercise: ExerciseType,
    fps: number,
    extractedFrames: FrameKeypoints[]
  ) => {
    setAnalyzing(true);
    try {
      const res = await analyzeVideo({
        exercise: targetExercise,
        exerciseCode: kbReady && selectedKb ? selectedKb.code : undefined,
        fps,
        frames: extractedFrames,
      });
      if (res.data) {
        const analysis = res.data;
        const replayFrames =
          analysis.frames && analysis.frames.length > 0
            ? analysis.frames
            : extractedFrames;
        setFrames(replayFrames);
        setResult(analysis);

        const firstFlagged =
          analysis.reps.find((r) => r.aiFlagged) ?? analysis.reps[0] ?? null;
        if (firstFlagged) {
          setSelectedRepIndex(firstFlagged.repIndex);
          setActiveFrame(firstFlagged.peakFrameIndex);
        } else {
          setSelectedRepIndex(null);
          setActiveFrame(0);
        }

        setToast({
          code: analysis.status === "PENDING_REVIEW" ? "MSG-06" : "MSG-10",
          variant: "success",
        });
        void loadHistory();
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setToast({ message: err.message, variant: "error" });
      } else {
        setToast({
          message:
            "Không thể kết nối máy chủ phân tích video. Vui lòng thử lại.",
          variant: "error",
        });
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const clearResult = () => {
    setResult(null);
    setFrames([]);
    setSelectedRepIndex(null);
    setActiveFrame(0);
    setToast(null);
  };

  const handleExerciseChange = (next: ExerciseType) => {
    if (next === legacyExercise) return;
    setLegacyExercise(next);
    clearResult();
  };

  const handleKbExerciseChange = (code: string) => {
    if (code === exerciseCode) return;
    setExerciseCode(code);
    clearResult();
  };

  const handlePickVideo = () => {
    fileInputRef.current?.click();
  };

  const handleVideoFileChange = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setToast(null);
    setResult(null);
    setSelectedRepIndex(null);
    setExtracting(true);
    setExtractProgress(0);

    try {
      const extracted = await extractVideoPoseFrames(file, setExtractProgress);
      setFrames(extracted.frames);
      setExtracting(false);
      await runServerAnalysis(exercise, extracted.fps, extracted.frames);
    } catch (err) {
      setExtracting(false);
      setFrames([]);
      if (err instanceof VideoPoseExtractionError) {
        setToast({ code: "MSG-02", variant: "error" });
      } else {
        setToast({ message: MESSAGES["MSG-02"], variant: "error" });
      }
    }
  };

  const handleUseSample = async () => {
    setToast(null);
    setResult(null);
    setSelectedRepIndex(null);
    const sample = getSampleVideoFrames(exercise);
    setFrames(sample.frames);
    await runServerAnalysis(exercise, sample.fps, sample.frames);
  };

  const handleReset = () => {
    clearResult();
  };

  const handleOpenHistoryItem = (item: VideoAnalysisResult) => {
    setLegacyExercise(item.exercise);
    setExerciseCode(item.exerciseCode ?? LEGACY_EXERCISE_CODES[item.exercise]);
    const replayFrames =
      item.frames && item.frames.length > 0
        ? item.frames
        : getSampleVideoFrames(item.exercise).frames;
    setFrames(replayFrames);
    setResult(item);
    const initialRep =
      item.reps.find((r) => r.aiFlagged) ?? item.reps[0] ?? null;
    if (initialRep) {
      setSelectedRepIndex(initialRep.repIndex);
      setActiveFrame(initialRep.peakFrameIndex);
    } else {
      setSelectedRepIndex(null);
      setActiveFrame(0);
    }
    setToast(null);
  };

  const busy = extracting || analyzing;
  const legacyMeta = EXERCISE_META[exercise];
  const meta: ExerciseMeta =
    kbReady && selectedKb
      ? {
          label: selectedKb.nameVi,
          focus: legacyMeta.focus,
          cameraView: selectedKb.cameraView,
          angleBadge: `${
            selectedKb.cameraView === "FRONT" ? "Góc chính diện" : "Góc nghiêng 90°"
          } · ${selectedKb.nameVi}`,
          cameraHint: `Đặt máy ${
            selectedKb.cameraView === "FRONT" ? "trước mặt" : "ngang bên hông"
          }, thấy rõ ${selectedKb.primaryJointVi.toLowerCase()} trong suốt động tác.`,
        }
      : legacyMeta;
  const checkCount = kbReady && selectedKb ? countChecks(selectedKb) : 4;
  const flaggedCount = result
    ? result.reps.filter((r) => r.aiFlagged).length
    : 0;

  return (
    <AppShell
      role="MEMBER"
      title="Phân tích video kỹ thuật"
      subtitle="Video được trích xuất 33 điểm khớp trực tiếp trên trình duyệt — 0 video gửi lên máy chủ."
    >
      {/* Hidden local video file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/quicktime,video/webm"
        onChange={handleVideoFileChange}
        style={{ display: "none" }}
        aria-label="Chọn video tập luyện từ máy"
      />

      {/* Toolbar: Exercise Selector + Actions */}
      <section
        className="gymai-posture-toolbar"
        aria-label="Chọn bài tập và nguồn video"
      >
        {kbReady ? (
          <label className="gymai-field" style={{ minWidth: 300, margin: 0 }}>
            <span className="gymai-label">
              Bài tập / máy tập ({kbExercises.length} bài trong kho)
            </span>
            <select
              className="gymai-input"
              value={exerciseCode}
              onChange={(e) => handleKbExerciseChange(e.target.value)}
              disabled={busy}
              aria-label="Chọn bài tập trong kho kiến thức"
            >
              {kbGroups.map((group) => (
                <optgroup key={group.patternCode} label={group.patternNameVi}>
                  {group.items.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.nameVi}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        ) : (
          <div
            className="gymai-segmented"
            role="group"
            aria-label="Chọn bài tập phân tích"
          >
            {EXERCISES.map((ex) => (
              <button
                key={ex}
                type="button"
                className={`gymai-segmented__btn ${
                  legacyExercise === ex ? "gymai-segmented__btn--active" : ""
                }`}
                aria-pressed={legacyExercise === ex}
                onClick={() => handleExerciseChange(ex)}
                disabled={busy}
              >
                {EXERCISE_META[ex].label}
              </button>
            ))}
          </div>
        )}

        <div className="gymai-posture-actions">
          <Button
            variant="primary"
            onClick={handlePickVideo}
            loading={extracting}
            disabled={analyzing}
          >
            {extracting
              ? `Đang trích xuất khớp (${extractProgress}%)...`
              : "Chọn video từ máy"}
          </Button>
          <span
            title={
              sampleSupported
                ? undefined
                : "Video mẫu chỉ có chuyển động gối, hông và khuỷu. Hãy quay video thật cho bài này."
            }
          >
            <Button
              variant="secondary"
              onClick={handleUseSample}
              loading={analyzing && !extracting}
              disabled={extracting || !sampleSupported}
            >
              Dùng video mẫu thử ngay
            </Button>
          </span>
          {result && (
            <Button variant="ghost" onClick={handleReset} disabled={busy}>
              Chọn lại
            </Button>
          )}
        </div>
      </section>

      {toast && (
        <div style={{ marginBottom: 20 }}>
          <Toast
            code={toast.code}
            message={toast.message}
            variant={toast.variant}
            onClose={() => setToast(null)}
          />
        </div>
      )}

      {/* Main 2-column biomechanical workspace */}
      <div className="gymai-posture-grid">
        {/* Left column: CameraGuide (before) OR SkeletonReplay (after) + Privacy Badge + MuscleJointMap */}
        <section className="gymai-card gymai-posture-visual-card">
          {result && frames.length > 0 ? (
            <SkeletonReplay
              frames={frames}
              fps={result.fps || 10}
              exercise={result.exercise}
              activeFrame={activeFrame}
              onFrameChange={setActiveFrame}
              selectedRep={selectedRep}
            />
          ) : (
            <CameraGuide
              viewType={meta.cameraView}
              landmarkCount={frames[0]?.keypoints.length ?? 0}
              extracting={extracting}
              badgeLabel={meta.angleBadge}
              hintText={meta.cameraHint}
              emptyLabel="Chưa có video"
            />
          )}

          <div className="gymai-privacy-badge" role="note">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <span>
              <strong>0 video gửi lên máy chủ</strong> — Video của bạn không rời
              khỏi thiết bị; chỉ tọa độ 33 khớp được gửi để tính góc động tác và
              phát lại trên SkeletonReplay 2D.
            </span>
          </div>

          <MuscleJointMap focus={meta.focus} />
        </section>

        {/* Right column: Status + KPIs + Interactive RepRhythmBar + Rep List + Explainable AI */}
        <section className="gymai-posture-results">
          {!result ? (
            <article className="gymai-card gymai-explainable-card">
              <header className="gymai-explainable-card__header">
                <div>
                  <span className="gymai-explainable-card__eyebrow">
                    Phân tích sinh cơ học · {meta.label}
                  </span>
                  <h2 className="gymai-explainable-card__title">
                    Sẵn sàng chấm lỗi từng nhịp tập
                  </h2>
                </div>
              </header>

              <p className="gymai-explainable-empty">
                Chọn video từ máy hoặc nhấn{" "}
                <strong>Dùng video mẫu thử ngay</strong> để xem hệ thống tách
                từng lần lặp, chấm các lỗi đã khai báo cho bài này trong kho kiến
                thức (biên độ, chụm gối, nghiêng thân, lệch hai bên, nhịp chậm) và
                tua thẳng khung xương 2D tới đúng khung hình đỉnh lỗi.
              </p>

              {kbReady && selectedKb && (
                <div className="gymai-explainable-section">
                  <div className="gymai-explainable-section__head">
                    <h3 className="gymai-explainable-section__title">
                      Kỹ thuật chuẩn · {selectedKb.patternNameVi}
                    </h3>
                  </div>
                  <p className="gymai-explainable-empty">{selectedKb.cuesVi}</p>
                  <p className="gymai-explainable-empty">
                    Cơ chính: {selectedKb.primaryMusclesVi}. {selectedKb.primaryJointVi}{" "}
                    {selectedKb.repPeak === "MIN_ANGLE" ? "cần gập tới" : "cần mở tới"}{" "}
                    {selectedKb.repPeak === "MIN_ANGLE" ? "≤" : "≥"}{" "}
                    {Math.round(selectedKb.targetAngleDeg)}°.
                  </p>
                  <p className="gymai-explainable-empty" style={{ fontSize: 12 }}>
                    Nguồn kỹ thuật: {selectedKb.techniqueSource?.title ?? "—"}. Ngưỡng:{" "}
                    {selectedKb.thresholdSource?.title ?? "—"}.
                  </p>
                </div>
              )}

              <div className="gymai-kpi-grid" aria-label="Thông số mặc định">
                <article className="gymai-kpi-card">
                  <div className="gymai-kpi-card__label">Bài tập</div>
                  <div className="gymai-kpi-card__value">{meta.label}</div>
                  <div className="gymai-kpi-card__sub">Góc quay chuẩn</div>
                </article>
                <article className="gymai-kpi-card">
                  <div className="gymai-kpi-card__label">Quyền riêng tư</div>
                  <div className="gymai-kpi-card__value">100%</div>
                  <div className="gymai-kpi-card__sub">Xử lý video tại máy</div>
                </article>
                <article className="gymai-kpi-card">
                  <div className="gymai-kpi-card__label">Lỗi kiểm tra</div>
                  <div className="gymai-kpi-card__value">{checkCount} lỗi</div>
                  <div className="gymai-kpi-card__sub">Rule Engine + PT</div>
                </article>
              </div>
            </article>
          ) : (
            <>
              {/* Status Header + KPIs */}
              <article className="gymai-card gymai-video-summary-card">
                <div className="gymai-video-summary-card__head">
                  <div>
                    <span className="gymai-explainable-card__eyebrow">
                      Kết quả phân tích · {analysisLabel(result)}
                    </span>
                    <h2 className="gymai-explainable-card__title">
                      Tổng quan buổi quay #{result.id}
                    </h2>
                  </div>
                  <StatusChip status={result.status} />
                </div>

                <div className="gymai-kpi-grid">
                  <article className="gymai-kpi-card">
                    <div className="gymai-kpi-card__label">Số lần lặp</div>
                    <div className="gymai-kpi-card__value tabular-nums">
                      {result.repCount}
                    </div>
                    <div className="gymai-kpi-card__sub">
                      {result.frameCount} khung hình · {result.fps} fps
                    </div>
                  </article>

                  <article className="gymai-kpi-card">
                    <div className="gymai-kpi-card__label">Cần chỉnh sửa</div>
                    <div className="gymai-kpi-card__value tabular-nums">
                      {flaggedCount}/{result.repCount}
                    </div>
                    <div className="gymai-kpi-card__sub">
                      {flaggedCount === 0
                        ? "Tất cả đều đạt chuẩn"
                        : "Nhấn vào lần lặp để soi khớp"}
                    </div>
                  </article>

                  <article className="gymai-kpi-card">
                    <div className="gymai-kpi-card__label">Đạt chuẩn</div>
                    <div className="gymai-kpi-card__value tabular-nums">
                      {Math.max(0, result.repCount - flaggedCount)}
                    </div>
                    <div className="gymai-kpi-card__sub">
                      Nhịp ổn định, đúng biên độ
                    </div>
                  </article>
                </div>
              </article>

              {/* Interactive RepRhythmBar — Click any rep bar -> seeks SkeletonReplay */}
              {rhythmItems.length > 0 && (
                <article className="gymai-card" style={{ padding: 18 }}>
                  <RepRhythmBar
                    reps={rhythmItems}
                    selectedRep={selectedRepIndex ?? rhythmItems[0].rep}
                    onSelectRep={handleSelectRep}
                  />
                </article>
              )}

              {/* Clickable Rep Breakdown List */}
              <article className="gymai-card gymai-explainable-card">
                <header className="gymai-explainable-card__header">
                  <div>
                    <span className="gymai-explainable-card__eyebrow">
                      Chi tiết từng lần lặp
                    </span>
                    <h3 className="gymai-explainable-card__title">
                      Nhấn một lần lặp để nhảy tới đúng khung hình lỗi
                    </h3>
                  </div>
                </header>

                <ul className="gymai-rep-list" aria-label="Danh sách các lần lặp">
                  {result.reps.map((rep) => {
                    const isSelected = rep.repIndex === selectedRepIndex;
                    const faultTags = getRepFaultTags(rep);
                    const faultDetails = rep.faults ?? [];
                    const durationSec = (rep.durationMs / 1000)
                      .toFixed(1)
                      .replace(".", ",");

                    return (
                      <li key={rep.repIndex}>
                        <button
                          type="button"
                          className={`gymai-rep-row ${
                            isSelected ? "gymai-rep-row--active" : ""
                          }`}
                          aria-pressed={isSelected}
                          onClick={() => handleSelectRep(rep.repIndex)}
                        >
                          <div className="gymai-rep-row__top">
                            <span className="gymai-rep-row__title">
                              <span
                                className={`gymai-rep-row__dot ${
                                  rep.isSlow
                                    ? "gymai-rep-row__dot--slow"
                                    : rep.aiFlagged
                                      ? "gymai-rep-row__dot--warn"
                                      : "gymai-rep-row__dot--ok"
                                }`}
                                aria-hidden="true"
                              />
                              Lần {rep.repIndex}
                            </span>

                            <span className="gymai-rep-row__meta tabular-nums">
                              {durationSec}s · Frame {rep.peakFrameIndex + 1}
                            </span>
                          </div>

                          <p className="gymai-rep-row__summary">
                            {rep.summaryVi}
                          </p>

                          {isSelected &&
                            faultDetails.map((fault) => (
                              <p
                                key={fault.errorType}
                                className="gymai-rep-row__summary"
                                style={{ fontSize: 12, opacity: 0.85 }}
                              >
                                {describeFault(fault)}
                              </p>
                            ))}

                          <div className="gymai-rep-row__tags">
                            {faultTags.length === 0 ? (
                              <span className="gymai-chip gymai-chip--success">
                                Đạt chuẩn
                              </span>
                            ) : (
                              faultTags.map((tag) => (
                                <span
                                  key={tag}
                                  className="gymai-chip gymai-chip--warning"
                                >
                                  {tag}
                                </span>
                              ))
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                {/* Calm Explainable AI Box */}
                <div className="gymai-explainable-section gymai-explainable-section--ai">
                  <div className="gymai-explainable-section__head">
                    <span className="gymai-layer-badge gymai-layer-badge--ai">
                      {result.finalFeedback ? "PT duyệt" : "AI"}
                    </span>
                    <h3 className="gymai-explainable-section__title">
                      Gợi ý cải thiện dành cho bạn
                    </h3>
                  </div>

                  <div className="gymai-ai-feedback-box">
                    <p className="gymai-ai-feedback-box__text">
                      {result.finalFeedback || result.aiFeedback}
                    </p>
                    <div className="gymai-ai-feedback-box__note">
                      {result.finalFeedback
                        ? "Phản hồi đã được Huấn luyện viên xác nhận dựa trên khung xương 2D."
                        : "Gợi ý được diễn đạt từ số đo góc khớp của Rule Engine và kho kiến thức bài tập, không thay thế tư vấn y khoa."}
                    </div>
                  </div>
                </div>
              </article>
            </>
          )}
        </section>
      </div>

      {/* Recent Video Analysis History Table */}
      <section
        className="gymai-card gymai-video-history"
        aria-label="Lịch sử phân tích video gần đây"
      >
        <div className="gymai-video-history__head">
          <div>
            <h2 className="gymai-video-history__title">
              Lịch sử phân tích gần đây
            </h2>
            <p className="gymai-video-history__sub">
              Nhấn “Xem lại” để mở lại khung xương 2D và chi tiết từng lần lặp.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void loadHistory()}
            disabled={loadingHistory}
          >
            Làm mới
          </Button>
        </div>

        {loadingHistory ? (
          <p className="gymai-explainable-empty">
            Đang tải danh sách lịch sử phân tích...
          </p>
        ) : history.length === 0 ? (
          <p className="gymai-explainable-empty">
            Chưa có bản phân tích video nào. Hãy chọn video hoặc thử ngay với
            video mẫu ở trên.
          </p>
        ) : (
          <div className="gymai-table-wrap">
            <table className="gymai-table">
              <thead>
                <tr>
                  <th>Bài tập</th>
                  <th>Số nhịp</th>
                  <th>Trạng thái</th>
                  <th>Thời gian (UTC+7)</th>
                  <th style={{ textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{analysisLabel(item)}</strong>
                    </td>
                    <td className="tabular-nums">{item.repCount} lần</td>
                    <td>
                      <StatusChip status={item.status} />
                    </td>
                    <td className="tabular-nums">
                      {formatDateTimeVi(item.createdAt)}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleOpenHistoryItem(item)}
                      >
                        Xem lại
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AppShell>
  );
}
