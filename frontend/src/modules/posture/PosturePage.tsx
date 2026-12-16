import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { CameraGuide } from "../../shared/components/CameraGuide";
import { MuscleJointMap } from "../../shared/components/MuscleJointMap";
import { PoseOverlay } from "../../shared/components/PoseOverlay";
import { Toast, type ToastVariant } from "../../shared/components/Toast";
import { MESSAGES, type MessageCode } from "../../shared/constants/messages";
import {
  extractPoseKeypointsFromFile,
  getSamplePostureData,
  PoseExtractionError,
} from "./poseExtractor";
import {
  analyzePosture,
  type PostureAnalyzeResponse,
  type PostureFinding,
  type PostureKeypoint,
  type PostureViewType,
} from "./postureApi";

interface ToastState {
  code?: MessageCode;
  message?: string;
  variant?: ToastVariant;
}

function formatViNumber(value: number, digits = 2): string {
  return value.toFixed(digits).replace(".", ",");
}

function getSeverityMeta(severity: string): {
  label: string;
  tone: "warning" | "danger" | "info" | "success";
} {
  const normalized = severity.toUpperCase();
  if (normalized === "HIGH" || normalized === "SEVERE") {
    return { label: "Cần chỉnh ngay", tone: "danger" };
  }
  if (normalized === "MEDIUM" || normalized === "MODERATE") {
    return { label: "Trung bình", tone: "warning" };
  }
  if (normalized === "LOW" || normalized === "MILD") {
    return { label: "Nhẹ", tone: "info" };
  }
  return { label: "Đạt chuẩn", tone: "success" };
}

function formatFindingMetric(finding: PostureFinding): string {
  const isAngle = finding.code === "UNEVEN_SHOULDER";
  const suffix = isAngle ? "°" : "";
  const measured = `${formatViNumber(finding.measuredValue)}${suffix}`;
  const threshold = `${formatViNumber(finding.threshold)}${suffix}`;
  return `Đo được ${measured} > ngưỡng ${threshold}`;
}

