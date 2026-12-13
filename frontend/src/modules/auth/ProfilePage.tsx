import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { StatusChip } from "../../shared/components/StatusChip";
import { TempoMetronome } from "../../shared/components/TempoMetronome";
import { Toast } from "../../shared/components/Toast";
import type { MessageCode } from "../../shared/constants/messages";
import { authApi, type Gender, type UpdateProfileRequest, type UserProfile } from "./authApi";
import { useAuth } from "./AuthContext";
import { WelcomeWizard } from "./WelcomeWizard";

const WIZARD_SESSION_KEY = "gymai_welcome_wizard_dismissed";

function extractProfileFields(user: UserProfile | null) {
  const p = user?.memberProfile ?? user?.profile;
  return {
    heightCm: String(p?.heightCm ?? user?.heightCm ?? ""),
    weightKg: String(p?.weightKg ?? user?.weightKg ?? ""),
    bodyFatPct: String(p?.bodyFatPct ?? user?.bodyFatPct ?? ""),
    gender: (p?.gender ?? user?.gender ?? "") as Gender | "",
    birthYear: String(p?.birthYear ?? user?.birthYear ?? ""),
  };
}

function computeBmi(heightCm: string, weightKg: string) {
  const h = Number(heightCm);
  const w = Number(weightKg);
  if (!Number.isFinite(h) || !Number.isFinite(w) || h < 100 || h > 250 || w < 30 || w > 250) {
    return null;
  }
  const meters = h / 100;
  const value = w / (meters * meters);
  let label = "Cần lưu ý";
  if (value < 18.5) label = "Thiếu cân";
  else if (value < 25) label = "Cân đối";
  else if (value < 30) label = "Thừa cân";
  return {
    raw: value,
    formatted: value.toFixed(1).replace(".", ","),
    label,
  };
}

const MINI_RING_RADIUS = 25;
const MINI_RING_CIRCUMFERENCE = 2 * Math.PI * MINI_RING_RADIUS;

interface MiniRingProps {
  value: string;
  label: string;
  sub: string;
  progress: number;
  accent?: "orange" | "success" | "info";
}

function MiniTelemetryRing({
  value,
  label,
  sub,
  progress,
  accent = "orange",
}: MiniRingProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const offset = MINI_RING_CIRCUMFERENCE * (1 - clamped);

  return (
    <div className="gymai-bento-ring">
      <div className="gymai-bento-ring__wrap" aria-label={`${label}: ${value}`}>
        <svg className="gymai-bento-ring__svg" viewBox="0 0 62 62" aria-hidden="true">
          <circle className="gymai-bento-ring__track" cx="31" cy="31" r={MINI_RING_RADIUS} />
          <circle
            className={`gymai-bento-ring__arc gymai-bento-ring__arc--${accent}`}
            cx="31"
            cy="31"
            r={MINI_RING_RADIUS}
            strokeDasharray={MINI_RING_CIRCUMFERENCE}
            strokeDashoffset={offset}
          />
        </svg>
        <span className="gymai-bento-ring__val tabular-nums">{value}</span>
      </div>
      <div className="gymai-bento-ring__label">{label}</div>
      <div className="gymai-bento-ring__sub">{sub}</div>
    </div>
  );
}

