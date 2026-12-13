import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AdminUsersPage } from "./modules/admin/AdminUsersPage";
import type { UserRole } from "./modules/auth/authApi";
import { AuthProvider, useAuth } from "./modules/auth/AuthContext";
import { LandingPage } from "./modules/auth/LandingPage";
import { LoginPage } from "./modules/auth/LoginPage";
import { ProfilePage } from "./modules/auth/ProfilePage";
import { RegisterPage } from "./modules/auth/RegisterPage";
import { getHomeRouteForRole } from "./modules/auth/roleRoutes";
import { PosturePage } from "./modules/posture/PosturePage";
import { TrainerDashboardPage } from "./modules/pt/TrainerDashboardPage";
import { VideoAnalysisPage } from "./modules/video/VideoAnalysisPage";
import { LocaleProvider } from "./shared/i18n/LocaleContext";

function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: ReactNode;
}) {
  const { token, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="gymai-auth-page" style={{ color: "var(--text-secondary)" }}>
        Đang tải thông tin tài khoản...
      </div>
    );
  }

  if (!token || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }

  return <>{children}</>;
}

export function App() {
  return (
    <LocaleProvider>
      <AuthProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/member/profile"
            element={
              <ProtectedRoute allowedRoles={["MEMBER", "TRAINER", "ADMIN"]}>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route path="/app/profile" element={<Navigate to="/member/profile" replace />} />

          <Route
            path="/member/posture"
            element={
              <ProtectedRoute allowedRoles={["MEMBER"]}>
                <PosturePage />
              </ProtectedRoute>
            }
          />
          <Route path="/app/posture" element={<Navigate to="/member/posture" replace />} />

          <Route
            path="/member/video"
            element={
              <ProtectedRoute allowedRoles={["MEMBER"]}>
                <VideoAnalysisPage />
              </ProtectedRoute>
            }
          />
          <Route path="/app/video" element={<Navigate to="/member/video" replace />} />

          <Route
            path="/pt/dashboard"
            element={
              <ProtectedRoute allowedRoles={["TRAINER"]}>
                <TrainerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route path="/pt/members" element={<Navigate to="/pt/dashboard" replace />} />
          <Route path="/pt/reviews" element={<Navigate to="/pt/dashboard" replace />} />
          <Route path="/pt/labels" element={<Navigate to="/pt/dashboard" replace />} />

          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/assignments"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </LocaleProvider>
  );
}
