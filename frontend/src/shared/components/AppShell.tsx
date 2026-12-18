import { useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import type { UserRole } from "../../modules/auth/authApi";
import { useAuth } from "../../modules/auth/AuthContext";
import { LanguageToggle, useLocale, type Locale } from "../i18n/LocaleContext";
import { Button } from "./Button";
import { CommandPalette } from "./CommandPalette";
import { LogoWordmark } from "./LogoWordmark";
import { ThemeToggle } from "./ThemeToggle";

interface NavItem {
  labelVi: string;
  labelEn: string;
  shortVi: string;
  shortEn: string;
  to: string;
}

const ROLE_NAV: Record<UserRole, NavItem[]> = {
  MEMBER: [
    { labelVi: "Trang chủ", labelEn: "Home", shortVi: "Trang chủ", shortEn: "Home", to: "/" },
    { labelVi: "Tập luyện", labelEn: "Workouts", shortVi: "Tập luyện", shortEn: "Workouts", to: "/app/logs" },
    { labelVi: "Bài tập", labelEn: "Exercises", shortVi: "Bài tập", shortEn: "Exercises", to: "/atlas" },
    { labelVi: "Tiến độ", labelEn: "Progress", shortVi: "Tiến độ", shortEn: "Progress", to: "/app/progress" },
    { labelVi: "Chỉ số cơ thể", labelEn: "Body Metrics", shortVi: "Cơ thể", shortEn: "Body", to: "/member/body" },
    { labelVi: "Đánh giá tư thế", labelEn: "Posture Check", shortVi: "Tư thế", shortEn: "Posture", to: "/member/posture" },
    { labelVi: "Phân tích video", labelEn: "Video Analysis", shortVi: "Video", shortEn: "Video", to: "/member/video" },
    { labelVi: "Cảnh báo tập luyện", labelEn: "Training Alerts", shortVi: "Cảnh báo", shortEn: "Alerts", to: "/app/alerts" },
    { labelVi: "Cộng đồng", labelEn: "Community", shortVi: "Cộng đồng", shortEn: "Community", to: "/app/community" },
    { labelVi: "Hồ sơ cá nhân", labelEn: "My Profile", shortVi: "Hồ sơ", shortEn: "Profile", to: "/member/profile" },
  ],
  TRAINER: [
    { labelVi: "Tổng quan", labelEn: "Overview", shortVi: "Tổng quan", shortEn: "Overview", to: "/pt/dashboard" },
    { labelVi: "Hội viên", labelEn: "Members", shortVi: "Hội viên", shortEn: "Members", to: "/pt/members" },
    { labelVi: "Duyệt bài tập", labelEn: "Exercise Reviews", shortVi: "Duyệt bài", shortEn: "Reviews", to: "/pt/reviews" },
    { labelVi: "Gắn nhãn", labelEn: "Labeling", shortVi: "Gắn nhãn", shortEn: "Labels", to: "/pt/labels" },
    { labelVi: "Cộng đồng", labelEn: "Community", shortVi: "Cộng đồng", shortEn: "Community", to: "/app/community" },
    { labelVi: "Hồ sơ cá nhân", labelEn: "My Profile", shortVi: "Hồ sơ", shortEn: "Profile", to: "/member/profile" },
  ],
  ADMIN: [
    { labelVi: "Tổng quan", labelEn: "Overview", shortVi: "Tổng quan", shortEn: "Overview", to: "/admin/dashboard" },
    { labelVi: "Tài khoản", labelEn: "Users", shortVi: "Tài khoản", shortEn: "Users", to: "/admin/users" },
    { labelVi: "Phân công PT", labelEn: "Coach Assignment", shortVi: "Phân công", shortEn: "Assign", to: "/admin/assignments" },
    { labelVi: "Kho kiến thức", labelEn: "Knowledge Base", shortVi: "Kho KB", shortEn: "KB CMS", to: "/admin/kb" },
    { labelVi: "Cộng đồng", labelEn: "Community", shortVi: "Cộng đồng", shortEn: "Community", to: "/app/community" },
    { labelVi: "Hồ sơ cá nhân", labelEn: "My Profile", shortVi: "Hồ sơ", shortEn: "Profile", to: "/member/profile" },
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

  const items = ROLE_NAV[role];
  const mobileItems = items.slice(0, 4);
  const currentRole = user?.role ?? role;

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div>
      <div className="gymai-mobile-bar">
        <Link to="/">
          <LogoWordmark size="sm" />
        </Link>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <ThemeToggle />
          <LanguageToggle />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-label={locale === "en" ? "Toggle navigation menu" : "Mở menu điều hướng"}
          >
            {drawerOpen ? (locale === "en" ? "Close" : "Đóng") : "Menu"}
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
          className={`gymai-sidebar ${drawerOpen ? "gymai-sidebar--open" : ""}`}
          aria-label={locale === "en" ? "Main navigation" : "Điều hướng chính"}
        >
          <div>
            <div className="gymai-sidebar__brand" style={{ gap: 6, flexWrap: "wrap" }}>
              <Link to="/" onClick={() => setDrawerOpen(false)}>
                <LogoWordmark size="md" />
              </Link>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <ThemeToggle />
                <LanguageToggle />
              </div>
            </div>

            <button
              type="button"
              className="gymai-sidebar__cmdk-btn"
              onClick={() => {
                setDrawerOpen(false);
                setCmdkOpen(true);
              }}
              aria-label={locale === "en" ? "Quick Search" : "Tìm nhanh"}
            >
              <span>{locale === "en" ? "Quick Search" : "Tìm nhanh"}</span>
              <kbd className="gymai-sidebar__cmdk-kbd">⌘K</kbd>
            </button>

            <nav className="gymai-sidebar__nav">
              {items.map((item) => {
                const active = location.pathname === item.to;
                const text = locale === "en" ? item.labelEn : item.labelVi;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={`gymai-nav-item ${active ? "gymai-nav-item--active" : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <span>{text}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="gymai-profile-box">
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
            <header
              style={{
                marginBottom: 24,
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: 16,
                flexWrap: "wrap",
              }}
            >
              <div>
                {title && (
                  <h1
                    style={{
                      margin: "0 0 8px",
                      fontSize: 28,
                      fontWeight: 600,
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {title}
                  </h1>
                )}
                {subtitle && (
                  <p
                    style={{
                      margin: 0,
                      color: "var(--text-secondary)",
                      fontSize: 15,
                      lineHeight: 1.5,
                    }}
                  >
                    {subtitle}
                  </p>
                )}
              </div>
              {headerActions && (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {headerActions}
                </div>
              )}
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
              <span className="gymai-bottom-nav__dot" aria-hidden="true" />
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