export function ProfilePage() {
  const { user, refreshMe } = useAuth();
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [bodyFatPct, setBodyFatPct] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  const [birthYear, setBirthYear] = useState("");

  const [saving, setSaving] = useState(false);
  const [toastCode, setToastCode] = useState<MessageCode | undefined>();
  const [toastError, setToastError] = useState<string | undefined>();
  const [wizardOpen, setWizardOpen] = useState(false);
  const autoOpenedRef = useRef(false);

  useEffect(() => {
    const fields = extractProfileFields(user);
    setHeightCm(fields.heightCm);
    setWeightKg(fields.weightKg);
    setBodyFatPct(fields.bodyFatPct);
    setGender(fields.gender);
    setBirthYear(fields.birthYear);
  }, [user]);

  useEffect(() => {
    if (!user || user.role !== "MEMBER" || autoOpenedRef.current) {
      return;
    }
    const p = user.memberProfile ?? user.profile;
    const rawHeight = p?.heightCm ?? user.heightCm ?? null;
    const rawWeight = p?.weightKg ?? user.weightKg ?? null;
    if (rawHeight === null && rawWeight === null) {
      let dismissed = false;
      try {
        dismissed = window.sessionStorage.getItem(WIZARD_SESSION_KEY) === "1";
      } catch {
        dismissed = false;
      }
      if (!dismissed) {
        autoOpenedRef.current = true;
        setWizardOpen(true);
      }
    }
  }, [user]);

  const handleCloseWizard = () => {
    setWizardOpen(false);
    try {
      window.sessionStorage.setItem(WIZARD_SESSION_KEY, "1");
    } catch {
      // ignore storage errors in restricted contexts
    }
  };

  const handleWizardComplete = async (payload: UpdateProfileRequest) => {
    setToastCode(undefined);
    setToastError(undefined);
    await authApi.updateMe(payload);
    await refreshMe();
    setToastCode("MSG-01");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setToastCode(undefined);
    setToastError(undefined);
    setSaving(true);
    try {
      await authApi.updateMe({
        heightCm: heightCm ? Number(heightCm) : null,
        weightKg: weightKg ? Number(weightKg) : null,
        bodyFatPct: bodyFatPct ? Number(bodyFatPct) : null,
        gender: gender || null,
        birthYear: birthYear ? Number(birthYear) : null,
      });
      await refreshMe();
      setToastCode("MSG-01");
    } catch (err) {
      if (err instanceof ApiError) {
        setToastError(err.message);
      } else {
        setToastError("Không thể cập nhật hồ sơ lúc này. Vui lòng thử lại.");
      }
    } finally {
      setSaving(false);
    }
  };

  const mp = user?.memberProfile ?? user?.profile;
  const trainerName = user?.trainer?.fullName ?? mp?.trainerName ?? null;
  const trainerSpecialty =
    user?.trainer?.specialty ?? mp?.trainerSpecialty ?? null;
  const trainerBio = user?.trainer?.bio ?? mp?.trainerBio ?? null;
  const hasTrainer = Boolean(trainerName || user?.trainerId || mp?.trainerId);

  const bmi = computeBmi(heightCm, weightKg);
  const filledMetrics = [heightCm, weightKg, bodyFatPct, birthYear, gender].filter(
    (v) => v.trim().length > 0
  ).length;
  const completenessPct = Math.round((filledMetrics / 5) * 100);
  const bmiProgress = bmi ? Math.min(1, Math.max(0.28, bmi.raw / 30)) : 0;

  return (
    <AppShell
      role={user?.role ?? "MEMBER"}
      title="Hồ sơ cá nhân"
      subtitle="Cập nhật chỉ số cơ thể để cá nhân hóa gợi ý kỹ thuật và theo dõi tiến bộ chính xác hơn."
      headerActions={
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => setWizardOpen(true)}
        >
          Thiết lập nhanh (3 bước)
        </Button>
      }
    >
      {(toastCode || toastError) && (
        <div style={{ marginBottom: 20 }}>
          <Toast
            code={toastCode}
            message={toastError}
            variant={toastError ? "error" : undefined}
            onClose={() => {
              setToastCode(undefined);
              setToastError(undefined);
            }}
          />
        </div>
      )}

      {/* Calm 3-Tile Quick-Start Bar */}
      <section className="gymai-quickstart" aria-label="Hôm nay bạn muốn làm gì">
        <div className="gymai-quickstart__head">
          <h2 className="gymai-quickstart__title">Hôm nay bạn muốn làm gì?</h2>
        </div>
        <div className="gymai-quickstart__grid">
          <Link to="/member/posture" className="gymai-quickstart-tile gymai-quickstart-tile--active">
            <div>
              <div className="gymai-quickstart-tile__title">Kiểm tra tư thế từ ảnh</div>
              <div className="gymai-quickstart-tile__desc">
                Chụp hoặc chọn ảnh đứng thẳng để đo cân bằng vai, hông và cột sống ngay trên máy.
              </div>
            </div>
            <span className="gymai-quickstart-tile__cta">Mở ngay →</span>
          </Link>

          <div className="gymai-quickstart-tile gymai-quickstart-tile--muted" aria-disabled="true">
            <div>
              <div className="gymai-quickstart-tile__title">Phân tích video tập</div>
              <div className="gymai-quickstart-tile__desc">
                Chấm lỗi từng nhịp cho Squat, Bench Press và Deadlift rồi gửi PT duyệt.
              </div>
            </div>
            <span className="gymai-quickstart-tile__soon">Sắp ra mắt · Tuần 3</span>
          </div>

          <div className="gymai-quickstart-tile gymai-quickstart-tile--muted" aria-disabled="true">
            <div>
              <div className="gymai-quickstart-tile__title">Ghi nhanh buổi tập</div>
              <div className="gymai-quickstart-tile__desc">
                Nói hoặc nhập một câu tiếng Việt để lưu mức tạ, số nhịp và theo dõi sức mạnh mỗi tuần.
              </div>
            </div>
            <span className="gymai-quickstart-tile__soon">Sắp ra mắt · Tuần 4</span>
          </div>
        </div>
      </section>

      {/* Whoop × Garmin Bento-Grid Command Center */}
      <section className="gymai-bento-hub" aria-label="Trung tâm chỉ số và truy cập nhanh">
        {/* Card 1: 3 Mini Whoop SVG Telemetry Rings */}
        <div className="gymai-bento-card gymai-bento-card--telemetry beam beam-slow">
          <div className="gymai-bento-card__head">
            <span className="gymai-bento-card__eyebrow">Chỉ số sinh trắc</span>
            <span className="gymai-bento-card__meta tabular-nums">{filledMetrics}/5 mục</span>
          </div>
          <div className="gymai-bento-rings">
            <MiniTelemetryRing
              value={`${completenessPct}%`}
              label="Hồ sơ"
              sub={completenessPct === 100 ? "Hoàn thiện" : "Đang cập nhật"}
              progress={completenessPct / 100}
              accent="orange"
            />
            <MiniTelemetryRing
              value={bmi ? bmi.formatted : "—"}
              label="BMI"
              sub={bmi ? bmi.label : "Chưa có số liệu"}
              progress={bmiProgress}
              accent="success"
            />
            <MiniTelemetryRing
              value="33"
              label="Khớp AI"
              sub="Sẵn sàng quét"
              progress={1}
              accent="info"
            />
          </div>
        </div>

        {/* Card 2: Truy cập nhanh */}
        <div className="gymai-bento-card">
          <div className="gymai-bento-card__head">
            <span className="gymai-bento-card__eyebrow">Truy cập nhanh</span>
            <span className="gymai-bento-card__meta">3 mô-đun</span>
          </div>
          <div className="gymai-bento-actions">
            <Link to="/member/posture" className="gymai-bento-row gymai-bento-row--active">
              <span className="gymai-bento-row__title">Phân tích tư thế ảnh tĩnh</span>
              <span className="gymai-bento-pill gymai-bento-pill--ready">Sẵn sàng</span>
            </Link>
            <div className="gymai-bento-row gymai-bento-row--muted" aria-disabled="true">
              <span className="gymai-bento-row__title">Phân tích video 3 bài tập</span>
              <span className="gymai-bento-pill gymai-bento-pill--soon">Sắp mở · Tuần 3</span>
            </div>
            <div className="gymai-bento-row gymai-bento-row--muted" aria-disabled="true">
              <span className="gymai-bento-row__title">Nhật ký tập giọng nói</span>
              <span className="gymai-bento-pill gymai-bento-pill--soon">Sắp mở · Tuần 4</span>
            </div>
          </div>
        </div>

        {/* Card 3: Đồng bộ Huấn luyện viên */}
        <div className="gymai-bento-card gymai-bento-card--pt">
          <div className="gymai-bento-card__head">
            <span className="gymai-bento-card__eyebrow">Đồng bộ Huấn luyện viên</span>
            <StatusChip status={hasTrainer ? "ACTIVE" : "AUTO_APPROVED"} />
          </div>
          <div className="gymai-bento-pt__body">
            <div className="gymai-bento-pt__name">
              {hasTrainer ? trainerName ?? "Huấn luyện viên của bạn" : "Tự động duyệt"}
            </div>
            <div className="gymai-bento-pt__spec">
              {hasTrainer
                ? trainerSpecialty ?? "Duyệt chéo khung xương 2D & phản hồi kỹ thuật"
                : "Chế độ tự luyện · Hệ thống duyệt kết quả tức thì"}
            </div>
          </div>
          <div className="gymai-bento-pt__foot">
            <span className="gymai-bento-pt__live">
              <span className="gymai-pulse-dot" aria-hidden="true" />
              {hasTrainer ? "Đang kết nối 2 lớp" : "Tự động đồng bộ"}
            </span>
            <Link to="/member/posture" className="gymai-bento-pt__link">
              Mở phòng quét →
            </Link>
          </div>
        </div>
      </section>

      {/* Collapsible Gym-Floor Rest Timer & 3-1-1 Tempo Cue */}
      <TempoMetronome />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: 24,
          alignItems: "start",
        }}
      >
        <section className="gymai-card">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              marginBottom: 22,
            }}
          >
            <div>
              <h2 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 700 }}>
                Chỉ số cơ thể
              </h2>
              <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                Thông tin cân nặng và tỷ lệ mỡ luôn được bảo mật riêng tư.
              </p>
            </div>
            {user?.status && <StatusChip status={user.status} />}
          </div>

          <form
            onSubmit={handleSubmit}
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}
          >
            <div className="gymai-field">
              <label className="gymai-label" htmlFor="profile-height">
                Chiều cao (cm)
              </label>
              <input
                id="profile-height"
                type="number"
                min={100}
                max={250}
                className="gymai-input"
                placeholder="172"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
              />
            </div>

            <div className="gymai-field">
              <label className="gymai-label" htmlFor="profile-weight">
                Cân nặng (kg)
              </label>
              <input
                id="profile-weight"
                type="number"
                step="0.1"
                min={30}
                max={250}
                className="gymai-input"
                placeholder="68.5"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
              />
            </div>

            <div className="gymai-field">
              <label className="gymai-label" htmlFor="profile-bodyfat">
                Tỷ lệ mỡ (%)
              </label>
              <input
                id="profile-bodyfat"
                type="number"
                step="0.1"
                min={3}
                max={60}
                className="gymai-input"
                placeholder="16.5"
                value={bodyFatPct}
                onChange={(e) => setBodyFatPct(e.target.value)}
              />
            </div>

            <div className="gymai-field">
              <label className="gymai-label" htmlFor="profile-birthyear">
                Năm sinh
              </label>
              <input
                id="profile-birthyear"
                type="number"
                min={1940}
                max={2015}
                className="gymai-input"
                placeholder="2002"
                value={birthYear}
                onChange={(e) => setBirthYear(e.target.value)}
              />
            </div>

            <div className="gymai-field" style={{ gridColumn: "1 / -1" }}>
              <label className="gymai-label" htmlFor="profile-gender">
                Giới tính
              </label>
              <select
                id="profile-gender"
                className="gymai-select"
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender | "")}
              >
                <option value="">Chưa chọn</option>
                <option value="MALE">Nam</option>
                <option value="FEMALE">Nữ</option>
                <option value="OTHER">Khác</option>
              </select>
            </div>

            <div style={{ gridColumn: "1 / -1", marginTop: 6 }}>
              <Button type="submit" variant="primary" loading={saving}>
                Lưu thay đổi
              </Button>
            </div>
          </form>
        </section>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Assigned Trainer Card */}
          <aside className="gymai-card">
            <h2 style={{ margin: "0 0 6px", fontSize: 18, fontWeight: 700 }}>
              Huấn luyện viên đồng hành
            </h2>
            <p
              style={{
                margin: "0 0 20px",
                fontSize: 13,
                color: "var(--text-muted)",
                lineHeight: 1.5,
              }}
            >
              PT phụ trách sẽ trực tiếp xem khung xương 2D và duyệt kết quả phân tích của
              bạn.
            </p>

            {hasTrainer ? (
              <div
                style={{
                  padding: 18,
                  borderRadius: 12,
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border-accent)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <div style={{ fontSize: 17, fontWeight: 700 }}>
                    {trainerName ?? "Huấn luyện viên của bạn"}
                  </div>
                  <StatusChip status="ACTIVE" />
                </div>
                {trainerSpecialty && (
                  <div style={{ fontSize: 13, color: "var(--brand-orange-light)", fontWeight: 600 }}>
                    Chuyên môn: {trainerSpecialty}
                  </div>
                )}
                <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                  {trainerBio ??
                    "Mọi bài phân tích video và nhật ký tập của bạn sẽ được gửi tới PT để đánh giá và phản hồi chi tiết."}
                </p>
              </div>
            ) : (
              <div
                style={{
                  padding: 18,
                  borderRadius: 12,
                  background: "var(--bg-surface)",
                  border: "1px dashed var(--border-subtle)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span style={{ fontWeight: 600, fontSize: 15 }}>Chưa phân công PT</span>
                  <StatusChip status="AUTO_APPROVED" />
                </div>
                <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                  Bạn hiện tập luyện độc lập. Mọi kết quả phân tích kỹ thuật và nhật ký tập
                  sẽ được tự động duyệt ngay lập tức để không gián đoạn quá trình tập.
                </p>
              </div>
            )}
          </aside>

          {/* Posture Reference Card */}
          <aside className="gymai-card" style={{ padding: 22 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                marginBottom: 14,
              }}
            >
              <div>
                <h2 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 700 }}>
                  Hình thể tham chiếu
                </h2>
                <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
                  Trục dọi chuẩn kiểm tra cân bằng vai, hông và cột sống.
                </p>
              </div>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: "var(--brand-orange-light)",
                  background: "rgba(255, 90, 31, 0.14)",
                  border: "1px solid var(--border-accent)",
                  padding: "4px 10px",
                  borderRadius: "var(--radius-pill)",
                  whiteSpace: "nowrap",
                }}
              >
                33 khớp AI
              </span>
            </div>

            <div
              className="gymai-photo-dark-surface"
              style={{
                position: "relative",
                borderRadius: 12,
                overflow: "hidden",
                border: "1px solid var(--border-subtle)",
                background: "#0b0b0d",
              }}
            >
              <img
                src="/images/posture-scan.png"
                alt="Hình thể tham chiếu với trục dọi phân tích tư thế GymAI"
                style={{
                  width: "100%",
                  height: 240,
                  objectFit: "cover",
                  objectPosition: "center top",
                  display: "block",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  inset: "auto 0 0 0",
                  padding: "12px 14px",
                  background:
                    "linear-gradient(180deg, rgba(11, 11, 13, 0) 0%, rgba(11, 11, 13, 0.92) 70%)",
                  fontSize: 12,
                  color: "var(--text-secondary)",
                }}
              >
                Cập nhật chiều cao, cân nặng và tỷ lệ mỡ định kỳ để kết hợp đối chiếu tư thế chính xác hơn.
              </div>
            </div>
          </aside>
        </div>
      </div>

      <WelcomeWizard
        open={wizardOpen}
        onClose={handleCloseWizard}
        initialName={user?.fullName ?? ""}
        onComplete={handleWizardComplete}
      />
    </AppShell>
  );
}