export function PosturePage() {
  const [viewType, setViewType] = useState<PostureViewType>("FRONT");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isObjectUrl, setIsObjectUrl] = useState(false);
  const [keypoints, setKeypoints] = useState<PostureKeypoint[]>([]);
  const [result, setResult] = useState<PostureAnalyzeResponse | null>(null);
  const [extracting, setExtracting] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (imageUrl && isObjectUrl) {
        URL.revokeObjectURL(imageUrl);
      }
    };
  }, [imageUrl, isObjectUrl]);

  const replaceImage = (nextUrl: string | null, nextIsObjectUrl: boolean) => {
    if (imageUrl && isObjectUrl && imageUrl !== nextUrl) {
      URL.revokeObjectURL(imageUrl);
    }
    setImageUrl(nextUrl);
    setIsObjectUrl(nextIsObjectUrl);
  };

  const runServerAnalysis = async (
    targetView: PostureViewType,
    points: PostureKeypoint[]
  ) => {
    setAnalyzing(true);
    try {
      const res = await analyzePosture({
        viewType: targetView,
        keypoints: points,
      });
      if (res.data) {
        setResult(res.data);
        setToast({ code: "MSG-10", variant: "success" });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setToast({ message: err.message, variant: "error" });
      } else {
        setToast({
          message: "Không thể kết nối máy chủ phân tích tư thế. Vui lòng thử lại.",
          variant: "error",
        });
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleViewChange = (nextView: PostureViewType) => {
    if (nextView === viewType) return;
    setViewType(nextView);
    setResult(null);
    setToast(null);
    // Keep uploaded image only if user hasn't switched away from sample; reset sample cleanly
    if (!isObjectUrl && imageUrl) {
      replaceImage(null, false);
      setKeypoints([]);
    }
  };

  const handlePickFile = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setToast(null);
    setResult(null);
    setExtracting(true);

    try {
      const extracted = await extractPoseKeypointsFromFile(file);
      replaceImage(extracted.previewUrl, true);
      setKeypoints(extracted.keypoints);
      setExtracting(false);
      await runServerAnalysis(viewType, extracted.keypoints);
    } catch (err) {
      setExtracting(false);
      replaceImage(null, false);
      setKeypoints([]);
      if (err instanceof PoseExtractionError) {
        setToast({ code: "MSG-02", variant: "error" });
      } else {
        setToast({ message: MESSAGES["MSG-02"], variant: "error" });
      }
    }
  };

  const handleUseSample = async () => {
    setToast(null);
    setResult(null);
    const sample = getSamplePostureData(viewType);
    replaceImage(sample.imageUrl, false);
    setKeypoints(sample.keypoints);
    await runServerAnalysis(sample.viewType, sample.keypoints);
  };

  const handleReset = () => {
    replaceImage(null, false);
    setKeypoints([]);
    setResult(null);
    setToast(null);
  };

  const busy = extracting || analyzing;

  return (
    <AppShell
      role="MEMBER"
      title="Phân tích tư thế từ ảnh"
      subtitle="Ảnh được xử lý trực tiếp trên trình duyệt và không gửi lên máy chủ."
    >
      {/* Hidden local file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileChange}
        style={{ display: "none" }}
        aria-label="Chọn ảnh tư thế từ thiết bị"
      />

      {/* Controls Bar */}
      <section className="gymai-posture-toolbar" aria-label="Tùy chọn phân tích tư thế">
        <div
          className="gymai-segmented"
          role="group"
          aria-label="Chọn góc chụp tư thế"
        >
          <button
            type="button"
            className={`gymai-segmented__btn ${
              viewType === "FRONT" ? "gymai-segmented__btn--active" : ""
            }`}
            aria-pressed={viewType === "FRONT"}
            onClick={() => handleViewChange("FRONT")}
            disabled={busy}
          >
            Góc nhìn trước
          </button>
          <button
            type="button"
            className={`gymai-segmented__btn ${
              viewType === "SIDE" ? "gymai-segmented__btn--active" : ""
            }`}
            aria-pressed={viewType === "SIDE"}
            onClick={() => handleViewChange("SIDE")}
            disabled={busy}
          >
            Góc nhìn nghiêng
          </button>
        </div>

        <div className="gymai-posture-actions">
          <Button
            variant="primary"
            onClick={handlePickFile}
            loading={extracting}
            disabled={analyzing}
          >
            {extracting ? "Đang trích xuất khớp..." : "Chọn ảnh tư thế"}
          </Button>
          <Button
            variant="secondary"
            onClick={handleUseSample}
            loading={analyzing && !extracting}
            disabled={extracting}
          >
            Dùng ảnh mẫu thử ngay
          </Button>
          {imageUrl && (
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

      {/* Main 2-column layout */}
      <div className="gymai-posture-grid">
        {/* Left column: CameraGuide or PoseOverlay + Privacy Badge */}
        <section className="gymai-card gymai-posture-visual-card">
          {imageUrl && keypoints.length > 0 ? (
            <PoseOverlay
              imageUrl={imageUrl}
              keypoints={keypoints}
              viewType={viewType}
              findings={result?.findings ?? []}
            />
          ) : (
            <CameraGuide
              viewType={viewType}
              landmarkCount={keypoints.length}
              extracting={extracting}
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
              <strong>0 ảnh gửi lên máy chủ</strong> — Chỉ tọa độ 33 điểm khớp
              được gửi đi để tính tỉ lệ hình học.
            </span>
          </div>

          <MuscleJointMap focus="posture" />
        </section>

        {/* Right column: 3 Geometric Ratio KPIs + Innovation #4 Explainable AI Card */}
        <section className="gymai-posture-results">
          {/* 3 Geometric Ratio KPI Cards */}
          <div className="gymai-kpi-grid" aria-label="Các tỉ lệ hình học cơ thể">
            <article className="gymai-kpi-card">
              <div className="gymai-kpi-card__label">Vai / Hông</div>
              <div className="gymai-kpi-card__value">
                {result ? formatViNumber(result.ratios.shoulderToHipRatio) : "—"}
              </div>
              <div className="gymai-kpi-card__sub">Độ rộng khung thân trên</div>
            </article>

            <article className="gymai-kpi-card">
              <div className="gymai-kpi-card__label">Tay / Thân</div>
              <div className="gymai-kpi-card__value">
                {result ? formatViNumber(result.ratios.armToTorsoRatio) : "—"}
              </div>
              <div className="gymai-kpi-card__sub">Đòn bẩy kéo và đẩy tạ</div>
            </article>

            <article className="gymai-kpi-card">
              <div className="gymai-kpi-card__label">Đùi / Ống chân</div>
              <div className="gymai-kpi-card__value">
                {result ? formatViNumber(result.ratios.thighToShinRatio) : "—"}
              </div>
              <div className="gymai-kpi-card__sub">Tỉ lệ thân dưới khi Squat</div>
            </article>
          </div>

          {result && (
            <div className="gymai-submetrics-row">
              <span>
                Nghiêng vai:{" "}
                <strong>{formatViNumber(result.ratios.shoulderTiltDeg, 1)}°</strong>
              </span>
              <span>
                Lệch đầu trước:{" "}
                <strong>{formatViNumber(result.ratios.headForwardOffset)}</strong>
              </span>
              <span>
                Độ cuộn vai:{" "}
                <strong>{formatViNumber(result.ratios.shoulderProtraction)}</strong>
              </span>
            </div>
          )}

          {/* Innovation #4: Explainable AI Card */}
          <article className="gymai-card gymai-explainable-card">
            <header className="gymai-explainable-card__header">
              <div>
                <span className="gymai-explainable-card__eyebrow">
                  Minh bạch hai lớp
                </span>
                <h2 className="gymai-explainable-card__title">
                  Giải thích kết quả phân tích
                </h2>
              </div>
              {result && (
                <span
                  className={`gymai-chip ${
                    result.findings.length === 0
                      ? "gymai-chip--success"
                      : "gymai-chip--warning"
                  }`}
                >
                  {result.findings.length === 0
                    ? "Đạt chuẩn"
                    : `${result.findings.length} điểm cần lưu ý`}
                </span>
              )}
            </header>

            {/* Layer 1: Deterministic Rule Engine */}
            <div className="gymai-explainable-section">
              <div className="gymai-explainable-section__head">
                <span className="gymai-layer-badge gymai-layer-badge--rule">
                  Lớp 1
                </span>
                <h3 className="gymai-explainable-section__title">
                  Kết quả đo tư thế tự động
                </h3>
              </div>

              {!result ? (
                <p className="gymai-explainable-empty">
                  Chưa có dữ liệu phân tích. Chọn ảnh tư thế hoặc nhấn{" "}
                  <strong>Dùng ảnh mẫu thử ngay</strong> để xem bảng đo hình học
                  theo ngưỡng chuẩn.
                </p>
              ) : result.findings.length === 0 ? (
                <div className="gymai-finding-pass">
                  <span className="gymai-chip gymai-chip--success">Đạt chuẩn</span>
                  <p>
                    Các góc lệch vai, đầu và trục thân ở góc nhìn{" "}
                    <strong>
                      {result.viewType === "FRONT" ? "chính diện" : "nghiêng"}
                    </strong>{" "}
                    đều nằm trong ngưỡng an toàn.
                  </p>
                </div>
              ) : (
                <ul className="gymai-findings-list">
                  {result.findings.map((finding) => {
                    const sev = getSeverityMeta(finding.severity);
                    return (
                      <li key={finding.code} className="gymai-finding-item">
                        <div className="gymai-finding-item__top">
                          <span className="gymai-finding-item__label">
                            {finding.labelVi}
                          </span>
                          <span className={`gymai-chip gymai-chip--${sev.tone}`}>
                            {sev.label}
                          </span>
                        </div>
                        <div className="gymai-finding-item__metric">
                          {formatFindingMetric(finding)}
                        </div>
                        <p className="gymai-finding-item__explain">
                          {finding.ruleExplanation}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Layer 2: AI Explanation */}
            <div className="gymai-explainable-section gymai-explainable-section--ai">
              <div className="gymai-explainable-section__head">
                <span className="gymai-layer-badge gymai-layer-badge--ai">
                  Lớp 2
                </span>
                <h3 className="gymai-explainable-section__title">
                  Gợi ý cải thiện dành cho bạn
                </h3>
              </div>

              {result ? (
                <div className="gymai-ai-feedback-box">
                  <p className="gymai-ai-feedback-box__text">{result.aiFeedback}</p>
                  <div className="gymai-ai-feedback-box__note">
                    Gợi ý được diễn đạt hoàn toàn từ số đo hình học ở Lớp 1,
                    không thay thế chẩn đoán y khoa.
                  </div>
                </div>
              ) : (
                <p className="gymai-explainable-empty">
                  Sau khi hệ thống hoàn tất phép đo, gợi ý cải thiện dễ hiểu bằng tiếng Việt sẽ hiển thị tại đây.
                </p>
              )}
            </div>
          </article>
        </section>
      </div>
    </AppShell>
  );
}
