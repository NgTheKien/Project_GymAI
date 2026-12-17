import { MemberPreferredHoursCard } from "./MemberPreferredHoursCard";
import { MemberPlanSwitchCard } from "./MemberPlanSwitchCard";
import { useMemo, useState } from "react";
import { MemberGymFlowToolbar } from "./MemberGymFlowToolbar";
import {
  canRecallWithin15Minutes,
  estimateSessionMetKcal,
  evaluateMemberBodyMetrics,
  filterFutureScheduledIds,
  type MemberSectionTab,
} from "./memberGymFlowLogic";

export function MemberGymFlowWorkspace() {
  const [activeTab, setActiveTab] = useState<MemberSectionTab>("overview");
  const [lang, setLang] = useState<"vi" | "en">("vi");
  const [weightInput, setWeightInput] = useState<string>("64");
  const [heightInput, setHeightInput] = useState<string>("170");
  const [ageInput, setAgeInput] = useState<string>("25");
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "OTHER">("MALE");
  const [minutesInput, setMinutesInput] = useState<string>("45");

  const metrics = useMemo(() => {
    const w = Number(weightInput);
    const h = Number(heightInput);
    const a = Number(ageInput);
    return evaluateMemberBodyMetrics({
      weightKg: Number.isFinite(w) && w > 0 ? w : null,
      heightCm: Number.isFinite(h) && h > 0 ? h : null,
      ageYears: Number.isFinite(a) && a > 0 ? a : null,
      gender,
    });
  }, [weightInput, heightInput, ageInput, gender]);

  const kcalEst = useMemo(() => {
    const w = Number(weightInput);
    const m = Number(minutesInput);
    return estimateSessionMetKcal({
      weightKg: Number.isFinite(w) && w > 0 ? w : null,
      activeMinutes: Number.isFinite(m) && m > 0 ? m : 0,
      metValue: 5.0,
    });
  }, [weightInput, minutesInput]);

  const upcomingCount = useMemo(() => {
    const futureIso = new Date(Date.now() + 3600 * 1000 * 24).toISOString();
    return filterFutureScheduledIds([{ id: 1, startTime: futureIso, status: "SCHEDULED" }]).length;
  }, []);

  const recentMsgCanRecall = canRecallWithin15Minutes(new Date(Date.now() - 2 * 60 * 1000).toISOString());

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <MemberGymFlowToolbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        lang={lang}
        onToggleLang={setLang}
      />

      {activeTab === "overview" && (
        <div className="gf-member-grid">
          <div className="gf-member-panel">
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
              {lang === "en" ? "Weekly Cardio Target (WHO)" : "Mục tiêu vận động tuần (WHO)"}
            </span>
            <strong className="tabular-nums" style={{ fontSize: 20, fontWeight: 600 }}>
              {minutesInput || 0} / 150 {lang === "en" ? "min" : "phút"}
            </strong>
            <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
              {lang === "en" ? "Estimated MET energy" : "Calo ước tính (MET 5.0)"}:{" "}
              <strong className="tabular-nums">{kcalEst != null ? `${kcalEst} kcal` : "—"}</strong>
            </span>
          </div>

          <div className="gf-member-panel">
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
              {lang === "en" ? "Asian BMI Classification" : "Phân loại BMI Châu Á"}
            </span>
            <strong className="tabular-nums" style={{ fontSize: 20, fontWeight: 600 }}>
              {metrics.bmi != null
                ? `${metrics.bmi} · ${lang === "en" ? metrics.bmiCategoryEn : metrics.bmiCategoryVi}`
                : "—"}
            </strong>
            <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
              {lang === "en" ? "Deurenberg body fat est." : "Ước tính mỡ (Deurenberg)"}:{" "}
              <strong className="tabular-nums">
                {metrics.bodyFatEstimatePct != null ? `~${metrics.bodyFatEstimatePct}%` : "—"}
              </strong>
            </span>
          </div>
        </div>
      )}

      {activeTab === "body" && (
        <div className="gf-member-panel">
          <strong style={{ fontSize: 15, fontWeight: 600 }}>
            {lang === "en" ? "Asian BMI & Deurenberg Calculator" : "Tính nhanh BMI Châu Á & Mỡ Deurenberg"}
          </strong>
          <div className="gf-member-grid">
            <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
              <span>{lang === "en" ? "Weight (kg)" : "Cân nặng (kg)"}</span>
              <input
                className="input"
                type="number"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
              <span>{lang === "en" ? "Height (cm)" : "Chiều cao (cm)"}</span>
              <input
                className="input"
                type="number"
                value={heightInput}
                onChange={(e) => setHeightInput(e.target.value)}
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
              <span>{lang === "en" ? "Age (years)" : "Tuổi (≥ 18)"}</span>
              <input
                className="input"
                type="number"
                value={ageInput}
                onChange={(e) => setAgeInput(e.target.value)}
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }}>
              <span>{lang === "en" ? "Gender" : "Giới tính"}</span>
              <select
                className="select"
                value={gender}
                onChange={(e) => setGender(e.target.value as "MALE" | "FEMALE" | "OTHER")}
              >
                <option value="MALE">{lang === "en" ? "Male" : "Nam"}</option>
                <option value="FEMALE">{lang === "en" ? "Female" : "Nữ"}</option>
                <option value="OTHER">{lang === "en" ? "Other" : "Khác"}</option>
              </select>
            </label>
          </div>
          <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>
            BMI: <strong className="tabular-nums">{metrics.bmi ?? "—"}</strong> (
            {lang === "en" ? metrics.bmiCategoryEn : metrics.bmiCategoryVi}) ·{" "}
            {lang === "en" ? "Est. Body Fat" : "Mỡ ước tính"}:{" "}
            <strong className="tabular-nums">
              {metrics.bodyFatEstimatePct != null ? `~${metrics.bodyFatEstimatePct}%` : "—"}
            </strong>
          </div>
        </div>
      )}

      {activeTab === "plan" && (
        <div className="gf-member-panel">
          <strong style={{ fontSize: 15, fontWeight: 600 }}>
            {lang === "en" ? "Plan Switch & Session Time Rule" : "Quy tắc đổi giáo án & tính calo buổi tập"}
          </strong>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13, maxWidth: 240 }}>
            <span>{lang === "en" ? "Active workout minutes" : "Thời lượng vận động (phút)"}</span>
            <input
              className="input"
              type="number"
              value={minutesInput}
              onChange={(e) => setMinutesInput(e.target.value)}
            />
          </label>
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
            {lang === "en"
              ? `Switching plans archives the previous plan, keeps past completed sessions, and cancels ${upcomingCount} upcoming scheduled session(s).`
              : `Khi đổi giáo án, giáo án cũ chuyển sang lưu trữ, buổi đã tập được giữ nguyên và tự động hủy ${upcomingCount} buổi chưa diễn ra của giáo án cũ.`}
          </p>
        </div>
      )}

      {activeTab === "chat" && (
        <div className="gf-member-panel">
          <strong style={{ fontSize: 15, fontWeight: 600 }}>
            {lang === "en" ? "Messaging & Recall Rules" : "Quy tắc trao đổi & thu hồi tin nhắn"}
          </strong>
          <p style={{ margin: 0, fontSize: 13, color: "var(--text-secondary)" }}>
            {lang === "en"
              ? `Messages sent within 15 minutes can be recalled (${recentMsgCanRecall ? "eligible now" : "window expired"}).`
              : `Tin nhắn gửi trong vòng 15 phút có thể thu hồi (${recentMsgCanRecall ? "đang trong hạn 15 phút" : "đã hết hạn thu hồi"}).`}
          </p>
        </div>
      )}
    
      <MemberPreferredHoursCard />
      <MemberPlanSwitchCard />
    </div>
  );
}
