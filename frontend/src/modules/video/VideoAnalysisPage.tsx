import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { CaptureGuideBanner } from "../../shared/components/CaptureGuideBanner";
import { SkeletonReplay } from "../../shared/components/SkeletonReplay";
import { StatusChip } from "../../shared/components/StatusChip";
import { Toast, type ToastVariant } from "../../shared/components/Toast";
import { MESSAGES, type MessageCode } from "../../shared/constants/messages";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { BorderBeam } from "../../shared/ui/BorderBeam";
import { SegmentedTabs } from "../../shared/ui/GymFlowPrimitives";
import { MorphingPageDots } from "../../shared/ui/MorphingPageDots";
import mediaManifestRaw from "../atlas/gymflowMediaManifest.json";
import {
  DEFAULT_KB_EXERCISE_CODE,
  groupExercisesByPattern,
  LEGACY_EXERCISE_CODES,
  listKbExercises,
  supportsSampleVideo,
  type KbExercise,
} from "./kbApi";
import {
  analyzeVideo,
  getLatestPoseComparison,
  listVideoAnalyses,
  type ExerciseType,
  type FrameKeypoints,
  type MemberPoseCompareResponse,
  type RepResultItem,
  type VideoAnalysisResult,
} from "./videoApi";
import {
  extractVideoPoseFrames,
  getSampleVideoFrames,
  VideoPoseExtractionError,
} from "./videoPoseExtractor";
import { resolveWorkoutVideoUrl } from "./workoutVideoCatalog";

const mediaManifest = mediaManifestRaw as { imgDirs?: string[]; gifs?: string[] };

interface ToastState {
  code?: MessageCode;
  message?: string;
  variant?: ToastVariant;
}

const LEGACY_LABELS: Record<ExerciseType, string> = {
  SQUAT: "Squat",
  BENCH_PRESS: "Bench Press",
  DEADLIFT: "Deadlift",
};

function formatDateTimeLocale(iso: string, isEn: boolean): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(isEn ? "en-US" : "vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function formatMeasure(val: number | null, unit: string | null, isEn: boolean): string {
  if (val == null) return "—";
  if (unit === "°") return `${Math.round(val)}°`;
  if (unit === "ms") {
    const num = (val / 1000).toFixed(1);
    return `${isEn ? num : num.replace(".", ",")}s`;
  }
  const num = val.toFixed(2);
  return isEn ? num : num.replace(".", ",");
}

function resolveVisualMedia(kb: KbExercise | null, exercise: ExerciseType): string | null {
  if (kb?.gifFile && mediaManifest.gifs?.includes(kb.gifFile)) {
    return `/exercise-gif/${kb.gifFile}`;
  }
  if (kb?.imgDir && mediaManifest.imgDirs?.includes(kb.imgDir)) {
    return `/exercise-img/${kb.imgDir}/0.jpg`;
  }
  if (exercise === "SQUAT") return "/exercise-img/Barbell_Squat/0.jpg";
  if (exercise === "BENCH_PRESS") return "/exercise-img/Barbell_Bench_Press_-_Medium_Grip/0.jpg";
  return "/exercise-img/Barbell_Deadlift/0.jpg";
}

/** AI nhận diện dáng chuyển động từ chuỗi khung xương để gợi ý bài tương đồng nhất */
function inferSuggestedExerciseType(frames: FrameKeypoints[]): ExerciseType {
  if (!frames || frames.length < 4) return "SQUAT";
  let hipYs: number[] = [];
  let shoulderYs: number[] = [];
  let wristYs: number[] = [];
  for (const f of frames) {
    const lHip = f.keypoints[23];
    const rHip = f.keypoints[24];
    const lSho = f.keypoints[11];
    const rSho = f.keypoints[12];
    const lWri = f.keypoints[15];
    const rWri = f.keypoints[16];
    if (lHip && rHip) hipYs.push((lHip.y + rHip.y) / 2);
    if (lSho && rSho) shoulderYs.push((lSho.y + rSho.y) / 2);
    if (lWri && rWri) wristYs.push((lWri.y + rWri.y) / 2);
  }
  if (hipYs.length < 3 || shoulderYs.length < 3) return "SQUAT";
  const hipSpan = Math.max(...hipYs) - Math.min(...hipYs);
  const shoSpan = Math.max(...shoulderYs) - Math.min(...shoulderYs);
  const wriSpan = wristYs.length > 2 ? Math.max(...wristYs) - Math.min(...wristYs) : 0;

  if (wriSpan > hipSpan * 1.15 && hipSpan < 0.08) return "BENCH_PRESS";
  if (shoSpan > hipSpan * 1.25) return "DEADLIFT";
  return "SQUAT";
}

