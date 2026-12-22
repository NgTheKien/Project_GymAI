import { useState } from "react";
import { useLocation } from "react-router-dom";
import type { UserRole } from "../../modules/auth/authApi";
import { useLocale } from "../i18n/LocaleContext";

interface TopMenuLink {
  to: string;
  labelVi: string;
  labelEn: string;
  descVi: string;
  descEn: string;
}

interface TopMenuGroup {
  key: string;
  labelVi: string;
  labelEn: string;
  links: TopMenuLink[];
}

const MENU_BY_ROLE: Record<UserRole, TopMenuGroup[]> = {
  MEMBER: [
    {
      key: "training",
      labelVi: "Tập luyện",
      labelEn: "Training",
      links: [
        { to: "/app/logs", labelVi: "Nhật ký tập", labelEn: "Workout Logs", descVi: "Ghi tạ AI & đồng hồ nghỉ", descEn: "AI set parser & rest timer" },
        { to: "/atlas", labelVi: "Kho bài tập", labelEn: "Exercise Atlas", descVi: "Hướng dẫn 1.285 bài tập", descEn: "1,285 exercise guides" },
        { to: "/app/progress", labelVi: "Tiến độ 1RM", labelEn: "1RM Progress", descVi: "Biểu đồ Epley & nhịp độ", descEn: "Epley 1RM & activity" },
        { to: "/member/body", labelVi: "Chỉ số cơ thể", labelEn: "Body Metrics", descVi: "BMI châu Á & phục hồi", descEn: "Asian BMI & readiness" },
      ],
    },
    {
      key: "ai-lab",
      labelVi: "Phân tích AI",
      labelEn: "AI Lab",
      links: [
        { to: "/member/posture", labelVi: "Đánh giá tư thế", labelEn: "Posture Check", descVi: "Quét góc chính diện & nghiêng", descEn: "Front & side scan" },
        { to: "/member/video", labelVi: "Phân tích video", labelEn: "Video Analysis", descVi: "Chấm Squat / Bench / Deadlift", descEn: "3D/2D rep breakdown" },
        { to: "/app/alerts", labelVi: "Cảnh báo tập luyện", labelEn: "Training Alerts", descVi: "Quá tải, chững tạ, gián đoạn", descEn: "Overload & plateau alerts" },
      ],
    },
    {
      key: "account",
      labelVi: "Kết nối",
      labelEn: "Connect",
      links: [
        { to: "/app/community", labelVi: "Cộng đồng", labelEn: "Community", descVi: "Trao đổi kỹ thuật tập", descEn: "Training discussion" },
        { to: "/member/profile", labelVi: "Hồ sơ cá nhân", labelEn: "My Profile", descVi: "Mục tiêu, lịch tập & bảo mật", descEn: "Goals, schedule & security" },
      ],
    },
  ],
  TRAINER: [
    {
      key: "coaching",
      labelVi: "Huấn luyện",
      labelEn: "Coaching",
      links: [
        { to: "/pt/dashboard", labelVi: "Tổng quan HLV", labelEn: "PT Overview", descVi: "Radar cảnh báo hội viên", descEn: "Member adherence radar" },
        { to: "/pt/members", labelVi: "Hội viên phụ trách", labelEn: "Assigned Members", descVi: "Theo dõi hồ sơ & ghi chú", descEn: "Profiles & coaching notes" },
        { to: "/pt/reviews", labelVi: "Duyệt kỹ thuật", labelEn: "Technique Reviews", descVi: "Chấm & phản hồi video AI", descEn: "Review & revise AI clips" },
      ],
    },
    {
      key: "eval",
      labelVi: "Đánh giá AI",
      labelEn: "AI Eval",
      links: [
        { to: "/pt/labels", labelVi: "Gắn nhãn ẩn danh", labelEn: "Blind Labeling", descVi: "Đo độ đồng thuận PT", descEn: "Inter-rater consensus" },
      ],
    },
    {
      key: "account",
      labelVi: "Tài khoản",
      labelEn: "Account",
      links: [
        { to: "/app/community", labelVi: "Cộng đồng", labelEn: "Community", descVi: "Trao đổi chuyên môn", descEn: "Coaching community" },
        { to: "/member/profile", labelVi: "Hồ sơ cá nhân", labelEn: "My Profile", descVi: "Thông tin & bảo mật", descEn: "Account & security" },
      ],
    },
  ],
  ADMIN: [
    {
      key: "system",
      labelVi: "Hệ thống & AI",
      labelEn: "System & AI",
      links: [
        { to: "/admin/dashboard", labelVi: "Tổng quan hệ thống", labelEn: "System Overview", descVi: "AI Telemetry & Audit Log", descEn: "AI telemetry & audit log" },
        { to: "/admin/kb", labelVi: "Kho kiến thức KB", labelEn: "KB Rules CMS", descVi: "Ngưỡng góc khớp & lỗi", descEn: "Joint thresholds & rules" },
      ],
    },
    {
      key: "governance",
      labelVi: "Quản trị",
      labelEn: "Governance",
      links: [
        { to: "/admin/users", labelVi: "Quản lý tài khoản", labelEn: "Users", descVi: "Khóa / mở quyền truy cập", descEn: "Manage accounts & status" },
        { to: "/admin/assignments", labelVi: "Phân công PT", labelEn: "PT Assignment", descVi: "Ghép hội viên cho HLV", descEn: "Assign members to PTs" },
      ],
    },
    {
      key: "account",
      labelVi: "Tài khoản",
      labelEn: "Account",
      links: [
        { to: "/app/community", labelVi: "Cộng đồng", labelEn: "Community", descVi: "Diễn đàn hệ thống", descEn: "System community" },
        { to: "/member/profile", labelVi: "Hồ sơ cá nhân", labelEn: "My Profile", descVi: "Thông tin & bảo mật", descEn: "Account & security" },
      ],
    },
  ],
};

