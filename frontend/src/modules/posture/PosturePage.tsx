import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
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

function fmtNum(val: number, digits = 2): string {
  return val.toFixed(digits).replace(".", ",");
}

function fmtMetric(f: PostureFinding): string {
  const unit = f.code === "UNEVEN_SHOULDER" ? "°" : "";
  return `${fmtNum(f.measuredValue)}${unit}`;
}

function fmtThreshold(f: PostureFinding): string {
  const unit = f.code === "UNEVEN_SHOULDER" ? "°" : "";
  return `${fmtNum(f.threshold)}${unit}`;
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
        setToast({ code: "MSG-10", variant: "success" });
      }
    } catch (err) {
      setToast({
        message: err instanceof ApiError ? err.message : "Không thể kết nối máy chủ phân tích tư thế.",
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
        code: err instanceof PoseExtractionError ? "MSG-02" : undefined,
        message: err instanceof PoseExtractionError ? undefined : MESSAGES["MSG-02"],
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
      title="Đánh giá tư thế"
      subtitle="Xử lý điểm mốc trên trình duyệt, không tải ảnh gốc lên máy chủ."
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileChange}
        style={{ display: "none" }}
        aria-label="Chọn ảnh tư thế"
      />

      <div className="gymai-toolbar-compact" role="region" aria-label="Thanh công cụ đánh giá tư thế">
        <div className="gymai-toolbar-compact__group">
          <div className="gymai-segmented" role="group" aria-label="Góc chụp">
            <button
              type="button"
              className={`gymai-segmented__btn ${viewType === "FRONT" ? "gymai-segmented__btn--active" : ""}`}
              onClick={() => handleViewChange("FRONT")}
              disabled={busy}
            >
              Chính diện
            </button>
            <button
              type="button"
              className={`gymai-segmented__btn ${viewType === "SIDE" ? "gymai-segmented__btn--active" : ""}`}
              onClick={() => handleViewChange("SIDE")}
              disabled={busy}
            >
              Nghiêng
            </button>
          </div>
        </div>

        <div className="gymai-toolbar-compact__group">
          <Button variant="primary" onClick={() => fileInputRef.current?.click()} loading={extracting} disabled={analyzing}>
            {extracting ? "Đang trích xuất..." : "Tải ảnh lên"}
          </Button>
          <Button variant="secondary" onClick={handleUseSample} loading={analyzing && !extracting} disabled={extracting}>
            Dùng ảnh mẫu
          </Button>
          {imageUrl && (
            <Button variant="ghost" onClick={handleReset} disabled={busy}>
              Đặt lại
            </Button>
          )}
        </div>
      </div>

      <div className="gymai-step-bar" aria-label="Tiến trình phân tích">
        <span className={`gymai-step-bar__item ${activeStep >= 1 ? "gymai-step-bar__item--done" : "gymai-step-bar__item--active"}`}>
          1. Chọn ảnh
        </span>
        <span>→</span>
        <span className={`gymai-step-bar__item ${analyzing ? "gymai-step-bar__item--active" : result ? "gymai-step-bar__item--done" : ""}`}>
          2. Trích xuất &amp; đo tỉ lệ
        </span>
        <span>→</span>
        <span className={`gymai-step-bar__item ${result ? "gymai-step-bar__item--active" : ""}`}>
          3. Kết quả &amp; hướng dẫn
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
              {viewType === "FRONT" ? "Ảnh góc chính diện" : "Ảnh góc nghiêng"}
            </h2>
            <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
              {keypoints.length > 0 ? `${keypoints.length} điểm mốc` : "Chưa có ảnh"}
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
                alt={viewType === "FRONT" ? "Tư thế chính diện" : "Tư thế nghiêng"}
                style={{ width: "100%", maxHeight: 380, objectFit: "contain", display: "block" }}
              />
            ) : (
              <p style={{ margin: 0, padding: 24, fontSize: 14, color: "var(--text-secondary)", textAlign: "center" }}>
                {viewType === "FRONT"
                  ? "Đặt máy ngang tầm ngực, đứng thẳng toàn thân để kiểm tra độ cân bằng hai vai."
                  : "Đặt máy ngang hông bên cạnh để kiểm tra độ nhô đầu và độ cuộn vai."}
              </p>
            )}
          </div>
        </section>

        <section className="gymai-posture-results">
          <article className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Bảng tỉ lệ hình học</h2>
            <div className="gymai-table-wrap">
              <table className="gymai-table">
                <thead>
                  <tr>
                    <th>Chỉ số</th>
                    <th>Giá trị đo</th>
                    <th>Nhóm tham chiếu</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ fontWeight: 500 }}>Vai / Hông</td>
                    <td className="tabular-nums">{result ? fmtNum(result.ratios.shoulderToHipRatio) : "—"}</td>
                    <td>Khung thân trên</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 500 }}>Tay / Thân</td>
                    <td className="tabular-nums">{result ? fmtNum(result.ratios.armToTorsoRatio) : "—"}</td>
                    <td>Đòn bẩy tay và thân</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 500 }}>Đùi / Ống chân</td>
                    <td className="tabular-nums">{result ? fmtNum(result.ratios.thighToShinRatio) : "—"}</td>
                    <td>Phân đoạn thân dưới</td>
                  </tr>
                  {result && (
                    <>
                      <tr>
                        <td style={{ fontWeight: 500 }}>Nghiêng vai</td>
                        <td className="tabular-nums">{fmtNum(result.ratios.shoulderTiltDeg, 1)}°</td>
                        <td>Cân bằng vai</td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 500 }}>Lệch đầu trước</td>
                        <td className="tabular-nums">{fmtNum(result.ratios.headForwardOffset)}</td>
                        <td>Trục cổ và đầu</td>
                      </tr>
                      <tr>
                        <td style={{ fontWeight: 500 }}>Độ cuộn vai</td>
                        <td className="tabular-nums">{fmtNum(result.ratios.shoulderProtraction)}</td>
                        <td>Vị trí vai so với hông</td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </article>

          <article className="gymai-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Kết quả đối chiếu ngưỡng</h2>

            {!result ? (
              <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>
                Chưa có kết quả phân tích. Hãy tải ảnh lên hoặc chọn ảnh mẫu.
              </p>
            ) : result.findings.length === 0 ? (
              <p style={{ margin: 0, fontSize: 14, color: "var(--status-success)" }}>
                Tất cả chỉ số nằm trong ngưỡng tham chiếu.
              </p>
            ) : (
              <div className="gymai-table-wrap">
                <table className="gymai-table">
                  <thead>
                    <tr>
                      <th>Tiêu chí / Lỗi</th>
                      <th>Giá trị đo</th>
                      <th>Ngưỡng chuẩn</th>
                      <th>Hướng dẫn chỉnh</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.findings.map((f) => (
                      <tr key={f.code}>
                        <td style={{ fontWeight: 500 }}>{f.labelVi}</td>
                        <td className="tabular-nums">{fmtMetric(f)}</td>
                        <td className="tabular-nums">{fmtThreshold(f)}</td>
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
      </div>
    </AppShell>
  );
}
