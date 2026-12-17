import { useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import type { UserRole } from "../../modules/auth/authApi";
import { useAuth } from "../../modules/auth/AuthContext";
import { Button } from "./Button";
import { CommandPalette } from "./CommandPalette";
import { LogoWordmark } from "./LogoWordmark";
import { ThemeToggle } from "./ThemeToggle";

interface NavItem {
  label: string;
  shortLabel: string;
  to: string;
}

const ROLE_NAV: Record<UserRole, NavItem[]> = {
  MEMBER: [
    { label: "Trang chủ", shortLabel: "Trang chủ", to: "/" },
    { label: "Tập luyện", shortLabel: "Tập luyện", to: "/app/logs" },
    { label: "Bài tập", shortLabel: "Bài tập", to: "/atlas" },
    { label: "Tiến độ", shortLabel: "Tiến độ", to: "/app/progress" },
    { label: "Đánh giá tư thế", shortLabel: "Tư thế", to: "/member/posture" },
    { label: "Phân tích video", shortLabel: "Video", to: "/member/video" },
    { label: "Cảnh báo", shortLabel: "Cảnh báo", to: "/app/alerts" },
    { label: "Cộng đồng", shortLabel: "Cộng đồng", to: "/app/community" },
    { label: "Hồ sơ", shortLabel: "Hồ sơ", to: "/member/profile" },
  ],
  TRAINER: [
    { label: "Tổng quan", shortLabel: "Tổng quan", to: "/pt/dashboard" },
    { label: "Hội viên", shortLabel: "Hội viên", to: "/pt/members" },
    { label: "Duyệt bài tập", shortLabel: "Duyệt bài", to: "/pt/reviews" },
    { label: "Gắn nhãn", shortLabel: "Gắn nhãn", to: "/pt/labels" },
    { label: "Cộng đồng", shortLabel: "Cộng đồng", to: "/app/community" },
    { label: "Hồ sơ", shortLabel: "Hồ sơ", to: "/member/profile" },
  ],
  ADMIN: [
    { label: "Tổng quan", shortLabel: "Tổng quan", to: "/admin/dashboard" },
    { label: "Tài khoản", shortLabel: "Tài khoản", to: "/admin/users" },
    { label: "Phân công PT", shortLabel: "Phân công", to: "/admin/assignments" },
    { label: "Cộng đồng", shortLabel: "Cộng đồng", to: "/app/community" },
    { label: "Hồ sơ", shortLabel: "Hồ sơ", to: "/member/profile" },
  ],
};

const ROLE_LABEL: Record<UserRole, string> = {
  MEMBER: "Hội viên",
  TRAINER: "Huấn luyện viên",
  ADMIN: "Quản trị viên",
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
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [cmdkOpen, setCmdkOpen] = useState(false);

  const items = ROLE_NAV[role];
  const mobileItems = items.slice(0, 4);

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
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <ThemeToggle />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setDrawerOpen((prev) => !prev)}
            aria-label="Mở menu điều hướng"
          >
            {drawerOpen ? "Đóng" : "Menu"}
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
          aria-label="Điều hướng chính"
        >
          <div>
            <div className="gymai-sidebar__brand">
              <Link to="/" onClick={() => setDrawerOpen(false)}>
                <LogoWordmark size="md" />
              </Link>
              <ThemeToggle />
            </div>

            <button
              type="button"
              className="gymai-sidebar__cmdk-btn"
              onClick={() => {
                setDrawerOpen(false);
                setCmdkOpen(true);
              }}
              aria-label="Tìm nhanh"
            >
              <span>Tìm nhanh</span>
              <kbd className="gymai-sidebar__cmdk-kbd">⌘K</kbd>
            </button>

            <nav className="gymai-sidebar__nav">
              {items.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={`gymai-nav-item ${active ? "gymai-nav-item--active" : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="gymai-profile-box">
            <div>
              <div className="gymai-profile-box__name">
                {user?.fullName ?? "Tài khoản GymAI"}
              </div>
              <div className="gymai-profile-box__role">
                {ROLE_LABEL[user?.role ?? role]}
              </div>
            </div>
            <Button variant="ghost" size="sm" fullWidth onClick={handleLogout}>
              Đăng xuất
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

      <nav className="gymai-bottom-nav" aria-label="Điều hướng nhanh di động">
        {mobileItems.map((item) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`gymai-bottom-nav__item ${active ? "gymai-bottom-nav__item--active" : ""}`}
              aria-current={active ? "page" : undefined}
            >
              <span className="gymai-bottom-nav__dot" aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
      <CommandPalette
        open={cmdkOpen}
        onOpenChange={setCmdkOpen}
        role={user?.role ?? role}
        onNavigate={(path) => {
          setDrawerOpen(false);
          navigate(path);
        }}
        onLogout={handleLogout}
      />
    </div>
  );
}