interface TopNavbarMenuProps {
  role: UserRole;
  onNavigate: (path: string) => void;
}

export function TopNavbarMenu({ role, onNavigate }: TopNavbarMenuProps) {
  const { locale, t } = useLocale();
  const isEn = locale === "en";
  const location = useLocation();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const groups = MENU_BY_ROLE[role] ?? MENU_BY_ROLE.MEMBER;

  return (
    <nav
      className="gf-topnav"
      aria-label={t("Điều hướng nhanh trên thanh công cụ", "Quick top navigation")}
      onMouseLeave={() => setOpenKey(null)}
    >
      {groups.map((group) => {
        const isOpen = openKey === group.key;
        const hasActiveChild = group.links.some((l) => location.pathname === l.to);
        return (
          <div
            key={group.key}
            className="gf-topnav__item"
            onMouseEnter={() => setOpenKey(group.key)}
          >
            <button
              type="button"
              className={`gf-topnav__trigger ${hasActiveChild ? "is-active" : ""}`}
              aria-expanded={isOpen}
              onClick={() => setOpenKey((prev) => (prev === group.key ? null : group.key))}
            >
              <span>{isEn ? group.labelEn : group.labelVi}</span>
              <span className="gf-topnav__chev" aria-hidden="true">▾</span>
            </button>

            {isOpen && (
              <div className="gf-topnav__dropdown" role="menu">
                {group.links.map((link) => {
                  const active = location.pathname === link.to;
                  return (
                    <button
                      key={link.to}
                      type="button"
                      role="menuitem"
                      className={`gf-topnav__link ${active ? "is-active" : ""}`}
                      onClick={() => {
                        setOpenKey(null);
                        onNavigate(link.to);
                      }}
                    >
                      <span className="gf-topnav__link-title">
                        {isEn ? link.labelEn : link.labelVi}
                      </span>
                      <span className="gf-topnav__link-desc">
                        {isEn ? link.descEn : link.descVi}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
