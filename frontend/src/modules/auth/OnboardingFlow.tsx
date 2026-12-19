import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { LanguageToggle, useLocale } from "../../shared/i18n/LocaleContext";
import { LogoWordmark } from "../../shared/components/LogoWordmark";
import { ThemeToggle } from "../../shared/components/ThemeToggle";
import { useAuth } from "./AuthContext";
import { authApi } from "./authApi";

export type OnboardingGoal = "STRENGTH" | "TECHNIQUE" | "ONE_RM";
export type ExperienceLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

interface OnboardingLocationState {
  registeredEmail?: string;
  justRegistered?: boolean;
}

const ONBOARDING_PREFS_KEY = "gymai.onboarding.prefs.v1";

export function OnboardingFlow() {
  const { t } = useLocale();
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, refreshMe } = useAuth();
  const state = (location.state as OnboardingLocationState | null) ?? null;

  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [goal, setGoal] = useState<OnboardingGoal>("TECHNIQUE");
  const [heightCm, setHeightCm] = useState<string>(user?.heightCm ? String(user.heightCm) : "172");
  const [weightKg, setWeightKg] = useState<string>(user?.weightKg ? String(user.weightKg) : "68");
  const [experience, setExperience] = useState<ExperienceLevel>("BEGINNER");
  const [saving, setSaving] = useState(false);

  const progressPct = ((step + 1) / 3) * 100;

  const saveGoalAndContinue = () => {
    try {
      window.localStorage.setItem(ONBOARDING_PREFS_KEY, JSON.stringify({ goal, experience }));
    } catch {
      // ignore storage restrictions
    }
    setStep(1);
  };

  const handleSaveMetrics = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      window.localStorage.setItem(ONBOARDING_PREFS_KEY, JSON.stringify({ goal, experience }));
      const h = Number(heightCm);
      const w = Number(weightKg);
      if (user && Number.isFinite(h) && Number.isFinite(w) && h > 100 && w > 25) {
        await authApi.updateMe({ heightCm: h, weightKg: w });
        await refreshMe();
      }
    } catch {
      // Non-blocking: user can still complete onboarding and update profile later
    } finally {
      setSaving(false);
      setStep(2);
    }
  };

  const handleFinish = () => {
    if (user) {
      navigate("/app/logs", { replace: true });
      return;
    }
    navigate("/login", {
      replace: true,
      state: { registeredEmail: state?.registeredEmail },
    });
  };

  const goals: Array<{ id: OnboardingGoal; titleVi: string; titleEn: string; descVi: string; descEn: string }> = [
    {
      id: "TECHNIQUE",
      titleVi: "Chỉnh kỹ thuật Big-3",
      titleEn: "Refine Big-3 Technique",
      descVi: "Soi độ sâu Squat, đường đòn Bench & lưng dưới Deadlift.",
      descEn: "Audit Squat depth, Bench bar path & Deadlift lumbar alignment.",
    },
    {
      id: "STRENGTH",
      titleVi: "Tăng sức mạnh ổn định",
      titleEn: "Build Consistent Strength",
      descVi: "Ghi nhật ký 1 câu tiếng Việt & nhận nhắc tải hợp lý.",
      descEn: "Log workouts in natural language & receive smart load cues.",
    },
    {
      id: "ONE_RM",
      titleVi: "Theo dõi chỉ số 1RM",
      titleEn: "Track Epley 1RM",
      descVi: "Biểu đồ tiến độ Epley theo tuần & đồng bộ nhận xét từ PT.",
      descEn: "Weekly Epley 1RM trends paired with coach feedback.",
    },
  ];

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        background: "var(--bg-canvas)",
        color: "var(--ink-primary)",
      }}
    >
      <header
        className="w-full border-b px-6 py-4 flex items-center justify-between gap-4"
        style={{
          background: "var(--bg-header)",
          borderColor: "var(--border-hairline)",
        }}
      >
        <Link to="/" aria-label="GymAI Home">
          <LogoWordmark size="md" />
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <LanguageToggle />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10">
        <div className="w-full max-w-xl flex flex-col gap-5">
          {/* Duolingo-style thin top spring progress bar */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="tabular-nums" style={{ color: "var(--brand-pine)" }}>
                {t(`Bước ${step + 1} / 3`, `Step ${step + 1} of 3`)}
              </span>
              {step < 2 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s === 0 ? 1 : 2))}
                  className="text-xs font-medium cursor-pointer"
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "var(--ink-muted)",
                    padding: "4px 6px",
                  }}
                >
                  {t("Bỏ qua →", "Skip →")}
                </button>
              )}
            </div>
            <div
              className="w-full h-1.5 rounded-full overflow-hidden"
              style={{ background: "var(--bg-subtle)" }}
              role="progressbar"
              aria-valuenow={Math.round(progressPct)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t("Tiến độ thiết lập tài khoản", "Onboarding progress")}
            >
              <motion.div
                className="h-full rounded-full"
                style={{ background: "var(--brand-pine)" }}
                initial={false}
                animate={{ width: `${progressPct}%` }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { duration: 0.32, ease: [0.34, 1.56, 0.64, 1] }
                }
              />
            </div>
          </div>

          <section
            className="rounded-2xl border p-6 sm:p-8 flex flex-col gap-5"
            style={{
              background: "var(--bg-surface)",
              borderColor: "var(--border-hairline)",
            }}
          >
            {step === 0 && (
              <>
                <div>
                  <h1 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 600, letterSpacing: "-0.02em" }}>
                    {t("Mục tiêu tập luyện chính của bạn?", "What is your main training focus?")}
                  </h1>
                  <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.55, color: "var(--ink-secondary)" }}>
                    {t(
                      "GymAI sẽ ưu tiên hiển thị chỉ số khớp và gợi ý phù hợp với mục tiêu bạn chọn.",
                      "GymAI prioritizes joint metrics and coaching cues tailored to your focus."
                    )}
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  {goals.map((g) => {
                    const selected = goal === g.id;
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setGoal(g.id)}
                        aria-pressed={selected}
                        className="w-full text-left rounded-xl border p-4 cursor-pointer flex items-start justify-between gap-3"
                        style={{
                          minHeight: 44,
                          background: selected ? "var(--brand-pine-soft)" : "var(--bg-canvas)",
                          borderColor: selected ? "var(--brand-pine)" : "var(--border-hairline)",
                          transition: "border-color var(--ease-ui), background-color var(--ease-ui)",
                        }}
                      >
                        <div>
                          <div style={{ fontSize: 15, fontWeight: 600, color: "var(--ink-primary)" }}>
                            {t(g.titleVi, g.titleEn)}
                          </div>
                          <div style={{ fontSize: 13.5, color: "var(--ink-secondary)", marginTop: 4 }}>
                            {t(g.descVi, g.descEn)}
                          </div>
                        </div>
                        <span
                          className="shrink-0 inline-flex items-center justify-center rounded-full border text-xs font-semibold"
                          style={{
                            width: 22,
                            height: 22,
                            borderColor: selected ? "var(--brand-pine)" : "var(--border-strong)",
                            background: selected ? "var(--brand-pine)" : "transparent",
                            color: selected ? "#FFFFFF" : "transparent",
                          }}
                          aria-hidden="true"
                        >
                          ✓
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  data-volt-btn="true"
                  onClick={saveGoalAndContinue}
                  className="w-full rounded-xl text-sm font-medium cursor-pointer"
                  style={{
                    height: 46,
                    background: "var(--btn-primary)",
                    color: "var(--btn-primary-ink)",
                    border: "none",
                  }}
                >
                  {t("Tiếp tục →", "Continue →")}
                </button>
              </>
            )}

            {step === 1 && (
              <form onSubmit={handleSaveMetrics} className="flex flex-col gap-5">
                <div>
                  <h1 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 600, letterSpacing: "-0.02em" }}>
                    {t("Chỉ số cơ thể cơ bản", "Basic Body Profile")}
                  </h1>
                  <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.55, color: "var(--ink-secondary)" }}>
                    {t(
                      "Dùng để tính BMI chuẩn châu Á và ước tính calo MET chuẩn xác hơn.",
                      "Used to compute Asian WHO BMI and personalized MET calorie estimates."
                    )}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="gymai-field">
                    <label className="gymai-label" htmlFor="onb-height">
                      {t("Chiều cao (cm)", "Height (cm)")}
                    </label>
                    <input
                      id="onb-height"
                      type="number"
                      min={120}
                      max={230}
                      className="gymai-input tabular-nums"
                      value={heightCm}
                      onChange={(e) => setHeightCm(e.target.value)}
                    />
                  </div>
                  <div className="gymai-field">
                    <label className="gymai-label" htmlFor="onb-weight">
                      {t("Cân nặng (kg)", "Weight (kg)")}
                    </label>
                    <input
                      id="onb-weight"
                      type="number"
                      min={30}
                      max={220}
                      step={0.5}
                      className="gymai-input tabular-nums"
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                    />
                  </div>
                </div>

                <div className="gymai-field">
                  <span className="gymai-label">{t("Kinh nghiệm tập tạ", "Lifting experience")}</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "BEGINNER", vi: "Mới tập", en: "Beginner" },
                        { id: "INTERMEDIATE", vi: "Trung cấp", en: "Intermediate" },
                        { id: "ADVANCED", vi: "Nâng cao", en: "Advanced" },
                      ] as const
                    ).map((lv) => {
                      const active = experience === lv.id;
                      return (
                        <button
                          key={lv.id}
                          type="button"
                          onClick={() => setExperience(lv.id)}
                          aria-pressed={active}
                          className="rounded-xl border px-3 py-2.5 text-xs font-medium cursor-pointer"
                          style={{
                            minHeight: 44,
                            background: active ? "var(--brand-pine-soft)" : "var(--bg-canvas)",
                            borderColor: active ? "var(--brand-pine)" : "var(--border-hairline)",
                            color: "var(--ink-primary)",
                          }}
                        >
                          {t(lv.vi, lv.en)}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(0)}
                    className="rounded-xl border px-4 text-sm font-medium cursor-pointer"
                    style={{
                      height: 46,
                      background: "var(--bg-surface)",
                      borderColor: "var(--border-strong)",
                      color: "var(--ink-primary)",
                    }}
                  >
                    {t("← Quay lại", "← Back")}
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    data-volt-btn="true"
                    className="flex-1 rounded-xl text-sm font-medium cursor-pointer"
                    style={{
                      height: 46,
                      background: "var(--btn-primary)",
                      color: "var(--btn-primary-ink)",
                      border: "none",
                    }}
                  >
                    {saving ? t("Đang lưu...", "Saving...") : t("Tiếp tục →", "Continue →")}
                  </button>
                </div>
              </form>
            )}

            {step === 2 && (
              <>
                <div>
                  <h1 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 600, letterSpacing: "-0.02em" }}>
                    {t("Đặt máy chuẩn & Bảo mật tuyệt đối", "Camera Setup & Local Privacy")}
                  </h1>
                  <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.55, color: "var(--ink-secondary)" }}>
                    {t(
                      "Ảnh và video tập luyện được MediaPipe xử lý 100% trực tiếp trên trình duyệt — không tải video gốc lên máy chủ.",
                      "All pose landmarks are extracted locally in your browser via MediaPipe — raw video never leaves your device."
                    )}
                  </p>
                </div>

                <div
                  className="rounded-xl border p-4 flex flex-col gap-3"
                  style={{
                    background: "var(--bg-canvas)",
                    borderColor: "var(--border-hairline)",
                  }}
                >
                  <svg
                    viewBox="0 0 360 110"
                    className="w-full h-28"
                    aria-hidden="true"
                  >
                    <line x1="20" y1="92" x2="340" y2="92" stroke="var(--border-strong)" strokeWidth="1.5" />
                    {/* Tripod / Phone */}
                    <rect x="44" y="42" width="16" height="24" rx="3" fill="var(--ink-primary)" />
                    <line x1="52" y1="66" x2="42" y2="92" stroke="var(--ink-primary)" strokeWidth="2" />
                    <line x1="52" y1="66" x2="62" y2="92" stroke="var(--ink-primary)" strokeWidth="2" />
                    <polygon points="60,50 220,24 220,86" fill="var(--brand-pine)" opacity="0.14" />
                    {/* Lifter silhouette */}
                    <circle cx="240" cy="28" r="8" fill="none" stroke="var(--brand-pine)" strokeWidth="2.2" />
                    <line x1="240" y1="36" x2="240" y2="62" stroke="var(--brand-pine)" strokeWidth="2.2" />
                    <line x1="228" y1="46" x2="252" y2="46" stroke="var(--brand-pine)" strokeWidth="2.2" />
                    <line x1="240" y1="62" x2="230" y2="92" stroke="var(--brand-pine)" strokeWidth="2.2" />
                    <line x1="240" y1="62" x2="250" y2="92" stroke="var(--brand-pine)" strokeWidth="2.2" />
                    <text x="115" y="106" fontSize="10.5" fill="var(--ink-secondary)">
                      {t("Ngang hông · Cách 2m · Góc Chính diện hoặc Nghiêng 90°", "Hip height · 2m away · Front or 90° Side")}
                    </text>
                  </svg>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="rounded-lg border px-2 py-2" style={{ background: "var(--bg-surface)", borderColor: "var(--border-hairline)" }}>
                      <div style={{ fontWeight: 600 }}>Squat</div>
                      <div style={{ color: "var(--ink-muted)", marginTop: 2 }}>FRONT / SIDE</div>
                    </div>
                    <div className="rounded-lg border px-2 py-2" style={{ background: "var(--bg-surface)", borderColor: "var(--border-hairline)" }}>
                      <div style={{ fontWeight: 600 }}>Bench Press</div>
                      <div style={{ color: "var(--ink-muted)", marginTop: 2 }}>SIDE / 45°</div>
                    </div>
                    <div className="rounded-lg border px-2 py-2" style={{ background: "var(--bg-surface)", borderColor: "var(--border-hairline)" }}>
                      <div style={{ fontWeight: 600 }}>Deadlift</div>
                      <div style={{ color: "var(--ink-muted)", marginTop: 2 }}>SIDE 90°</div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="rounded-xl border px-4 text-sm font-medium cursor-pointer"
                    style={{
                      height: 46,
                      background: "var(--bg-surface)",
                      borderColor: "var(--border-strong)",
                      color: "var(--ink-primary)",
                    }}
                  >
                    {t("← Quay lại", "← Back")}
                  </button>
                  <button
                    type="button"
                    data-volt-btn="true"
                    onClick={handleFinish}
                    className="flex-1 rounded-xl text-sm font-medium cursor-pointer"
                    style={{
                      height: 46,
                      background: "var(--btn-primary)",
                      color: "var(--btn-primary-ink)",
                      border: "none",
                    }}
                  >
                    {user
                      ? t("Vào không gian tập →", "Enter Workspace →")
                      : t("Hoàn tất & Đăng nhập →", "Finish & Sign in →")}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
