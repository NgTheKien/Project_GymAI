import { useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import type { UserRole } from "../../modules/auth/authApi";
import { useAuth } from "../../modules/auth/AuthContext";
import { Button } from "./Button";
import { LogoWordmark } from "./LogoWordmark";

interface NavItem {
  label: string;
  to: string;
}

const ROLE_NAV: Record<UserRole, NavItem[]> = {
  MEMBER: [
    { label: "Hồ sơ cá nhân", to: "/member/profile" },
    { label: "Đánh giá tư thế", to: "/app/posture" },
    { label: "Phân tích video", to: "/app/video" },
    { label: "Nhật ký tập luyện", to: "/app/logs" },
    { label: "Tiến độ 1RM", to: "/app/progress" },
    { label: "Cảnh báo tập luyện", to: "/app/alerts" },
  ],
  TRAINER: [
    { label: "Hội viên phụ trách", to: "/pt/members" },
    { label: "Duyệt bài tập", to: "/pt/reviews" },
    { label: "Gắn nhãn đánh giá", to: "/pt/labels" },
    { label: "Báo cáo tổng quan", to: "/pt/dashboard" },
  ],
  ADMIN: [
    { label: "Quản lý tài khoản", to: "/admin/users" },
    { label: "Phân công PT", to: "/admin/assignments" },
    { label: "Báo cáo hệ thống", to: "/admin/dashboard" },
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
  children: ReactNode;
}

export function AppShell({ role, title, subtitle, children }: AppShellProps) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const items = ROLE_NAV[role];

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
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setDrawerOpen((prev) => !prev)}
          aria-label="Mở menu điều hướng"
        >
          {drawerOpen ? "Đóng" : "Menu"}
        </Button>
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
            </div>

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
          {(title || subtitle) && (
            <header style={{ marginBottom: 28 }}>
              {title && (
                <h1
                  style={{
                    margin: "0 0 8px",
                    fontSize: 28,
                    fontWeight: 700,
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
                    lineHeight: 1.6,
                  }}
                >
                  {subtitle}
                </p>
              )}
            </header>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
