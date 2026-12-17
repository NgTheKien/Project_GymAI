import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { StatusChip } from "../../shared/components/StatusChip";
import { Toast, type ToastVariant } from "../../shared/components/Toast";
import { MESSAGES, type MessageCode } from "../../shared/constants/messages";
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
  listVideoAnalyses,
  type ExerciseType,
  type FrameKeypoints,
  type RepResultItem,
  type VideoAnalysisResult,
} from "./videoApi";
import {
  extractVideoPoseFrames,
  getSampleVideoFrames,
  VideoPoseExtractionError,
} from "./videoPoseExtractor";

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

function formatDateTimeVi(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function formatMeasure(val: number | null, unit: string | null): string {
  if (val == null) return "—";
  if (unit === "°") return `${Math.round(val)}°`;
  if (unit === "ms") return `${(val / 1000).toFixed(1).replace(".", ",")}s`;
  return val.toFixed(2).replace(".", ",");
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
  const [searchParams] = useSearchParams();
  const [legacyExercise, setLegacyExercise] = useState<ExerciseType>("SQUAT");
  const [kbExercises, setKbExercises] = useState<KbExercise[]>([]);
  const [exerciseCode, setExerciseCode] = useState<string>(DEFAULT_KB_EXERCISE_CODE);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [suggestedType, setSuggestedType] = useState<ExerciseType | null>(null);

  const [frames, setFrames] = useState<FrameKeypoints[]>([]);
  const [result, setResult] = useState<VideoAnalysisResult | null>(null);
  const [selectedRepIndex, setSelectedRepIndex] = useState<number>(1);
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

  const selectedRep: RepResultItem | null = useMemo(() => {
    if (!result || result.reps.length === 0) return null;
    return result.reps.find((r) => r.repIndex === selectedRepIndex) ?? result.reps[0];
  }, [result, selectedRepIndex]);

  const clearState = () => {
    setResult(null);
    setFrames([]);
    setSuggestedType(null);
    setSelectedRepIndex(1);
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
        const flagged = res.data.reps.find((r) => r.aiFlagged) ?? res.data.reps[0];
        setSelectedRepIndex(flagged ? flagged.repIndex : 1);
        setToast({
          code: res.data.status === "PENDING_REVIEW" ? "MSG-06" : "MSG-10",
          variant: "success",
        });
        void loadHistory();
      }
    } catch (err) {
      setToast({
        message: err instanceof ApiError ? err.message : "Không thể kết nối máy chủ phân tích video.",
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
    setToast(null);
    setResult(null);
    setSuggestedType(null);
    setExtracting(true);
    setExtractProgress(0);
    try {
      const extracted = await extractVideoPoseFrames(file, setExtractProgress);
      const inferred = inferSuggestedExerciseType(extracted.frames);
      setSuggestedType(inferred);
      setFrames(extracted.frames);
      setExtracting(false);
      await runServerAnalysis(exercise, extracted.fps, extracted.frames);
    } catch (err) {
      setExtracting(false);
      setFrames([]);
      setToast({
        code: err instanceof VideoPoseExtractionError ? "MSG-02" : undefined,
        message: err instanceof VideoPoseExtractionError ? undefined : MESSAGES["MSG-02"],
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
    const sample = getSampleVideoFrames(exercise);
    setFrames(sample.frames);
    await runServerAnalysis(exercise, sample.fps, sample.frames);
  };

  const handleOpenHistory = (item: VideoAnalysisResult) => {
    setLegacyExercise(item.exercise);
    setExerciseCode(item.exerciseCode ?? LEGACY_EXERCISE_CODES[item.exercise]);
    setFrames(item.frames && item.frames.length > 0 ? item.frames : getSampleVideoFrames(item.exercise).frames);
    setResult(item);
    setSelectedRepIndex(item.reps[0]?.repIndex ?? 1);
    setToast(null);
  };

  const busy = extracting || analyzing;
  const activeName = kbReady && selectedKb ? selectedKb.nameVi : LEGACY_LABELS[exercise];

  return (
    <AppShell
      role="MEMBER"
      title="Phân tích video kỹ thuật"
      subtitle="AI tự gợi ý nhóm bài từ chuyển động khung xương, xử lý tại trình duyệt và không tải video gốc lên máy chủ."
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="video/mp4,video/quicktime,video/webm"
        onChange={handleVideoFileChange}
        style={{ display: "none" }}
        aria-label="Chọn video tập luyện"
      />

      <div className="gymai-toolbar-compact" role="region" aria-label="Thanh công cụ chọn bài và nguồn video">
        <div className="gymai-toolbar-compact__group">
          <input
            type="search"
            className="gymai-input"
            style={{ width: 180 }}
            placeholder="Lọc tên bài / máy..."
            value={searchTerm}
            disabled={busy}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Tìm nhanh bài tập hoặc máy tập"
          />

          {kbReady ? (
            <select
              className="gymai-select"
              style={{ minWidth: 240 }}
              value={exerciseCode}
              disabled={busy}
              aria-label="Chọn bài tập hoặc máy tập"
              onChange={(e) => {
                setExerciseCode(e.target.value);
                clearState();
              }}
            >
              {kbGroups.map((g) => (
                <optgroup key={g.patternCode} label={g.patternNameVi}>
                  {g.items.map((it) => (
                    <option key={it.code} value={it.code}>
                      {it.nameVi}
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
            {extracting ? `Đang trích xuất (${extractProgress}%)` : "Chọn video"}
          </Button>
          <Button
            variant="secondary"
            onClick={handleUseSample}
            loading={analyzing && !extracting}
            disabled={extracting || !sampleSupported}
          >
            Dùng video mẫu
          </Button>
          {result && (
            <Button variant="ghost" onClick={clearState} disabled={busy}>
              Đặt lại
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
            AI nhận diện quỹ đạo chuyển động của video giống nhóm{" "}
            <strong>{LEGACY_LABELS[suggestedType]}</strong>.
          </span>
          <Button type="button" variant="secondary" size="sm" onClick={() => void applySuggestedExercise()}>
            Chuyển sang {LEGACY_LABELS[suggestedType]}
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
              height: 240,
              borderRadius: 8,
              border: "1px solid var(--border-subtle)",
              background: "var(--bg-surface)",
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {mediaSrc ? (
              <img
                src={mediaSrc}
                alt={activeName}
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            ) : (
              <span style={{ fontSize: 14, color: "var(--text-secondary)" }}>Chưa có ảnh minh họa</span>
            )}
          </div>

          {kbReady && selectedKb && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 14, lineHeight: 1.5, color: "var(--text-secondary)" }}>
              <div><strong style={{ fontWeight: 500, color: "var(--text-primary)" }}>Nhóm cơ:</strong> {selectedKb.primaryMusclesVi}</div>
              <div><strong style={{ fontWeight: 500, color: "var(--text-primary)" }}>Kỹ thuật chuẩn:</strong> {selectedKb.cuesVi}</div>
              {selectedKb.commonMistakesVi && (
                <div><strong style={{ fontWeight: 500, color: "var(--text-primary)" }}>Lỗi thường gặp:</strong> {selectedKb.commonMistakesVi}</div>
              )}
              {selectedKb.safetyNotesVi && (
                <div><strong style={{ fontWeight: 500, color: "var(--text-primary)" }}>An toàn thiết bị:</strong> {selectedKb.safetyNotesVi}</div>
              )}
            </div>
          )}

          <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
            Số khung mốc trích xuất: {frames.length > 0 ? `${frames.length} khung` : "0 khung"} · 0 video gửi lên máy chủ.
          </div>
        </section>

        <section className="gymai-posture-results">
          {!result ? (
            <article className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Thông số bài tập</h2>
              <div className="gymai-table-wrap">
                <table className="gymai-table">
                  <thead>
                    <tr>
                      <th>Thuộc tính</th>
                      <th>Giá trị</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ fontWeight: 500 }}>Bài tập / máy tập</td>
                      <td>{activeName}</td>
                    </tr>
                    <tr>
                      <td style={{ fontWeight: 500 }}>Khớp chính &amp; góc chuẩn</td>
                      <td className="tabular-nums">
                        {kbReady && selectedKb
                          ? `${selectedKb.primaryJointVi} · ${Math.round(selectedKb.targetAngleDeg)}°`
                          : "Khớp chính · Chuẩn kỹ thuật"}
                      </td>
                    </tr>
                    <tr>
                      <td style={{ fontWeight: 500 }}>Góc đặt máy</td>
                      <td>{kbReady && selectedKb ? selectedKb.cameraView : "Chính diện / Nghiêng"}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </article>
          ) : (
            <article className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
                  Chi tiết từng lần lặp ({result.repCount} lần)
                </h2>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {result.reps.map((rep) => (
                    <button
                      key={rep.repIndex}
                      type="button"
                      className={`gymai-voice-box__pill ${rep.repIndex === selectedRep?.repIndex ? "gymai-voice-box__pill--active" : ""}`}
                      onClick={() => setSelectedRepIndex(rep.repIndex)}
                    >
                      Lần {rep.repIndex}
                    </button>
                  ))}
                </div>
              </div>

              {selectedRep && (
                <div className="gymai-table-wrap">
                  <table className="gymai-table">
                    <thead>
                      <tr>
                        <th>Lỗi / Tiêu chí</th>
                        <th>Đo được</th>
                        <th>Ngưỡng</th>
                        <th>Cách sửa</th>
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
                            <td className="tabular-nums">{formatMeasure(fault.measuredValue, fault.unit)}</td>
                            <td className="tabular-nums">{formatMeasure(fault.thresholdValue, fault.unit)}</td>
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
            </article>
          )}
        </section>
      </div>

      <section className="gymai-card gymai-video-history" aria-label="Lịch sử phân tích video">
        <div className="gymai-video-history__head">
          <h2 className="gymai-video-history__title">Lịch sử phân tích</h2>
          <Button variant="ghost" size="sm" onClick={() => void loadHistory()} disabled={loadingHistory}>
            Làm mới
          </Button>
        </div>

        {loadingHistory ? (
          <p className="gymai-explainable-empty">Đang tải lịch sử...</p>
        ) : history.length === 0 ? (
          <p className="gymai-explainable-empty">Chưa có bản ghi phân tích video nào.</p>
        ) : (
          <div className="gymai-table-wrap">
            <table className="gymai-table">
              <thead>
                <tr>
                  <th>Bài tập</th>
                  <th>Số lần</th>
                  <th>Trạng thái</th>
                  <th>Thời gian</th>
                  <th style={{ textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item.id}>
                    <td style={{ fontWeight: 500 }}>{item.exerciseNameVi ?? LEGACY_LABELS[item.exercise]}</td>
                    <td className="tabular-nums">{item.repCount}</td>
                    <td><StatusChip status={item.status} /></td>
                    <td className="tabular-nums">{formatDateTimeVi(item.createdAt)}</td>
                    <td style={{ textAlign: "right" }}>
                      <Button variant="secondary" size="sm" onClick={() => handleOpenHistory(item)}>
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
