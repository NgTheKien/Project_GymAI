import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import type { UserRole } from "../../modules/auth/authApi";
import { useAuth } from "../../modules/auth/AuthContext";
import { LanguageToggle, useLocale, type Locale } from "../i18n/LocaleContext";
import { Button } from "./Button";
import { CommandPalette } from "./CommandPalette";
import { LogoWordmark } from "./LogoWordmark";
import { ThemeToggle } from "./ThemeToggle";

type NavIconName =
  | "home"
  | "logs"
  | "atlas"
  | "progress"
  | "body"
  | "posture"
  | "video"
  | "alerts"
  | "community"
  | "profile"
  | "dashboard"
  | "members"
  | "reviews"
  | "labels"
  | "users"
  | "assign"
  | "kb";

interface NavItem {
  labelVi: string;
  labelEn: string;
  shortVi: string;
  shortEn: string;
  to: string;
  icon: NavIconName;
}

interface NavGroup {
  groupVi: string;
  groupEn: string;
  items: NavItem[];
}

function NavIcon({ name }: { name: NavIconName }) {
  const common = {
    width: 16,
    height: 16,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    className: "gf-nav-icon",
  };

  switch (name) {
    case "home":
      return <svg {...common}><path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1z" /></svg>;
    case "logs":
      return <svg {...common}><path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11" /></svg>;
    case "atlas":
      return <svg {...common}><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>;
    case "progress":
      return <svg {...common}><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></svg>;
    case "body":
      return <svg {...common}><circle cx="12" cy="5" r="2.5" /><path d="M12 8v7m-4-4h8m-5 4-2 6m4-6 2 6" /></svg>;
    case "posture":
      return <svg {...common}><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="12" cy="9" r="2" /><path d="M8 17c1-2.5 7-2.5 8 0" /></svg>;
    case "video":
      return <svg {...common}><rect x="3" y="6" width="14" height="12" rx="2" /><path d="m17 10 4-2v8l-4-2z" /></svg>;
    case "alerts":
      return <svg {...common}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M10.3 21a2 2 0 0 0 3.4 0" /></svg>;
    case "community":
      return <svg {...common}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>;
    case "profile":
      return <svg {...common}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 14.5-4 16 0" /></svg>;
    case "dashboard":
      return <svg {...common}><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>;
    case "members":
    case "users":
      return <svg {...common}><circle cx="9" cy="8" r="3.5" /><path d="M2 20c1.2-3.5 12.8-3.5 14 0" /><circle cx="17.5" cy="9" r="2.5" /><path d="M18 14.5c2 .5 3.5 2 4 4.5" /></svg>;
    case "reviews":
      return <svg {...common}><path d="M9 11l3 3 8-8" /><path d="M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>;
    case "labels":
      return <svg {...common}><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z" /><circle cx="7" cy="7" r="1.2" /></svg>;
    case "assign":
      return <svg {...common}><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" /></svg>;
    case "kb":
      return <svg {...common}><path d="M12 2 2 7l10 5 10-5-10-5z" /><path d="m2 17 10 5 10-5M2 12l10 5 10-5" /></svg>;
  }
}