export function VideoAnalysisPage() {
  const { locale, t } = useLocale();
  const isEn = locale === "en";
  const [searchParams] = useSearchParams();
  const [legacyExercise, setLegacyExercise] = useState<ExerciseType>("SQUAT");
  const [kbExercises, setKbExercises] = useState<KbExercise[]>([]);
  const [exerciseCode, setExerciseCode] = useState<string>(DEFAULT_KB_EXERCISE_CODE);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [suggestedType, setSuggestedType] = useState<ExerciseType | null>(null);

  const [frames, setFrames] = useState<FrameKeypoints[]>([]);
  const [analysisFps, setAnalysisFps] = useState<number>(10);
  const [result, setResult] = useState<VideoAnalysisResult | null>(null);
  const [resultTab, setResultTab] = useState<"OVERVIEW" | "REPLAY" | "COMPARE">("OVERVIEW");
  const [compareState, setCompareState] = useState<{
    available: boolean;
    data?: MemberPoseCompareResponse;
  } | null>(null);
  const [selectedRepIndex, setSelectedRepIndex] = useState<number>(1);
  const [extracting, setExtracting] = useState(false);
  const [extractProgress, setExtractProgress] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [history, setHistory] = useState<VideoAnalysisResult[]>([]);
  const [historyPage, setHistoryPage] = useState(0);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [localVideoUrl, setLocalVideoUrl] = useState<string | null>(null);
  const [videoLoadError, setVideoLoadError] = useState(false);
  const [activeFrame, setActiveFrame] = useState<number>(0);
  const [isVideoPlaying, setIsVideoPlaying] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const loadHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await listVideoAnalyses();
      if (res.data) setHistory(res.data);
    } catch {
      // ignore
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    void loadHistory();
    const requestedCode = searchParams.get("exerciseCode");
    listKbExercises()
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setKbExercises(res.data);
          if (requestedCode) {
            const found = res.data.find((x) => x.code === requestedCode.toUpperCase());
            if (found) setExerciseCode(found.code);
          }
        }
      })
      .catch(() => {
        // fallback to legacy 3 exercises
      });
  }, []);

  const filteredKbExercises = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return kbExercises;
    return kbExercises.filter(
      (ex) =>
        ex.nameVi.toLowerCase().includes(q) ||
        ex.nameEn.toLowerCase().includes(q) ||
        ex.patternNameVi.toLowerCase().includes(q)
    );
  }, [kbExercises, searchTerm]);

  const kbReady = kbExercises.length > 0;
  const kbGroups = useMemo(() => groupExercisesByPattern(filteredKbExercises), [filteredKbExercises]);
  const selectedKb = useMemo(
    () => kbExercises.find((e) => e.code === exerciseCode) ?? null,
    [kbExercises, exerciseCode]
  );
  const exercise: ExerciseType = kbReady && selectedKb ? selectedKb.replayProfile : legacyExercise;
  const sampleSupported = !kbReady || supportsSampleVideo(selectedKb);
  const mediaSrc = useMemo(() => resolveVisualMedia(selectedKb, exercise), [selectedKb, exercise]);
  const activeVideoUrl = useMemo(
    () => localVideoUrl ?? resolveWorkoutVideoUrl(kbReady && selectedKb ? selectedKb.code : undefined, exercise),
    [localVideoUrl, kbReady, selectedKb, exercise]
  );

  useEffect(() => {
    setVideoLoadError(false);
  }, [activeVideoUrl]);

  useEffect(() => {
    return () => {
      if (localVideoUrl) {
        URL.revokeObjectURL(localVideoUrl);
      }
    };
  }, [localVideoUrl]);

  useEffect(() => {
    if (!isVideoPlaying || frames.length <= 1) return;
    let rafId = 0;
    const syncFrame = () => {
      const vid = videoRef.current;
      if (vid && Number.isFinite(vid.duration) && vid.duration > 0) {
        const idx =
          analysisFps > 0
            ? Math.min(
                frames.length - 1,
                Math.max(0, Math.round(vid.currentTime * analysisFps))
              )
            : Math.min(
                frames.length - 1,
                Math.max(0, Math.floor((vid.currentTime / vid.duration) * frames.length))
              );
        setActiveFrame(idx);
      }
      rafId = window.requestAnimationFrame(syncFrame);
    };
    rafId = window.requestAnimationFrame(syncFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [isVideoPlaying, frames.length, analysisFps]);

  const selectedRep: RepResultItem | null = useMemo(() => {
    if (!result || result.reps.length === 0) return null;
    return result.reps.find((r) => r.repIndex === selectedRepIndex) ?? result.reps[0];
  }, [result, selectedRepIndex]);

  const clearState = () => {
    setResult(null);
    setFrames([]);
    setSuggestedType(null);
    setSelectedRepIndex(1);
    setActiveFrame(0);
    setIsVideoPlaying(false);
    setLocalVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setToast(null);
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
        setFrames(res.data.frames && res.data.frames.length > 0 ? res.data.frames : extractedFrames);
        setResult(res.data);
        setResultTab("OVERVIEW");
        const flagged = res.data.reps.find((r) => r.aiFlagged) ?? res.data.reps[0];
        setSelectedRepIndex(flagged ? flagged.repIndex : 1);
        void getLatestPoseComparison(res.data.exerciseNameVi ?? res.data.exercise).then(setCompareState);
        setToast({
          message:
            res.data.status === "PENDING_REVIEW"
              ? t(
                  MESSAGES["MSG-06"],
                  "Analysis submitted and flagged for trainer review."
                )
              : t(MESSAGES["MSG-10"], "Video technique analysis completed."),
          variant: "success",
        });
        void loadHistory();
      }
    } catch (err) {
      setToast({
        message:
          err instanceof ApiError
            ? err.message
            : t(
                "Không thể kết nối máy chủ phân tích video.",
                "Cannot connect to video analysis server."
              ),
        variant: "error",
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleVideoFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setToast({
        message: t("Vui lòng chọn tệp video hợp lệ (MP4, MOV, WEBM).", "Please select a valid video file (MP4, MOV, WEBM)."),
        variant: "error",
      });
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      setToast({
        message: t("Video vượt quá giới hạn 100MB.", "Video exceeds the 100MB size limit."),
        variant: "error",
      });
      return;
    }
    setToast(null);
    setResult(null);
    setSuggestedType(null);
    setActiveFrame(0);
    setIsVideoPlaying(false);
    const objectUrl = URL.createObjectURL(file);
    setLocalVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return objectUrl;
    });
    setExtracting(true);
    setExtractProgress(0);
    try {
      const extracted = await extractVideoPoseFrames(file, setExtractProgress);
      const inferred = inferSuggestedExerciseType(extracted.frames);
      setSuggestedType(inferred);
      setAnalysisFps(extracted.fps);
      setFrames(extracted.frames);
      setExtracting(false);
      await runServerAnalysis(exercise, extracted.fps, extracted.frames);
    } catch (err) {
      setExtracting(false);
      setFrames([]);
      setToast({
        message: t(
          MESSAGES["MSG-02"],
          "Could not extract valid pose keypoints from the video."
        ),
        variant: "error",
      });
    }
  };

  const applySuggestedExercise = async () => {
    if (!suggestedType) return;
    setLegacyExercise(suggestedType);
    const code = LEGACY_EXERCISE_CODES[suggestedType];
    if (kbExercises.some((x) => x.code === code)) {
      setExerciseCode(code);
    }
    if (frames.length > 0) {
      await runServerAnalysis(suggestedType, 10, frames);
    }
  };

  const handleUseSample = async () => {
    setToast(null);
    setResult(null);
    setSuggestedType(null);
    setActiveFrame(0);
    setLocalVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });

    let targetFps = 10;
    let targetFrames: FrameKeypoints[] = [];
    const sampleUrl = resolveWorkoutVideoUrl(
      kbReady && selectedKb ? selectedKb.code : undefined,
      exercise
    );
    if (sampleUrl && typeof window !== "undefined") {
      setExtracting(true);
      setExtractProgress(0);
      try {
        const extracted = await extractVideoPoseFrames(sampleUrl, setExtractProgress);
        targetFps = extracted.fps;
        targetFrames = extracted.frames;
      } catch {
        const sample = getSampleVideoFrames(exercise);
        targetFps = sample.fps;
        targetFrames = sample.frames;
      } finally {
        setExtracting(false);
      }
    } else {
      const sample = getSampleVideoFrames(exercise);
      targetFps = sample.fps;
      targetFrames = sample.frames;
    }

    setAnalysisFps(targetFps);
    setFrames(targetFrames);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      void videoRef.current.play().catch(() => {
        // Autoplay may be deferred; user controls remain available
      });
    }
    await runServerAnalysis(exercise, targetFps, targetFrames);
  };

  const handleOpenHistory = (item: VideoAnalysisResult) => {
    setLegacyExercise(item.exercise);
    setExerciseCode(item.exerciseCode ?? LEGACY_EXERCISE_CODES[item.exercise]);
    setFrames(item.frames && item.frames.length > 0 ? item.frames : getSampleVideoFrames(item.exercise).frames);
    setResult(item);
    setResultTab("OVERVIEW");
    setSelectedRepIndex(item.reps[0]?.repIndex ?? 1);
    setToast(null);
    void getLatestPoseComparison(item.exerciseNameVi ?? item.exercise).then(setCompareState);
  };

  const busy = extracting || analyzing;
  const activeName =
    kbReady && selectedKb
      ? isEn
        ? selectedKb.nameEn || selectedKb.nameVi
        : selectedKb.nameVi
      : LEGACY_LABELS[exercise];

  return (
    <AppShell
      role="MEMBER"
      title={t("Phân tích video kỹ thuật", "Video technique analysis")}
      subtitle={t(
        "AI tự gợi ý nhóm bài từ chuyển động khung xương, xử lý tại trình duyệt và không tải video gốc lên máy chủ.",
        "AI infers exercise pattern from skeleton motion in your browser without uploading raw video."
      )}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/quicktime,video/webm"
        onChange={handleVideoFileChange}
        style={{ display: "none" }}
        aria-label={t("Chọn video tập luyện", "Select workout video")}
      />

      <CaptureGuideBanner
        mode="VIDEO"
        angleHintVi={
          exercise === "SQUAT"
            ? "Đặt máy góc nghiêng 45°–90° thấy toàn thân từ đầu đến mắt cá chân."
            : exercise === "BENCH_PRESS"
              ? "Đặt máy ngang tầm ghế để quan sát rõ cổ tay, khuỷu tay và đường đi thanh đòn."
              : "Đặt máy góc nghiêng 45° thấy rõ lưng dưới, hông và đầu gối."
        }
        angleHintEn={
          exercise === "SQUAT"
            ? "Place camera at a 45°–90° angle capturing full body from head to ankles."
            : exercise === "BENCH_PRESS"
              ? "Place camera at bench height to track wrist, elbow, and bar path clearly."
              : "Place camera at 45° side-front to keep spine, hips, and knees in frame."
        }
      />

      <div
        className="gymai-toolbar-compact"
        role="region"
        aria-label={t("Thanh công cụ chọn bài và nguồn video", "Exercise and video source toolbar")}
      >
        <div className="gymai-toolbar-compact__group">
          <input
            type="search"
            className="gymai-input"
            style={{ width: 180 }}
            placeholder={t("Lọc tên bài / máy...", "Filter exercise / machine...")}
            value={searchTerm}
            disabled={busy}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label={t("Tìm nhanh bài tập hoặc máy tập", "Quick search exercise or machine")}
          />

          {kbReady ? (
            <select
              className="gymai-select"
              style={{ minWidth: 240 }}
              value={exerciseCode}
              disabled={busy}
              aria-label={t("Chọn bài tập hoặc máy tập", "Choose exercise or machine")}
              onChange={(e) => {
                setExerciseCode(e.target.value);
                clearState();
              }}
            >
              {kbGroups.map((g) => (
                <optgroup key={g.patternCode} label={g.patternNameVi}>
                  {g.items.map((it) => (
                    <option key={it.code} value={it.code}>
                      {isEn ? it.nameEn || it.nameVi : it.nameVi}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          ) : (
            <div className="gymai-segmented" role="group">
              {(["SQUAT", "BENCH_PRESS", "DEADLIFT"] as const).map((ex) => (
                <button
                  key={ex}
                  type="button"
                  className={`gymai-segmented__btn ${legacyExercise === ex ? "gymai-segmented__btn--active" : ""}`}
                  disabled={busy}
                  onClick={() => {
                    setLegacyExercise(ex);
                    clearState();
                  }}
                >
                  {LEGACY_LABELS[ex]}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="gymai-toolbar-compact__group">
          <Button variant="primary" onClick={() => fileInputRef.current?.click()} loading={extracting} disabled={analyzing}>
            {extracting
              ? t(`Đang trích xuất (${extractProgress}%)`, `Extracting (${extractProgress}%)`)
              : t("Chọn video", "Choose video")}
          </Button>
          <Button
            variant="secondary"
            onClick={handleUseSample}
            loading={analyzing && !extracting}
            disabled={extracting || !sampleSupported}
          >
            {t("Dùng video mẫu", "Use sample video")}
          </Button>
          {result && (
            <Button variant="ghost" onClick={clearState} disabled={busy}>
              {t("Đặt lại", "Reset")}
            </Button>
          )}
        </div>
      </div>

      {suggestedType && suggestedType !== exercise && (
        <div
          className="gymai-card"
          style={{
            padding: "12px 16px",
            marginBottom: 16,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <span style={{ fontSize: 14 }}>
            {t(
              "AI nhận diện quỹ đạo chuyển động của video giống nhóm",
              "AI detected movement trajectory matching"
            )}{" "}
            <strong>{LEGACY_LABELS[suggestedType]}</strong>.
          </span>
          <Button type="button" variant="secondary" size="sm" onClick={() => void applySuggestedExercise()}>
            {t(`Chuyển sang ${LEGACY_LABELS[suggestedType]}`, `Switch to ${LEGACY_LABELS[suggestedType]}`)}
          </Button>
        </div>
      )}

      {toast && (
        <div style={{ marginBottom: 16 }}>
          <Toast code={toast.code} message={toast.message} variant={toast.variant} onClose={() => setToast(null)} />
        </div>
      )}

      <div className="gymai-posture-grid">
        <section className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>{activeName}</h2>
            {result && <StatusChip status={result.status} />}
          </div>

          <div
            style={{
              height: 280,
              borderRadius: 10,
              border: "1px solid var(--border-subtle)",
              background: "#0A0A0A",
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {!videoLoadError && activeVideoUrl ? (
              <video
                ref={videoRef}
                key={activeVideoUrl}
                src={activeVideoUrl}
                poster={mediaSrc ?? undefined}
                crossOrigin="anonymous"
                muted
                loop
                playsInline
                controls
                onPlay={() => setIsVideoPlaying(true)}
                onPause={() => setIsVideoPlaying(false)}
                onTimeUpdate={() => {
                  const vid = videoRef.current;
                  if (!vid || frames.length <= 1 || !Number.isFinite(vid.duration) || vid.duration <= 0) return;
                  const idx = Math.min(
                    frames.length - 1,
                    Math.max(0, Math.floor((vid.currentTime / vid.duration) * frames.length))
                  );
                  setActiveFrame(idx);
                }}
                onError={() => setVideoLoadError(true)}
                style={{ width: "100%", height: "100%", objectFit: "contain", background: "#0A0A0A" }}
              />
            ) : mediaSrc ? (
              <img
                src={mediaSrc}
                alt={activeName}
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            ) : (
              <span style={{ fontSize: 14, color: "var(--text-secondary)" }}>
                {t("Chưa có video minh họa", "No preview video yet")}
              </span>
            )}
          </div>

          {kbReady && selectedKb && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 14, lineHeight: 1.5, color: "var(--text-secondary)" }}>
              <div><strong style={{ fontWeight: 500, color: "var(--text-primary)" }}>{t("Nhóm cơ:", "Muscles:")}</strong> {selectedKb.primaryMusclesVi}</div>
              <div><strong style={{ fontWeight: 500, color: "var(--text-primary)" }}>{t("Kỹ thuật chuẩn:", "Form cues:")}</strong> {selectedKb.cuesVi}</div>
              {selectedKb.commonMistakesVi && (
                <div><strong style={{ fontWeight: 500, color: "var(--text-primary)" }}>{t("Lỗi thường gặp:", "Common mistakes:")}</strong> {selectedKb.commonMistakesVi}</div>
              )}
              {selectedKb.safetyNotesVi && (
                <div><strong style={{ fontWeight: 500, color: "var(--text-primary)" }}>{t("An toàn thiết bị:", "Equipment safety:")}</strong> {selectedKb.safetyNotesVi}</div>
              )}
            </div>
          )}

          <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
            {t("Số khung mốc trích xuất:", "Extracted pose frames:")}{" "}
            {frames.length > 0 ? t(`${frames.length} khung`, `${frames.length} frames`) : t("0 khung", "0 frames")} ·{" "}
            {t("0 video gửi lên máy chủ.", "0 videos uploaded to server.")}
          </div>
        </section>

        <section className="gymai-posture-results">
          {!result ? (
            <article className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
                {t("Thông số bài tập", "Exercise parameters")}
              </h2>
              <div className="gymai-table-wrap">
                <table className="gymai-table">
                  <thead>
                    <tr>
                      <th>{t("Thuộc tính", "Property")}</th>
                      <th>{t("Giá trị", "Value")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ fontWeight: 500 }}>{t("Bài tập / máy tập", "Exercise / machine")}</td>
                      <td>{activeName}</td>
                    </tr>
                    <tr>
                      <td style={{ fontWeight: 500 }}>{t("Khớp chính & góc chuẩn", "Primary joint & target angle")}</td>
                      <td className="tabular-nums">
                        {kbReady && selectedKb
                          ? `${selectedKb.primaryJointVi} · ${Math.round(selectedKb.targetAngleDeg)}°`
                          : t("Khớp chính · Chuẩn kỹ thuật", "Primary joint · Standard form")}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ fontWeight: 500 }}>{t("Góc đặt máy", "Camera angle")}</td>
                      <td>{kbReady && selectedKb ? selectedKb.cameraView : t("Chính diện / Nghiêng", "Front / Side")}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </article>
          ) : (
            <BorderBeam radius={14}>
            <article className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
                  {t(`Kết quả phân tích (${result.repCount} lần lặp)`, `Analysis result (${result.repCount} reps)`)}
                </h2>
                <StatusChip status={result.status} />
              </div>

              {result.repCount === 0 && (
                <div
                  style={{
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: "1px solid var(--status-warn, #b45309)",
                    background: "var(--bg-surface)",
                    fontSize: 13,
                    color: "var(--text-primary)",
                  }}
                >
                  {t(
                    "AI chưa đếm được rep nào (0 rep). Hãy quay đủ toàn thân, đủ ánh sáng và đặt góc máy ngang/chéo 45° rồi thử lại.",
                    "No reps were detected (0 reps). Ensure full-body framing, good lighting, and a side or 45° camera angle, then retry."
                  )}
                </div>
              )}

              {result.status === "PENDING_REVIEW" && (
                <div
                  style={{
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: "1px solid var(--border-subtle)",
                    background: "var(--bg-surface)",
                    fontSize: 13,
                    color: "var(--text-secondary)",
                  }}
                >
                  {t(
                    "Đang chờ PT xác nhận — bên dưới là kết quả nháp do AI & Rule Engine tính toán.",
                    "Pending PT confirmation — below is the draft analysis from AI & Rule Engine."
                  )}
                </div>
              )}

              <SegmentedTabs
                active={resultTab}
                onChange={setResultTab}
                tabs={[
                  { key: "OVERVIEW", label: t("Tổng quan & Điểm rep", "Overview & Reps") },
                  {
                    key: "REPLAY",
                    label: t("Replay rep lỗi", "Faulty Rep Replay"),
                    badge: result.reps.filter((r) => r.aiFlagged).length || undefined,
                  },
                  { key: "COMPARE", label: t("So sánh lần trước", "Compare Previous") },
                ]}
              />

              {resultTab === "OVERVIEW" && (
                <>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {result.reps.map((rep) => (
                      <button
                        key={rep.repIndex}
                        type="button"
                        className={`gymai-voice-box__pill ${rep.repIndex === selectedRep?.repIndex ? "gymai-voice-box__pill--active" : ""}`}
                        onClick={() => setSelectedRepIndex(rep.repIndex)}
                      >
                        {t(`Lần ${rep.repIndex}`, `Rep ${rep.repIndex}`)}
                      </button>
                    ))}
                  </div>

                  {selectedRep && (
                    <div className="gymai-table-wrap">
                      <table className="gymai-table">
                        <thead>
                          <tr>
                            <th>{t("Lỗi / Tiêu chí", "Fault / Criterion")}</th>
                            <th>{t("Đo được", "Measured")}</th>
                            <th>{t("Ngưỡng", "Threshold")}</th>
                            <th>{t("Cách sửa", "Correction")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(selectedRep.faults ?? []).length === 0 ? (
                            <tr>
                              <td colSpan={4} style={{ color: "var(--status-success)" }}>
                                {selectedRep.summaryVi}
                              </td>
                            </tr>
                          ) : (
                            (selectedRep.faults ?? []).map((fault) => (
                              <tr key={fault.errorType}>
                                <td style={{ fontWeight: 500 }}>{fault.nameVi}</td>
                                <td className="tabular-nums">{formatMeasure(fault.measuredValue, fault.unit, isEn)}</td>
                                <td className="tabular-nums">{formatMeasure(fault.thresholdValue, fault.unit, isEn)}</td>
                                <td>{fault.fixVi ?? "—"}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {(result.finalFeedback || result.aiFeedback) && (
                    <div
                      style={{
                        padding: 16,
                        borderRadius: 8,
                        background: "var(--bg-surface)",
                        border: "1px solid var(--border-subtle)",
                        fontSize: 14,
                        lineHeight: 1.55,
                        color: "var(--text-secondary)",
                      }}
                    >
                      {result.finalFeedback || result.aiFeedback}
                    </div>
                  )}
                </>
              )}

              {resultTab === "REPLAY" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <SkeletonReplay
                    frames={frames}
                    fps={analysisFps}
                    exercise={result.exercise}
                    activeFrame={activeFrame}
                    selectedRep={selectedRep}
                    externalPlaying={isVideoPlaying}
                    defaultViewMode="3d"
                    onFrameChange={(idx) => {
                      setActiveFrame(idx);
                      const vid = videoRef.current;
                      if (vid && frames.length > 1 && Number.isFinite(vid.duration) && vid.duration > 0) {
                        vid.currentTime = (idx / frames.length) * vid.duration;
                      }
                    }}
                    onTogglePlay={() => {
                      const vid = videoRef.current;
                      if (!vid) return;
                      if (vid.paused) {
                        void vid.play().catch(() => {});
                      } else {
                        vid.pause();
                      }
                    }}
                  />
                  <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
                    {t(
                      "Chọn nhanh rep có lỗi để kiểm tra khung hình đáy rep (trough) và chỉ số lệch.",
                      "Jump directly to a flagged rep to inspect its bottom-position frame and fault metrics."
                    )}
                  </p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {result.reps.filter((r) => r.aiFlagged).length === 0 ? (
                      <div style={{ fontSize: 13, color: "var(--status-success)" }}>
                        {t("Tất cả các rep đều đạt chuẩn kỹ thuật.", "All reps passed form criteria.")}
                      </div>
                    ) : (
                      result.reps
                        .filter((r) => r.aiFlagged)
                        .map((rep) => (
                          <button
                            key={rep.repIndex}
                            type="button"
                            onClick={() => setSelectedRepIndex(rep.repIndex)}
                            style={{
                              textAlign: "left",
                              padding: "10px 12px",
                              borderRadius: 8,
                              border: `1px solid ${rep.repIndex === selectedRep?.repIndex ? "var(--accent-primary)" : "var(--border-subtle)"}`,
                              background: "var(--bg-surface)",
                              color: "var(--text-primary)",
                              cursor: "pointer",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 600 }}>
                              <span>{t(`Rep ${rep.repIndex} cần sửa`, `Rep ${rep.repIndex} flagged`)}</span>
                              <span className="tabular-nums" style={{ color: "var(--text-muted)" }}>
                                {t(`Frame #${rep.peakFrameIndex}`, `Frame #${rep.peakFrameIndex}`)}
                              </span>
                            </div>
                            <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4 }}>
                              {rep.summaryVi}
                            </div>
                          </button>
                        ))
                    )}
                  </div>
                </div>
              )}

              {resultTab === "COMPARE" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {!compareState?.available || !compareState.data ? (
                    <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                      {t(
                        "Chưa đủ 2 buổi phân tích cho bài tập này để so sánh tiến bộ. Hãy phân tích thêm 1 buổi nữa.",
                        "At least 2 analyzed sessions for this exercise are needed to compare progress."
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="gymai-table-wrap">
                        <table className="gymai-table">
                          <thead>
                            <tr>
                              <th>{t("Chỉ số", "Metric")}</th>
                              <th>{t("Lần trước", "Previous")}</th>
                              <th>{t("Mới nhất", "Latest")}</th>
                              <th>{t("Thay đổi", "Delta")}</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td style={{ fontWeight: 500 }}>{t("Điểm kỹ thuật", "Form score")}</td>
                              <td className="tabular-nums">{compareState.data.first.overallScore}/100</td>
                              <td className="tabular-nums">{compareState.data.second.overallScore}/100</td>
                              <td className="tabular-nums">
                                {compareState.data.scoreDelta > 0 ? `+${compareState.data.scoreDelta}` : compareState.data.scoreDelta}
                              </td>
                            </tr>
                            <tr>
                              <td style={{ fontWeight: 500 }}>{t("Tỷ lệ rep lỗi", "Fault rate")}</td>
                              <td className="tabular-nums">{compareState.data.first.faultRatePct}%</td>
                              <td className="tabular-nums">{compareState.data.second.faultRatePct}%</td>
                              <td className="tabular-nums">
                                {compareState.data.faultRateDelta > 0 ? `+${compareState.data.faultRateDelta}%` : `${compareState.data.faultRateDelta}%`}
                              </td>
                            </tr>
                            <tr>
                              <td style={{ fontWeight: 500 }}>{t("Biên độ góc khớp", "Joint angle range")}</td>
                              <td className="tabular-nums">
                                {compareState.data.first.minAngleDeg}°–{compareState.data.first.maxAngleDeg}°
                              </td>
                              <td className="tabular-nums">
                                {compareState.data.second.minAngleDeg}°–{compareState.data.second.maxAngleDeg}°
                              </td>
                              <td className="tabular-nums">
                                {compareState.data.minAngleDelta > 0 ? `+${compareState.data.minAngleDelta}°` : `${compareState.data.minAngleDelta}°`}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                      <div
                        style={{
                          padding: 12,
                          borderRadius: 8,
                          background: "var(--bg-surface)",
                          border: "1px solid var(--border-subtle)",
                          fontSize: 13,
                          color: "var(--text-secondary)",
                        }}
                      >
                        {isEn ? compareState.data.summaryEn : compareState.data.summaryVi}
                      </div>
                    </>
                  )}
                </div>
              )}
            </article>
            </BorderBeam>
          )}
        </section>
      </div>

      <section className="gymai-card gymai-video-history" aria-label={t("Lịch sử phân tích video", "Video analysis history")}>
        <div className="gymai-video-history__head">
          <h2 className="gymai-video-history__title">{t("Lịch sử phân tích", "Analysis history")}</h2>
          <Button variant="ghost" size="sm" onClick={() => void loadHistory()} disabled={loadingHistory}>
            {t("Làm mới", "Refresh")}
          </Button>
        </div>

        {loadingHistory ? (
          <p className="gymai-explainable-empty">{t("Đang tải lịch sử...", "Loading history...")}</p>
        ) : history.length === 0 ? (
          <p className="gymai-explainable-empty">{t("Chưa có bản ghi phân tích video nào.", "No video analysis records yet.")}</p>
        ) : (
          <div className="gymai-table-wrap">
            <table className="gymai-table">
              <thead>
                <tr>
                  <th>{t("Bài tập", "Exercise")}</th>
                  <th>{t("Số lần", "Reps")}</th>
                  <th>{t("Trạng thái", "Status")}</th>
                  <th>{t("Thời gian", "Timestamp")}</th>
                  <th style={{ textAlign: "right" }}>{t("Thao tác", "Actions")}</th>
                </tr>
              </thead>
              <tbody>
                {history
                  .slice(historyPage * 5, historyPage * 5 + 5)
                  .map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 500 }}>{item.exerciseNameVi ?? LEGACY_LABELS[item.exercise]}</td>
                    <td className="tabular-nums">{item.repCount}</td>
                    <td><StatusChip status={item.status} /></td>
                    <td className="tabular-nums">{formatDateTimeLocale(item.createdAt, isEn)}</td>
                    <td style={{ textAlign: "right" }}>
                      <Button variant="secondary" size="sm" onClick={() => handleOpenHistory(item)}>
                        {t("Xem lại", "Review")}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: "flex", justifyContent: "center" }}>
              <MorphingPageDots
                total={Math.max(1, Math.ceil(history.length / 5))}
                activeIndex={Math.min(historyPage, Math.max(0, Math.ceil(history.length / 5) - 1))}
                onChange={setHistoryPage}
                ariaLabel={t("Phân trang lịch sử video", "Video history pagination")}
              />
            </div>
          </div>
        )}
      </section>
    </AppShell>
  );
}
