import { useEffect, useId, useMemo, useState } from "react";
import { Button } from "../../shared/components/Button";
import type { Gender, UpdateProfileRequest } from "./authApi";

export interface WelcomeWizardProps {
  open: boolean;
  onClose: () => void;
  initialName: string;
  onComplete: (payload: UpdateProfileRequest) => Promise<void>;
}

const GENDER_OPTIONS: Array<{ value: Gender; label: string; hint: string }> = [
  { value: "MALE", label: "Nam", hint: "Chuẩn tham chiếu sức mạnh nam" },
  { value: "FEMALE", label: "Nữ", hint: "Chuẩn tham chiếu sức mạnh nữ" },
  { value: "OTHER", label: "Khác", hint: "Tùy chỉnh trung tính" },
];

const GENDER_LABELS: Record<Gender, string> = {
  MALE: "Nam",
  FEMALE: "Nữ",
  OTHER: "Khác",
};

function calcQuickBmi(heightCm: string, weightKg: string) {
  const h = Number(heightCm);
  const w = Number(weightKg);
  if (!Number.isFinite(h) || !Number.isFinite(w) || h < 100 || h > 250 || w < 30 || w > 250) {
    return null;
  }
  const m = h / 100;
  const val = w / (m * m);
  let label = "Cần lưu ý";
  if (val < 18.5) label = "Thiếu cân";
  else if (val < 25) label = "Cân đối";
  else if (val < 30) label = "Thừa cân";
  return {
    formatted: val.toFixed(1).replace(".", ","),
    label,
  };
}