const ROLE_NAV_GROUPS: Record<UserRole, NavGroup[]> = {
  MEMBER: [
    {
      groupVi: "Tập luyện",
      groupEn: "Training",
      items: [
        { labelVi: "Trang chủ", labelEn: "Home", shortVi: "Trang chủ", shortEn: "Home", to: "/", icon: "home" },
        { labelVi: "Nhật ký tập", labelEn: "Workouts", shortVi: "Tập luyện", shortEn: "Workouts", to: "/app/logs", icon: "logs" },
        { labelVi: "Kho bài tập", labelEn: "Exercises", shortVi: "Bài tập", shortEn: "Exercises", to: "/atlas", icon: "atlas" },
        { labelVi: "Tiến độ 1RM", labelEn: "Progress", shortVi: "Tiến độ", shortEn: "Progress", to: "/app/progress", icon: "progress" },
        { labelVi: "Chỉ số cơ thể", labelEn: "Body Metrics", shortVi: "Cơ thể", shortEn: "Body", to: "/member/body", icon: "body" },
      ],
    },
    {
      groupVi: "Phân tích AI",
      groupEn: "AI Biomechanics",
      items: [
        { labelVi: "Đánh giá tư thế", labelEn: "Posture Check", shortVi: "Tư thế", shortEn: "Posture", to: "/member/posture", icon: "posture" },
        { labelVi: "Phân tích video", labelEn: "Video Analysis", shortVi: "Video", shortEn: "Video", to: "/member/video", icon: "video" },
        { labelVi: "Cảnh báo tập luyện", labelEn: "Training Alerts", shortVi: "Cảnh báo", shortEn: "Alerts", to: "/app/alerts", icon: "alerts" },
      ],
    },
    {
      groupVi: "Kết nối & Cá nhân",
      groupEn: "Community & Account",
      items: [
        { labelVi: "Cộng đồng", labelEn: "Community", shortVi: "Cộng đồng", shortEn: "Community", to: "/app/community", icon: "community" },
        { labelVi: "Hồ sơ cá nhân", labelEn: "My Profile", shortVi: "Hồ sơ", shortEn: "Profile", to: "/member/profile", icon: "profile" },
      ],
    },
  ],
  TRAINER: [
    {
      groupVi: "Huấn luyện",
      groupEn: "Coaching",
      items: [
        { labelVi: "Tổng quan", labelEn: "Overview", shortVi: "Tổng quan", shortEn: "Overview", to: "/pt/dashboard", icon: "dashboard" },
        { labelVi: "Hội viên phụ trách", labelEn: "Members", shortVi: "Hội viên", shortEn: "Members", to: "/pt/members", icon: "members" },
        { labelVi: "Duyệt kỹ thuật", labelEn: "Reviews", shortVi: "Duyệt bài", shortEn: "Reviews", to: "/pt/reviews", icon: "reviews" },
      ],
    },
    {
      groupVi: "Đánh giá AI",
      groupEn: "AI Evaluation",
      items: [
        { labelVi: "Gắn nhãn ẩn danh", labelEn: "Blind Labeling", shortVi: "Gắn nhãn", shortEn: "Labels", to: "/pt/labels", icon: "labels" },
      ],
    },
    {
      groupVi: "Kết nối & Cá nhân",
      groupEn: "Community & Account",
      items: [
        { labelVi: "Cộng đồng", labelEn: "Community", shortVi: "Cộng đồng", shortEn: "Community", to: "/app/community", icon: "community" },
        { labelVi: "Hồ sơ cá nhân", labelEn: "My Profile", shortVi: "Hồ sơ", shortEn: "Profile", to: "/member/profile", icon: "profile" },
      ],
    },
  ],
  ADMIN: [
    {
      groupVi: "Hệ thống & AI",
      groupEn: "System & AI",
      items: [
        { labelVi: "Tổng quan hệ thống", labelEn: "Overview", shortVi: "Tổng quan", shortEn: "Overview", to: "/admin/dashboard", icon: "dashboard" },
        { labelVi: "Kho kiến thức KB", labelEn: "KB Rules CMS", shortVi: "Kho KB", shortEn: "KB CMS", to: "/admin/kb", icon: "kb" },
      ],
    },
    {
      groupVi: "Quản trị",
      groupEn: "Governance",
      items: [
        { labelVi: "Quản lý tài khoản", labelEn: "Users", shortVi: "Tài khoản", shortEn: "Users", to: "/admin/users", icon: "users" },
        { labelVi: "Phân công PT", labelEn: "PT Assignment", shortVi: "Phân công", shortEn: "Assign", to: "/admin/assignments", icon: "assign" },
      ],
    },
    {
      groupVi: "Kết nối & Cá nhân",
      groupEn: "Community & Account",
      items: [
        { labelVi: "Cộng đồng", labelEn: "Community", shortVi: "Cộng đồng", shortEn: "Community", to: "/app/community", icon: "community" },
        { labelVi: "Hồ sơ cá nhân", labelEn: "My Profile", shortVi: "Hồ sơ", shortEn: "Profile", to: "/member/profile", icon: "profile" },
      ],
    },
  ],
};

const ROLE_LABEL: Record<UserRole, Record<Locale, string>> = {
  MEMBER: { vi: "Hội viên", en: "Member" },
  TRAINER: { vi: "Huấn luyện viên", en: "Trainer" },
  ADMIN: { vi: "Quản trị viên", en: "Admin" },
};

export interface AppShellProps {
  role: UserRole;
  title?: string;
  subtitle?: string;
  headerActions?: ReactNode;
  children: ReactNode;
}

