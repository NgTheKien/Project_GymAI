import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { CaptureGuideBanner } from "../../shared/components/CaptureGuideBanner";
import { Toast, type ToastVariant } from "../../shared/components/Toast";
import { MESSAGES, type MessageCode } from "../../shared/constants/messages";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { MorphingPageDots } from "../../shared/ui/MorphingPageDots";
import {
  extractPoseKeypointsFromFile,
  getSamplePostureData,
  PoseExtractionError,
} from "./poseExtractor";
import {
  analyzePosture,
  listPostureAnalyses,
  type PostureAnalyzeResponse,
  type PostureFinding,
  type PostureKeypoint,
  type PostureViewType,
} from "./postureApi";

const HISTORY_PAGE_SIZE = 5;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

interface ToastState {
  code?: MessageCode;
  message?: string;
  variant?: ToastVariant;
}

function fmtNum(val: number, digits = 2, en = false): string {
  const formatted = val.toFixed(digits);
  return en ? formatted : formatted.replace(".", ",");
}

function fmtMetric(f: PostureFinding, en = false): string {
  const unit = f.code === "UNEVEN_SHOULDER" ? "°" : "";
  return `${fmtNum(f.measuredValue, 2, en)}${unit}`;
}

function fmtThreshold(f: PostureFinding, en = false): string {
  const unit = f.code === "UNEVEN_SHOULDER" ? "°" : "";
  return `${fmtNum(f.threshold, 2, en)}${unit}`;
}