export function WelcomeWizard({
  open,
  onClose,
  initialName,
  onComplete,
}: WelcomeWizardProps) {
  const titleId = useId();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [gender, setGender] = useState<Gender | "">("MALE");
  const [birthYear, setBirthYear] = useState<string>("2000");
  const [heightCm, setHeightCm] = useState<string>("");
  const [weightKg, setWeightKg] = useState<string>("");
  const [bodyFatPct, setBodyFatPct] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bmi = useMemo(() => calcQuickBmi(heightCm, weightKg), [heightCm, weightKg]);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setError(null);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose, submitting]);

  if (!open) {
    return null;
  }

  const displayName = initialName.trim() || "bạn";
  const progressPct = Math.round((step / 3) * 100);

  const handleNext = () => {
    setError(null);
    if (step === 1) {
      if (birthYear) {
        const y = Number(birthYear);
        if (!Number.isFinite(y) || y < 1940 || y > 2015) {
          setError("Năm sinh nên nằm trong khoảng 1940 – 2015.");
          return;
        }
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      const h = heightCm ? Number(heightCm) : null;
      const w = weightKg ? Number(weightKg) : null;
      const bf = bodyFatPct ? Number(bodyFatPct) : null;
      if (h !== null && (!Number.isFinite(h) || h < 100 || h > 250)) {
        setError("Chiều cao hợp lệ từ 100 đến 250 cm.");
        return;
      }
      if (w !== null && (!Number.isFinite(w) || w < 30 || w > 250)) {
        setError("Cân nặng hợp lệ từ 30 đến 250 kg.");
        return;
      }
      if (bf !== null && (!Number.isFinite(bf) || bf < 3 || bf > 60)) {
        setError("Tỷ lệ mỡ hợp lệ từ 3% đến 60%.");
        return;
      }
      setStep(3);
    }
  };

  const handleFinish = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await onComplete({
        gender: gender || null,
        birthYear: birthYear ? Number(birthYear) : null,
        heightCm: heightCm ? Number(heightCm) : null,
        weightKg: weightKg ? Number(weightKg) : null,
        bodyFatPct: bodyFatPct ? Number(bodyFatPct) : null,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "Không thể lưu hồ sơ lúc này. Vui lòng thử lại."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="gymai-modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div
        className="gymai-wizard"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        {/* Top bar + Step progress */}
        <div className="gymai-wizard__head">
          <div>
            <div className="gymai-wizard__step-label tabular-nums">Bước {step}/3</div>
            <h2 id={titleId} className="gymai-wizard__title">
              {step === 1 && `Chào mừng ${displayName} đến với GymAI`}
              {step === 2 && "Chỉ số cơ thể cơ bản"}
              {step === 3 && "Xác nhận hồ sơ thể chất"}
            </h2>
          </div>
          <button
            type="button"
            className="gymai-share-modal__close"
            onClick={onClose}
            disabled={submitting}
            aria-label="Bỏ qua thiết lập nhanh"
          >
            ✕
          </button>
        </div>

        <div
          className="gymai-wizard__progress"
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={3}
          aria-label={`Tiến độ thiết lập bước ${step} trên 3`}
        >
          <div className="gymai-wizard__progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        {/* Step 1: Welcome + Gender + Birth Year */}
        {step === 1 && (
          <div className="gymai-wizard__body">
            <p className="gymai-wizard__desc">
              Thiết lập nhanh trong 30 giây giúp GymAI cá nhân hóa thang đo tư thế và mức tạ khuyến
              nghị theo thể trạng của bạn.
            </p>

            <div className="gymai-field">
              <span className="gymai-label">Giới tính</span>
              <div className="gymai-wizard__gender-grid" role="radiogroup" aria-label="Chọn giới tính">
                {GENDER_OPTIONS.map((opt) => {
                  const selected = gender === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`gymai-wizard__choice ${
                        selected ? "gymai-wizard__choice--active" : ""
                      }`}
                      onClick={() => setGender(opt.value)}
                    >
                      <span className="gymai-wizard__choice-title">{opt.label}</span>
                      <span className="gymai-wizard__choice-hint">{opt.hint}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="gymai-field">
              <label className="gymai-label" htmlFor="wizard-birth-year">
                Năm sinh
              </label>
              <input
                id="wizard-birth-year"
                type="number"
                min={1940}
                max={2015}
                className="gymai-input tabular-nums"
                placeholder="2000"
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
              />
            </div>
          </div>
        )}

        {/* Step 2: Height, Weight, optional Body Fat + live BMI */}
        {step === 2 && (
          <div className="gymai-wizard__body">
            <p className="gymai-wizard__desc">
              Dữ liệu chỉ số cơ thể luôn được lưu trữ riêng tư và có thể cập nhật bất cứ lúc nào.
            </p>

            <div className="gymai-wizard__form-grid">
              <div className="gymai-field">
                <label className="gymai-label" htmlFor="wizard-height">
                  Chiều cao (cm)
                </label>
                <input
                  id="wizard-height"
                  type="number"
                  min={100}
                  max={250}
                  className="gymai-input tabular-nums"
                  placeholder="172"
                  value={heightCm}
                  onChange={(e) => setHeightCm(e.target.value)}
                />
              </div>

              <div className="gymai-field">
                <label className="gymai-label" htmlFor="wizard-weight">
                  Cân nặng (kg)
                </label>
                <input
                  id="wizard-weight"
                  type="number"
                  step="0.1"
                  min={30}
                  max={250}
                  className="gymai-input tabular-nums"
                  placeholder="68.5"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                />
              </div>
            </div>

            <div className="gymai-field">
              <label className="gymai-label" htmlFor="wizard-bodyfat">
                Tỷ lệ mỡ (%) — tùy chọn
              </label>
              <input
                id="wizard-bodyfat"
                type="number"
                step="0.1"
                min={3}
                max={60}
                className="gymai-input tabular-nums"
                placeholder="16.5"
                value={bodyFatPct}
                onChange={(e) => setBodyFatPct(e.target.value)}
              />
            </div>

            <div className="gymai-wizard__bmi">
              <div>
                <div className="gymai-wizard__bmi-label">Chỉ số BMI ước tính</div>
                <div className="gymai-wizard__bmi-sub">
                  {bmi ? `Phân loại: ${bmi.label}` : "Nhập chiều cao và cân nặng để tính nhanh"}
                </div>
              </div>
              <div className="gymai-wizard__bmi-val tabular-nums">
                {bmi ? bmi.formatted : "—"}
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Summary & Save */}
        {step === 3 && (
          <div className="gymai-wizard__body">
            <p className="gymai-wizard__desc">
              Kiểm tra lại thông tin trước khi lưu vào hồ sơ hội viên của bạn.
            </p>

            <div className="gymai-wizard__summary">
              <div className="gymai-wizard__summary-row">
                <span>Hội viên</span>
                <strong>{displayName}</strong>
              </div>
              <div className="gymai-wizard__summary-row">
                <span>Giới tính</span>
                <strong>{gender ? GENDER_LABELS[gender] : "Chưa chọn"}</strong>
              </div>
              <div className="gymai-wizard__summary-row">
                <span>Năm sinh</span>
                <strong className="tabular-nums">{birthYear || "Chưa nhập"}</strong>
              </div>
              <div className="gymai-wizard__summary-row">
                <span>Chiều cao</span>
                <strong className="tabular-nums">{heightCm ? `${heightCm} cm` : "Chưa nhập"}</strong>
              </div>
              <div className="gymai-wizard__summary-row">
                <span>Cân nặng</span>
                <strong className="tabular-nums">{weightKg ? `${weightKg} kg` : "Chưa nhập"}</strong>
              </div>
              <div className="gymai-wizard__summary-row">
                <span>Tỷ lệ mỡ</span>
                <strong className="tabular-nums">
                  {bodyFatPct ? `${bodyFatPct}%` : "Tùy chọn"}
                </strong>
              </div>
              {bmi && (
                <div className="gymai-wizard__summary-row">
                  <span>BMI nhanh</span>
                  <strong className="tabular-nums">
                    {bmi.formatted} · {bmi.label}
                  </strong>
                </div>
              )}
            </div>
          </div>
        )}

        {error && (
          <div className="gymai-wizard__error" role="alert">
            {error}
          </div>
        )}

        {/* Footer actions */}
        <div className="gymai-wizard__footer">
          <button
            type="button"
            className="gymai-wizard__skip"
            onClick={onClose}
            disabled={submitting}
          >
            Bỏ qua (Esc)
          </button>

          <div className="gymai-wizard__nav">
            {step > 1 && (
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => {
                  setError(null);
                  setStep((prev) => (prev === 3 ? 2 : 1));
                }}
                disabled={submitting}
              >
                Quay lại
              </Button>
            )}

            {step < 3 ? (
              <Button type="button" variant="primary" size="md" onClick={handleNext}>
                Tiếp tục →
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="md"
                loading={submitting}
                onClick={handleFinish}
              >
                Hoàn tất thiết lập
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
