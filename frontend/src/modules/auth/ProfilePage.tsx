import { MemberPreferredHoursCard } from "../member/MemberPreferredHoursCard";
import { MemberPlanSwitchCard } from "../member/MemberPlanSwitchCard";
import { useEffect, useState, type FormEvent } from "react";
import { ApiError, apiRequest } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { Toast } from "../../shared/components/Toast";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { SegmentedTabs } from "../../shared/ui/GymFlowPrimitives";
import { authApi, type Gender } from "./authApi";
import { useAuth } from "./AuthContext";
import { MemberProfileCard } from "./MemberProfileCard";

interface MemberProfileData {
  id: number;
  code: string;
  fullName: string;
  email: string;
  phone: string | null;
  dateOfBirth: string | null;
  gender: string | null;
  heightCm: number | null;
  weightKg: number | null;
  bodyFatPct: number | null;
  birthYear: number | null;
  goal: string | null;
  address: string | null;
  trainerName: string | null;
  joinedAt: string | null;
  status: string;
}

type ProfileTab = "INFO" | "BODY" | "SCHEDULE" | "SECURITY";

export function ProfilePage() {
  const { locale, t } = useLocale();
  const isEn = locale === "en";
  const { user, refreshMe } = useAuth();
  const [tab, setTab] = useState<ProfileTab>("INFO");
  const [member, setMember] = useState<MemberProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ variant: "success" | "error"; message: string } | null>(null);

  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [phone, setPhone] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [bodyFatPct, setBodyFatPct] = useState("");
  const [goal, setGoal] = useState("");
  const [address, setAddress] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const loadProfile = async () => {
    setLoading(true);
    try {
      const res = await authApi.getMe();
      const me = res.data;
      if (me) {
        const mp = me.memberProfile ?? me.profile ?? null;
        setFullName(me.fullName ?? user?.fullName ?? "");
        if (me.role === "MEMBER") {
          const nextPhone = mp?.phone ?? "";
          const nextGoal = mp?.goal ?? "";
          const nextAddress = mp?.address ?? "";
          const nextWeight = mp?.weightKg ?? me.weightKg ?? null;
          const nextBodyFat = mp?.bodyFatPct ?? me.bodyFatPct ?? null;
          const nextHeight = mp?.heightCm ?? me.heightCm ?? null;
          setMember({
            id: me.id,
            code: `GYM-${String(me.id).padStart(4, "0")}`,
            fullName: me.fullName,
            email: me.email,
            phone: mp?.phone ?? null,
            dateOfBirth: mp?.birthYear ? `${mp.birthYear}-01-01` : null,
            gender: mp?.gender ?? me.gender ?? null,
            heightCm: nextHeight,
            weightKg: nextWeight,
            bodyFatPct: nextBodyFat,
            birthYear: mp?.birthYear ?? me.birthYear ?? null,
            goal: mp?.goal ?? null,
            address: mp?.address ?? null,
            trainerName: mp?.trainerName ?? me.trainer?.fullName ?? null,
            joinedAt: null,
            status: me.status,
          });
          setPhone(nextPhone);
          setGoal(nextGoal);
          setAddress(nextAddress);
          setDateOfBirth(mp?.birthYear ? `${mp.birthYear}-01-01` : "");
          setGender(mp?.gender ?? me.gender ?? "");
          setHeightCm(nextHeight != null ? String(nextHeight) : "");
          setWeightKg(nextWeight != null ? String(nextWeight) : "");
          setBodyFatPct(nextBodyFat != null ? String(nextBodyFat) : "");
        }
      } else if (user) {
        setFullName(user.fullName);
      }
    } catch {
      if (user) setFullName(user.fullName);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProfile();
  }, [user?.id, user?.role]);

  const handleSaveAccount = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();
    if (!trimmedName) {
      setToast({ variant: "error", message: t("Họ và tên không được để trống.", "Full name cannot be empty.") });
      return;
    }
    if (trimmedPhone && !/^[0-9+\-\s]{8,20}$/.test(trimmedPhone)) {
      setToast({ variant: "error", message: t("Số điện thoại không hợp lệ (8–20 ký tự số).", "Invalid phone number (8–20 digits).") });
      return;
    }
    setSaving(true);
    setToast(null);
    try {
      await authApi.updateMe({
        fullName: trimmedName,
        ...(user?.role === "MEMBER" ? { phone: trimmedPhone, address: address.trim() } : {}),
      });
      await loadProfile();
      await refreshMe();
      setToast({ variant: "success", message: t("Đã lưu thông tin tài khoản.", "Account details saved.") });
    } catch (err) {
      setToast({
        variant: "error",
        message: err instanceof ApiError ? err.message : t("Không thể cập nhật tài khoản.", "Could not update account."),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBody = async (e: FormEvent) => {
    e.preventDefault();
    setToast(null);
    const parsedYear = dateOfBirth ? Number(dateOfBirth.slice(0, 4)) : null;
    const currentYear = new Date().getFullYear();
    const hVal = heightCm.trim() ? Math.round(Number(heightCm)) : null;
    const wVal = weightKg.trim() ? Number(weightKg) : null;
    const bfVal = bodyFatPct.trim() ? Number(bodyFatPct) : null;

    if (hVal != null && (!Number.isFinite(hVal) || hVal < 50 || hVal > 280)) {
      setToast({ variant: "error", message: t("Chiều cao phải từ 50 đến 280 cm.", "Height must be between 50 and 280 cm.") });
      return;
    }
    if (wVal != null && (!Number.isFinite(wVal) || wVal < 20 || wVal > 400)) {
      setToast({ variant: "error", message: t("Cân nặng phải từ 20 đến 400 kg.", "Weight must be between 20 and 400 kg.") });
      return;
    }
    if (bfVal != null && (!Number.isFinite(bfVal) || bfVal < 1 || bfVal > 80)) {
      setToast({ variant: "error", message: t("Tỷ lệ mỡ phải từ 1% đến 80%.", "Body fat must be between 1% and 80%.") });
      return;
    }
    if (parsedYear != null && (Number.isNaN(parsedYear) || parsedYear < 1900 || parsedYear > currentYear)) {
      setToast({ variant: "error", message: t("Năm sinh không hợp lệ.", "Invalid birth year.") });
      return;
    }

    setSaving(true);
    try {
      await authApi.updateMe({
        gender: (gender || null) as Gender | null,
        heightCm: hVal,
        weightKg: wVal,
        bodyFatPct: bfVal,
        birthYear: parsedYear,
        goal: goal.trim(),
        address: address.trim(),
      });
      await loadProfile();
      await refreshMe();
      setToast({ variant: "success", message: t("Đã cập nhật hồ sơ thể trạng & mục tiêu.", "Body metrics & goals updated.") });
    } catch (err) {
      setToast({
        variant: "error",
        message: err instanceof ApiError ? err.message : t("Không thể cập nhật chỉ số cơ thể.", "Could not update body metrics."),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setToast({ variant: "error", message: t("Mật khẩu nhập lại chưa khớp.", "Passwords do not match.") });
      return;
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(newPassword)) {
      setToast({
        variant: "error",
        message: t(
          "Mật khẩu mới phải có ít nhất 8 ký tự, gồm chữ hoa, chữ thường và số.",
          "New password must be at least 8 characters with uppercase, lowercase, and a digit."
        ),
      });
      return;
    }
    if (newPassword === currentPassword) {
      setToast({
        variant: "error",
        message: t("Mật khẩu mới phải khác mật khẩu hiện tại.", "New password must differ from current password."),
      });
      return;
    }
    setSaving(true);
    setToast(null);
    try {
      await apiRequest("/api/v1/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setToast({ variant: "success", message: t("Đã đổi mật khẩu thành công.", "Password changed successfully.") });
    } catch (err) {
      setToast({
        variant: "error",
        message: err instanceof ApiError ? err.message : t("Không thể đổi mật khẩu.", "Could not change password."),
      });
    } finally {
      setSaving(false);
    }
  };

  const pwScore = [/.{8,}/, /[A-Z]/, /[a-z]/, /\d/, /[^A-Za-z0-9]/].filter((rx) =>
    rx.test(newPassword)
  ).length;

  const shellRole =
    user?.role === "TRAINER" || user?.role === "ADMIN" ? user.role : "MEMBER";

  return (
    <AppShell
      role={shellRole}
      title={t("Hồ sơ cá nhân", "My Profile")}
      subtitle={t(
        "Quản lý thông tin tài khoản, chỉ số cơ thể, mục tiêu tập luyện và bảo mật.",
        "Manage your account details, body measurements, training goals, and security."
      )}
    >
      {toast && (
        <div style={{ marginBottom: 16 }}>
          <Toast
            variant={toast.variant}
            message={toast.message}
            onClose={() => setToast(null)}
          />
        </div>
      )}

      <section
        className="gymai-card"
        style={{
          padding: 20,
          marginBottom: 20,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <h2 style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 600 }}>
            {user?.fullName ?? t("Thành viên GymAI", "GymAI Member")}
          </h2>
          <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>
            {user?.email}
            {phone ? ` · ${phone}` : ""}
          </div>
        </div>

        <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          {member?.code && (
            <div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{t("Mã hội viên", "Member ID")}</div>
              <div className="tabular-nums" style={{ fontSize: 14, fontWeight: 600 }}>
                {member.code}
              </div>
            </div>
          )}
          {member?.joinedAt && (
            <div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{t("Ngày tham gia", "Joined on")}</div>
              <div className="tabular-nums" style={{ fontSize: 14, fontWeight: 600 }}>
                {member.joinedAt}
              </div>
            </div>
          )}
          {user?.role === "MEMBER" && (
            <div>
              <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{t("PT phụ trách", "Assigned Coach")}</div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>
                {member?.trainerName ?? t("Chưa phân công", "Unassigned")}
              </div>
            </div>
          )}
        </div>
      </section>

      <div style={{ marginBottom: 20 }}>
        <SegmentedTabs
          active={tab}
          onChange={setTab}
          tabs={
            user?.role === "MEMBER"
              ? [
                  { key: "INFO", label: isEn ? "Personal Info" : "Thông tin cá nhân" },
                  { key: "BODY", label: isEn ? "Body & Goals" : "Thể trạng & Mục tiêu" },
                  { key: "SCHEDULE", label: isEn ? "Schedule & Plan" : "Lịch tập & Giáo án" },
                  { key: "SECURITY", label: isEn ? "Security" : "Bảo mật" },
                ]
              : [
                  { key: "INFO", label: isEn ? "Personal Info" : "Thông tin cá nhân" },
                  { key: "SECURITY", label: isEn ? "Security" : "Bảo mật" },
                ]
          }
        />
      </div>

      {loading ? (
        <div className="gymai-card" style={{ padding: 20 }}>
          {t("Đang tải hồ sơ...", "Loading profile...")}
        </div>
      ) : tab === "INFO" ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 20, alignItems: "start" }}>
          <form
            onSubmit={handleSaveAccount}
            className="gymai-card"
            style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
          >
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>{t("Thông tin tài khoản", "Account Information")}</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
                <span style={{ fontWeight: 500 }}>{t("Họ và tên", "Full name")}</span>
                <input
                  type="text"
                  className="gymai-input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
                <span style={{ fontWeight: 500 }}>{t("Số điện thoại", "Phone number")}</span>
                <input
                  type="tel"
                  className="gymai-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0912345678"
                />
              </label>
            </div>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
              <span style={{ fontWeight: 500 }}>{t("Email đăng nhập", "Sign-in email")}</span>
              <input type="email" className="gymai-input" value={user?.email ?? ""} disabled />
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <Button type="submit" variant="primary" loading={saving}>
                {t("Lưu thông tin", "Save info")}
              </Button>
            </div>
          </form>

          <MemberProfileCard
            fullName={fullName}
            email={user?.email ?? ""}
            role={shellRole}
            phone={phone}
            memberCode={member?.code}
            trainerName={member?.trainerName ?? undefined}
            heightCm={heightCm}
            goal={goal}
          />
        </div>
      ) : tab === "BODY" && user?.role === "MEMBER" ? (
        <form
          onSubmit={handleSaveBody}
          className="gymai-card"
          style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
        >
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>{t("Thể trạng & Mục tiêu tập luyện", "Body Metrics & Training Goals")}</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16 }}>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
              <span style={{ fontWeight: 500 }}>{t("Ngày sinh", "Date of birth")}</span>
              <input
                type="date"
                className="gymai-input"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
              <span style={{ fontWeight: 500 }}>{t("Giới tính", "Gender")}</span>
              <select
                className="gymai-select"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
              >
                <option value="">{t("Chọn giới tính", "Select gender")}</option>
                <option value="MALE">{t("Nam", "Male")}</option>
                <option value="FEMALE">{t("Nữ", "Female")}</option>
                <option value="OTHER">{t("Khác", "Other")}</option>
              </select>
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
              <span style={{ fontWeight: 500 }}>{t("Chiều cao (cm)", "Height (cm)")}</span>
              <input
                type="number"
                min={50}
                max={280}
                step={1}
                className="gymai-input"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder="170"
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
              <span style={{ fontWeight: 500 }}>{t("Cân nặng (kg)", "Weight (kg)")}</span>
              <input
                type="number"
                min={20}
                max={400}
                step={0.1}
                className="gymai-input"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="65"
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
              <span style={{ fontWeight: 500 }}>{t("Tỷ lệ mỡ (%)", "Body fat (%)")}</span>
              <input
                type="number"
                min={1}
                max={80}
                step={0.1}
                className="gymai-input"
                value={bodyFatPct}
                onChange={(e) => setBodyFatPct(e.target.value)}
                placeholder="18"
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
              <span style={{ fontWeight: 500 }}>{t("Mục tiêu", "Goals")}</span>
              <input
                type="text"
                className="gymai-input"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder={t("Tăng cơ, cải thiện kỹ thuật Squat", "Build muscle, improve Squat technique")}
              />
            </label>
          </div>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
            <span style={{ fontWeight: 500 }}>{t("Địa chỉ", "Address")}</span>
            <input
              type="text"
              className="gymai-input"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={t("Quận / Huyện, Tỉnh / Thành phố", "District, City")}
            />
          </label>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <Button type="submit" variant="primary" loading={saving}>
              {t("Lưu thể trạng", "Save body profile")}
            </Button>
          </div>
        </form>
      ) : tab === "SCHEDULE" && user?.role === "MEMBER" ? (
        <div className="gf-two-col">
          <MemberPreferredHoursCard />
          <MemberPlanSwitchCard />
        </div>
      ) : (
        <form
          onSubmit={handleChangePassword}
          className="gymai-card"
          style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16, maxWidth: 520 }}
        >
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>{t("Đổi mật khẩu", "Change Password")}</h3>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
            <span style={{ fontWeight: 500 }}>{t("Mật khẩu hiện tại", "Current password")}</span>
            <input
              type="password"
              className="gymai-input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
            <span style={{ fontWeight: 500 }}>{t("Mật khẩu mới", "New password")}</span>
            <input
              type="password"
              className="gymai-input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </label>
          {newPassword && (
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              {[1, 2, 3, 4, 5].map((idx) => (
                <span
                  key={idx}
                  style={{
                    flex: 1,
                    height: 4,
                    borderRadius: 2,
                    background:
                      idx <= pwScore
                        ? pwScore >= 4
                          ? "var(--status-success)"
                          : "var(--brand-orange)"
                        : "var(--border-subtle)",
                  }}
                />
              ))}
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                {pwScore >= 4 ? t("Mạnh", "Strong") : pwScore >= 3 ? t("Khá", "Fair") : t("Yếu", "Weak")}
              </span>
            </div>
          )}
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14 }}>
            <span style={{ fontWeight: 500 }}>{t("Nhập lại mật khẩu mới", "Confirm new password")}</span>
            <input
              type="password"
              className="gymai-input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </label>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <Button type="submit" variant="primary" loading={saving}>
              {t("Cập nhật mật khẩu", "Update password")}
            </Button>
          </div>
        </form>
      )}
    </AppShell>);
}