export function PosturePage() {
  const { locale, t } = useLocale();
  const isEn = locale === "en";
  const [viewType, setViewType] = useState<PostureViewType>("FRONT");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isObjectUrl, setIsObjectUrl] = useState(false);
  const [keypoints, setKeypoints] = useState<PostureKeypoint[]>([]);
  const [result, setResult] = useState<PostureAnalyzeResponse | null>(null);
  const [history, setHistory] = useState<PostureAnalyzeResponse[]>([]);
  const [historyPage, setHistoryPage] = useState(0);
  const [extracting, setExtracting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    listPostureAnalyses()
      .then((res) => {
        if (res.data && res.data.length > 0) {
          setHistory(res.data);
          setResult((prev) => prev ?? res.data![0]);
        }
      })
      .catch(() => {
        // Non-blocking history fetch
      });
  }, []);

  useEffect(() => {
    return () => {
      if (imageUrl && isObjectUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [imageUrl, isObjectUrl]);

  const replaceImage = (nextUrl: string | null, nextIsObject: boolean) => {
    if (imageUrl && isObjectUrl && imageUrl !== nextUrl) {
      URL.revokeObjectURL(imageUrl);
    }
    setImageUrl(nextUrl);
    setIsObjectUrl(nextIsObject);
  };

  const runAnalysis = async (targetView: PostureViewType, pts: PostureKeypoint[]) => {
    setAnalyzing(true);
    try {
      const res = await analyzePosture({ viewType: targetView, keypoints: pts });
      if (res.data) {
        setResult(res.data);
        setHistory((prev) => [res.data!, ...prev.filter((item) => item.id !== res.data!.id)]);
        setHistoryPage(0);
        setToast({
          message: t(MESSAGES["MSG-10"], "Posture analysis completed."),
          variant: "success",
        });
      }
    } catch (err) {
      setToast({
        message:
          err instanceof ApiError
            ? err.message
            : t("Không thể kết nối máy chủ phân tích tư thế.", "Cannot connect to posture analysis server."),
        variant: "error",
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleViewChange = (next: PostureViewType) => {
    if (next === viewType) return;
    setViewType(next);
    setResult(null);
    setToast(null);
    if (!isObjectUrl && imageUrl) {
      replaceImage(null, false);
      setKeypoints([]);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setToast({
        message: t("Vui lòng chọn tệp ảnh hợp lệ (JPG, PNG, WEBP).", "Please select a valid image file (JPG, PNG, WEBP)."),
        variant: "error",
      });
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setToast({
        message: t("Ảnh vượt quá giới hạn 15MB.", "Image exceeds the 15MB size limit."),
        variant: "error",
      });
      return;
    }
    setToast(null);
    setResult(null);
    setExtracting(true);
    try {
      const extracted = await extractPoseKeypointsFromFile(file);
      replaceImage(extracted.previewUrl, true);
      setKeypoints(extracted.keypoints);
      setExtracting(false);
      await runAnalysis(viewType, extracted.keypoints);
    } catch (err) {
      setExtracting(false);
      replaceImage(null, false);
      setKeypoints([]);
      setToast({
        message:
          err instanceof PoseExtractionError
            ? t(MESSAGES["MSG-02"], "Could not extract valid pose keypoints from image.")
            : t(MESSAGES["MSG-02"], "Could not extract valid pose keypoints from image."),
        variant: "error",
      });
    }
  };

  const handleUseSample = async () => {
    setToast(null);
    setResult(null);
    const sample = getSamplePostureData(viewType);
    replaceImage(sample.imageUrl, false);
    setKeypoints(sample.keypoints);
    await runAnalysis(sample.viewType, sample.keypoints);
  };

  const handleReset = () => {
    replaceImage(null, false);
    setKeypoints([]);
    setResult(null);
    setToast(null);
  };

  const busy = extracting || analyzing;
  const activeStep = result ? 3 : analyzing ? 2 : extracting ? 1 : imageUrl ? 1 : 0;

  return (
    <AppShell
      role="MEMBER"
      title={t("Đánh giá tư thế", "Posture assessment")}
      subtitle={t(
        "Xử lý điểm mốc trên trình duyệt, không tải ảnh gốc lên máy chủ.",
        "Landmarks are extracted locally in your browser; raw photos are never uploaded."
      )}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileChange}
        style={{ display: "none" }}
        aria-label={t("Chọn ảnh tư thế", "Select posture photo")}
      />

      <CaptureGuideBanner
        mode="POSTURE"
        angleHintVi={
          viewType === "FRONT"
            ? "Đứng thẳng toàn thân cách máy 2–2,5m, tay thả lỏng tự nhiên, đủ ánh sáng."
            : "Đứng nghiêng 90° so với ống kính để thấy rõ tai, vai, hông và mắt cá chân."
        }
        angleHintEn={
          viewType === "FRONT"
            ? "Stand full-body 2–2.5m from the camera with arms relaxed in even lighting."
            : "Stand 90° sideways to keep ear, shoulder, hip, and ankle clearly aligned."
        }
      />

      <div
        className="gymai-toolbar-compact"
        role="region"
        aria-label={t("Thanh công cụ đánh giá tư thế", "Posture assessment toolbar")}
      >
        <div className="gymai-toolbar-compact__group">
          <div className="gymai-segmented" role="group" aria-label={t("Góc chụp", "Camera angle")}>
            <button
              type="button"
              className={`gymai-segmented__btn ${viewType === "FRONT" ? "gymai-segmented__btn--active" : ""}`}
              onClick={() => handleViewChange("FRONT")}
              disabled={busy}
            >
              {t("Chính diện", "Front view")}
            </button>
            <button
              type="button"
              className={`gymai-segmented__btn ${viewType === "SIDE" ? "gymai-segmented__btn--active" : ""}`}
              onClick={() => handleViewChange("SIDE")}
              disabled={busy}
            >
              {t("Nghiêng", "Side view")}
            </button>
          </div>
        </div>

        <div className="gymai-toolbar-compact__group">
          <Button variant="primary" onClick={() => fileInputRef.current?.click()} loading={extracting} disabled={analyzing}>
            {extracting ? t("Đang trích xuất...", "Extracting...") : t("Tải ảnh lên", "Upload photo")}
          </Button>
          <Button variant="secondary" onClick={handleUseSample} loading={analyzing && !extracting} disabled={extracting}>
            {t("Dùng ảnh mẫu", "Use sample photo")}
          </Button>
          {imageUrl && (
            <Button variant="ghost" onClick={handleReset} disabled={busy}>
              {t("Đặt lại", "Reset")}
            </Button>
          )}
        </div>
      </div>

      <div className="gymai-step-bar" aria-label={t("Tiến trình phân tích", "Analysis steps")}>
        <span className={`gymai-step-bar__item ${activeStep >= 1 ? "gymai-step-bar__item--done" : "gymai-step-bar__item--active"}`}>
          {t("1. Chọn ảnh", "1. Choose photo")}
        </span>
        <span>→</span>
        <span className={`gymai-step-bar__item ${analyzing ? "gymai-step-bar__item--active" : result ? "gymai-step-bar__item--done" : ""}`}>
          {t("2. Trích xuất & đo tỉ lệ", "2. Extract & measure ratios")}
        </span>
        <span>→</span>
        <span className={`gymai-step-bar__item ${result ? "gymai-step-bar__item--active" : ""}`}>
          {t("3. Kết quả & hướng dẫn", "3. Results & guidance")}
        </span>
      </div>

      {toast && (
        <div style={{ marginBottom: 16 }}>
          <Toast code={toast.code} message={toast.message} variant={toast.variant} onClose={() => setToast(null)} />
        </div>
      )}

      <div className="gymai-posture-grid">
        <section className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
              {viewType === "FRONT"
                ? t("Ảnh góc chính diện", "Front view photo")
                : t("Ảnh góc nghiêng", "Side view photo")}
            </h2>
            <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
              {keypoints.length > 0
                ? t(`${keypoints.length} điểm mốc`, `${keypoints.length} landmarks`)
                : t("Chưa có ảnh", "No photo yet")}
            </span>
          </div>

          <div
            style={{
              minHeight: 280,
              borderRadius: 8,
              border: "1px solid var(--border-subtle)",
              background: "var(--bg-surface)",
              overflow: "hidden",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={
                  viewType === "FRONT"
                    ? t("Tư thế chính diện", "Front posture")
                    : t("Tư thế nghiêng", "Side posture")
                }
                style={{ width: "100%", maxHeight: 380, objectFit: "contain", display: "block" }}
              />
            ) : (
              <p style={{ margin: 0, padding: 24, fontSize: 14, color: "var(--text-secondary)", textAlign: "center" }}>
                {viewType === "FRONT"
                  ? t(
                      "Đặt máy ngang tầm ngực, đứng thẳng toàn thân để kiểm tra độ cân bằng hai vai.",
                      "Place the camera at chest height showing your full body to check shoulder symmetry."
                    )
                  : t(
                      "Đặt máy ngang hông bên cạnh để kiểm tra độ nhô đầu và độ cuộn vai.",
                      "Place the camera at hip height from the side to check forward head posture and shoulder rounding."
                    )}
              </p>
            )}
          </div>
        </section>

        <section className="gymai-posture-results">
          <article className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
              {t("Bảng tỉ lệ hình học", "Geometric proportion table")}
            </h2>
            <div className="gymai-table-wrap">
              <table className="gymai-table">
                <thead>
                  <tr>
                    <th>{t("Chỉ số", "Metric")}</th>
                    <th>{t("Giá trị đo", "Measured")}</th>
                    <th>{t("Nhóm tham chiếu", "Reference group")}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ fontWeight: 500 }}>{t("Vai / Hông", "Shoulder / Hip")}</td>
                    <td className="tabular-nums">{result ? fmtNum(result.ratios.shoulderToHipRatio, 2, isEn) : "—"}</td>
                    <td>{t("Khung thân trên", "Upper frame")}</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 500 }}>{t("Tay / Thân", "Arm / Torso")}</td>
                    <td className="tabular-nums">{result ? fmtNum(result.ratios.armToTorsoRatio, 2, isEn) : "—"}</td>
                    <td>{t("Đòn bẩy tay và thân", "Arm & torso leverage")}</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 500 }}>{t("Đùi / Ống chân", "Thigh / Shin")}</td>
                    <td className="tabular-nums">{result ? fmtNum(result.ratios.thighToShinRatio, 2, isEn) : "—"}</td>
                    <td>{t("Phân đoạn thân dưới", "Lower-body segments")}</td>
                  </tr>
                  {result && (
                    <>
                      <tr>
                        <td style={{ fontWeight: 500 }}>{t("Nghiêng vai", "Shoulder tilt")}</td>
                        <td className="tabular-nums">{fmtNum(result.ratios.shoulderTiltDeg, 1, isEn)}°</td>
                        <td>{t("Cân bằng vai", "Shoulder alignment")}</td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 500 }}>{t("Lệch đầu trước", "Forward head offset")}</td>
                        <td className="tabular-nums">{fmtNum(result.ratios.headForwardOffset, 2, isEn)}</td>
                        <td>{t("Trục cổ và đầu", "Neck & head axis")}</td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 500 }}>{t("Độ cuộn vai", "Shoulder protraction")}</td>
                        <td className="tabular-nums">{fmtNum(result.ratios.shoulderProtraction, 2, isEn)}</td>
                        <td>{t("Vị trí vai so với hông", "Shoulder vs hip line")}</td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </article>

          <article className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
              {t("Kết quả đối chiếu ngưỡng", "Threshold check results")}
            </h2>

            {!result ? (
              <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>
                {t(
                  "Chưa có kết quả phân tích. Hãy tải ảnh lên hoặc chọn ảnh mẫu.",
                  "No analysis result yet. Upload a photo or choose a sample image."
                )}
              </p>
            ) : result.findings.length === 0 ? (
              <p style={{ margin: 0, fontSize: 14, color: "var(--status-success)" }}>
                {t("Tất cả chỉ số nằm trong ngưỡng tham chiếu.", "All metrics are within reference thresholds.")}
              </p>
            ) : (
              <div className="gymai-table-wrap">
                <table className="gymai-table">
                  <thead>
                    <tr>
                      <th>{t("Tiêu chí / Lỗi", "Criterion / Issue")}</th>
                      <th>{t("Giá trị đo", "Measured")}</th>
                      <th>{t("Ngưỡng chuẩn", "Target threshold")}</th>
                      <th>{t("Hướng dẫn chỉnh", "Correction guidance")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.findings.map((f) => (
                      <tr key={f.code}>
                        <td style={{ fontWeight: 500 }}>{f.labelVi}</td>
                        <td className="tabular-nums">{fmtMetric(f, isEn)}</td>
                        <td className="tabular-nums">{fmtThreshold(f, isEn)}</td>
                        <td>{f.ruleExplanation}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {result?.aiFeedback && (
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
                {result.aiFeedback}
              </div>
            )}
          </article>
        </section>

        {history.length > 0 && (
          <section className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
                {t("Lịch sử đánh giá tư thế", "Posture assessment history")}
              </h2>
              <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                {history.length} {t("bản ghi", "records")}
              </span>
            </div>

            <div className="gymai-table-wrap">
              <table className="gymai-table">
                <thead>
                  <tr>
                    <th>{t("Thời gian", "Date")}</th>
                    <th>{t("Góc chụp", "View")}</th>
                    <th>{t("Phát hiện", "Findings")}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {history
                    .slice(historyPage * HISTORY_PAGE_SIZE, (historyPage + 1) * HISTORY_PAGE_SIZE)
                    .map((item) => {
                      const active = result?.id === item.id;
                      return (
                        <tr key={item.id}>
                          <td className="tabular-nums">
                            {new Date(item.createdAt).toLocaleString(isEn ? "en-US" : "vi-VN")}
                          </td>
                          <td>{item.viewType}</td>
                          <td>
                            {item.findings.length === 0
                              ? t("Đạt chuẩn", "Within threshold")
                              : item.findings.map((f) => f.labelVi).join(", ")}
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <Button
                              type="button"
                              variant={active ? "primary" : "secondary"}
                              onClick={() => {
                                setResult(item);
                                setViewType(item.viewType);
                              }}
                            >
                              {active ? t("Đang xem", "Viewing") : t("Xem lại", "View")}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            <div style={{ display: "flex", justifyContent: "center" }}>
              <MorphingPageDots
                total={Math.ceil(history.length / HISTORY_PAGE_SIZE)}
                activeIndex={historyPage}
                onChange={setHistoryPage}
              />
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
