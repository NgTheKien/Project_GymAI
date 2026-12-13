import { useEffect, useState, type FormEvent } from "react";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { StatusChip } from "../../shared/components/StatusChip";
import { Toast } from "../../shared/components/Toast";
import type { MessageCode } from "../../shared/constants/messages";
import { authApi, type Gender, type UserProfile } from "./authApi";
import { useAuth } from "./AuthContext";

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
    formatted: value.toFixed(1).replace(".", ","),
    label,
  };
}

const RING_RADIUS = 35;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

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

  useEffect(() => {
    const fields = extractProfileFields(user);
    setHeightCm(fields.heightCm);
    setWeightKg(fields.weightKg);
    setBodyFatPct(fields.bodyFatPct);
    setGender(fields.gender);
    setBirthYear(fields.birthYear);
  }, [user]);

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
  const ringOffset = RING_CIRCUMFERENCE * (1 - completenessPct / 100);

  return (
    <AppShell
      role={user?.role ?? "MEMBER"}
      title="Hồ sơ cá nhân"
      subtitle="Cập nhật chỉ số cơ thể để cá nhân hóa gợi ý kỹ thuật và theo dõi tiến bộ chính xác hơn."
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

            {/* Whoop-style SVG Telemetry Progress Ring Card */}
            <div className="gymai-ring-card beam beam-slow">
              <div className="gymai-ring-card__svg-wrap" aria-label={`Hoàn thiện hồ sơ ${completenessPct}%`}>
                <svg className="gymai-ring-card__svg" viewBox="0 0 84 84" aria-hidden="true">
                  <circle className="gymai-ring-card__track" cx="42" cy="42" r={RING_RADIUS} />
                  <circle
                    className="gymai-ring-card__arc"
                    cx="42"
                    cy="42"
                    r={RING_RADIUS}
                    strokeDasharray={RING_CIRCUMFERENCE}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <div className="gymai-ring-card__center">
                  <span className="gymai-ring-card__pct">{completenessPct}%</span>
                  <span className="gymai-ring-card__pct-label">Hồ sơ</span>
                </div>
              </div>

              <div className="gymai-ring-card__stats">
                <div className="gymai-ring-card__stat">
                  <div className="gymai-ring-card__stat-label">Chỉ số BMI</div>
                  <div className="gymai-ring-card__stat-val">{bmi ? bmi.formatted : "—"}</div>
                  <div className="gymai-ring-card__stat-sub">
                    {bmi ? bmi.label : "Nhập chiều cao & cân nặng"}
                  </div>
                </div>

                <div className="gymai-ring-card__stat">
                  <div className="gymai-ring-card__stat-label">Hoàn thiện</div>
                  <div className="gymai-ring-card__stat-val">{filledMetrics}/5</div>
                  <div className="gymai-ring-card__stat-sub">
                    {filledMetrics === 5 ? "Đủ dữ liệu tham chiếu" : "Chỉ số cơ thể"}
                  </div>
                </div>
              </div>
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
    </AppShell>
  );
}
