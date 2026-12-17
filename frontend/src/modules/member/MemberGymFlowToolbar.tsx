import type { MemberSectionTab } from "./memberGymFlowLogic";

interface MemberGymFlowToolbarProps {
  activeTab: MemberSectionTab;
  onSelectTab: (tab: MemberSectionTab) => void;
  lang: "vi" | "en";
  onToggleLang: (lang: "vi" | "en") => void;
}

const TABS: Array<{ id: MemberSectionTab; vi: string; en: string }> = [
  { id: "overview", vi: "Tổng quan nhịp tập", en: "Activity Overview" },
  { id: "body", vi: "BMI Châu Á & % Mỡ", en: "Asian BMI & Body Fat" },
  { id: "plan", vi: "Giáo án & Lịch buổi", en: "Plan & Sessions" },
  { id: "chat", vi: "Trao đổi & Quy tắc", en: "Messages & Rules" },
];

export function MemberGymFlowToolbar({
  activeTab,
  onSelectTab,
  lang,
  onToggleLang,
}: MemberGymFlowToolbarProps) {
  return (
    <div className="gf-member-toolbar" role="region" aria-label="Thanh công cụ hội viên">
      <div className="gf-member-toolbar__group" role="tablist">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`gf-member-tab ${active ? "is-active" : ""}`}
              onClick={() => onSelectTab(tab.id)}
            >
              {lang === "en" ? tab.en : tab.vi}
            </button>
          );
        })}
      </div>

      <div className="gf-member-toolbar__group" aria-label="Chuyển đổi ngôn ngữ">
        <button
          type="button"
          className={`gf-member-tab ${lang === "vi" ? "is-active" : ""}`}
          onClick={() => onToggleLang("vi")}
        >
          VI
        </button>
        <button
          type="button"
          className={`gf-member-tab ${lang === "en" ? "is-active" : ""}`}
          onClick={() => onToggleLang("en")}
        >
          EN
        </button>
      </div>
    </div>
  );
}