export function AppShell({ role, title, subtitle, headerActions, children }: AppShellProps) {
  const { user, logout } = useAuth();
  const { locale } = useLocale();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cmdkOpen, setCmdkOpen] = useState(false);

  const groups = ROLE_NAV_GROUPS[role];
  const flatItems = groups.flatMap((g) => g.items);
  const mobileItems = flatItems.slice(0, 4);
  const currentRole = user?.role ?? role;

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  return (
    <div>
      <div className="gymai-mobile-bar" aria-hidden={drawerOpen || undefined}>
        <Link to="/">
          <LogoWordmark size="sm" />
        </Link>
        <div className="gf-inline-row" style={{ gap: 6 }}>
          <ThemeToggle />
          <LanguageToggle />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-label={locale === "en" ? "Toggle navigation menu" : "Mở menu điều hướng"}
          >
            Menu
          </Button>
        </div>
      </div>

      {drawerOpen && (
        <div
          className="gymai-shell__backdrop"
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="gymai-shell">
        <aside
          className={`gymai-sidebar gf-sidebar ${drawerOpen ? "gymai-sidebar--open" : ""}`}
          aria-label={locale === "en" ? "Main navigation" : "Điều hướng chính"}
        >
          <div className="gf-sidebar__top">
            <div className="gf-sidebar__brand">
              <Link to="/" onClick={() => setDrawerOpen(false)}>
                <LogoWordmark size="sm" />
              </Link>
              <div className="gf-sidebar__tools">
                <ThemeToggle />
                <LanguageToggle />
                {drawerOpen && (
                  <button
                    type="button"
                    className="gymai-sidebar__close"
                    onClick={() => setDrawerOpen(false)}
                    aria-label={locale === "en" ? "Close menu" : "Đóng menu"}
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            <button
              type="button"
              className="gymai-sidebar__cmdk-btn gf-sidebar__cmdk"
              onClick={() => {
                setDrawerOpen(false);
                setCmdkOpen(true);
              }}
              aria-label={locale === "en" ? "Quick Search" : "Tìm nhanh"}
            >
              <span>{locale === "en" ? "Quick Search" : "Tìm nhanh"}</span>
              <kbd className="gymai-sidebar__cmdk-kbd">⌘K</kbd>
            </button>

            <nav className="gf-sidebar__nav">
              {groups.map((group) => (
                <div key={group.groupEn} className="gf-nav-group">
                  <div className="gf-nav-group__label">
                    {locale === "en" ? group.groupEn : group.groupVi}
                  </div>
                  <div className="gf-nav-group__list">
                    {group.items.map((item) => {
                      const active = location.pathname === item.to;
                      const text = locale === "en" ? item.labelEn : item.labelVi;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setDrawerOpen(false)}
                          className={`gf-nav-item ${active ? "is-active" : ""}`}
                          aria-current={active ? "page" : undefined}
                        >
                          <NavIcon name={item.icon} />
                          <span>{text}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </div>

          <div className="gymai-profile-box gf-sidebar__footer">
            <div>
              <div className="gymai-profile-box__name">
                {user?.fullName ?? (locale === "en" ? "GymAI Account" : "Tài khoản GymAI")}
              </div>
              <div className="gymai-profile-box__role">
                {ROLE_LABEL[currentRole][locale]}
              </div>
            </div>
            <Button variant="ghost" size="sm" fullWidth onClick={handleLogout}>
              {locale === "en" ? "Log out" : "Đăng xuất"}
            </Button>
          </div>
        </aside>

        <main className="gymai-shell__main">
          {(title || subtitle || headerActions) && (
            <header className="gf-page-header">
              <div>
                {title && <h1 className="gf-page-header__title">{title}</h1>}
                {subtitle && <p className="gf-page-header__sub">{subtitle}</p>}
              </div>
              {headerActions && <div className="gf-inline-row">{headerActions}</div>}
            </header>
          )}
          {children}
        </main>
      </div>

      <nav
        className="gymai-bottom-nav"
        aria-label={locale === "en" ? "Mobile bottom navigation" : "Điều hướng nhanh di động"}
      >
        {mobileItems.map((item) => {
          const active = location.pathname === item.to;
          const shortText = locale === "en" ? item.shortEn : item.shortVi;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`gymai-bottom-nav__item ${active ? "gymai-bottom-nav__item--active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <NavIcon name={item.icon} />
              <span>{shortText}</span>
            </Link>
          );
        })}
      </nav>
      <CommandPalette
        open={cmdkOpen}
        onOpenChange={setCmdkOpen}
        role={currentRole}
        onNavigate={(path) => {
          setDrawerOpen(false);
          navigate(path);
        }}
        onLogout={handleLogout}
      />
    </div>
  );
}
