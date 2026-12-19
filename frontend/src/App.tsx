import { lazy, Suspense, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import type { UserRole } from "./modules/auth/authApi";
import { AuthProvider, useAuth } from "./modules/auth/AuthContext";
import { LandingPage } from "./modules/auth/LandingPage";
import { LoginPage } from "./modules/auth/LoginPage";
import { RegisterPage } from "./modules/auth/RegisterPage";
import { getHomeRouteForRole } from "./modules/auth/roleRoutes";
import { AppErrorBoundary } from "./shared/components/AppErrorBoundary";
import { FloatingCoachChat } from "./shared/components/FloatingCoachChat";
import { ModernMotionEffects } from "./shared/components/ModernMotionEffects";
import { NotFoundPage } from "./shared/components/NotFoundPage";
import { LocaleProvider } from "./shared/i18n/LocaleContext";
import { LoadingSkeleton } from "./shared/ui/GymFlowPrimitives";

const OnboardingFlow = lazy(() =>
  import("./modules/auth/OnboardingFlow").then((m) => ({ default: m.OnboardingFlow }))
);
const LegalPolicyPage = lazy(() =>
  import("./modules/auth/LegalPolicyPage").then((m) => ({ default: m.LegalPolicyPage }))
);
const TrainingAtlasPage = lazy(() =>
  import("./modules/atlas/TrainingAtlasPage").then((m) => ({ default: m.TrainingAtlasPage }))
);
const ProfilePage = lazy(() =>
  import("./modules/auth/ProfilePage").then((m) => ({ default: m.ProfilePage }))
);
const PosturePage = lazy(() =>
  import("./modules/posture/PosturePage").then((m) => ({ default: m.PosturePage }))
);
const VideoAnalysisPage = lazy(() =>
  import("./modules/video/VideoAnalysisPage").then((m) => ({ default: m.VideoAnalysisPage }))
);
const WorkoutLogsPage = lazy(() =>
  import("./modules/workout/WorkoutLogsPage").then((m) => ({ default: m.WorkoutLogsPage }))
);
const ProgressPage = lazy(() =>
  import("./modules/progress/ProgressPage").then((m) => ({ default: m.ProgressPage }))
);
const AlertsPage = lazy(() =>
  import("./modules/progress/AlertsPage").then((m) => ({ default: m.AlertsPage }))
);
const MemberBodyPage = lazy(() =>
  import("./modules/body/MemberBodyPage").then((m) => ({ default: m.MemberBodyPage }))
);
const CommunityPage = lazy(() =>
  import("./modules/community/CommunityPage").then((m) => ({ default: m.CommunityPage }))
);
const TrainerDashboardPage = lazy(() =>
  import("./modules/pt/TrainerDashboardPage").then((m) => ({ default: m.TrainerDashboardPage }))
);
const TrainerMembersPage = lazy(() =>
  import("./modules/pt/TrainerMembersPage").then((m) => ({ default: m.TrainerMembersPage }))
);
const TrainerReviewsPage = lazy(() =>
  import("./modules/pt/TrainerReviewsPage").then((m) => ({ default: m.TrainerReviewsPage }))
);
const PtBlindLabelingPage = lazy(() =>
  import("./modules/pt/PtBlindLabelingPage").then((m) => ({ default: m.PtBlindLabelingPage }))
);
const AdminUsersPage = lazy(() =>
  import("./modules/admin/AdminUsersPage").then((m) => ({ default: m.AdminUsersPage }))
);
const AdminDashboardPage = lazy(() =>
  import("./modules/admin/AdminDashboardPage").then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminKbPage = lazy(() =>
  import("./modules/admin/AdminKbPage").then((m) => ({ default: m.AdminKbPage }))
);

function RouteLoadingFallback() {
  return (
    <div
      className="w-full mx-auto px-6 py-10 flex flex-col gap-4"
      style={{ maxWidth: 1120 }}
      role="status"
      aria-live="polite"
    >
      <LoadingSkeleton variant="row" height={38} />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <LoadingSkeleton variant="card" height={120} />
        <LoadingSkeleton variant="card" height={120} />
        <LoadingSkeleton variant="card" height={120} />
      </div>
      <LoadingSkeleton variant="chart" height={240} />
    </div>
  );
}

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
    <MotionConfig reducedMotion="user">
      <LocaleProvider>
        <AuthProvider>
          <BrowserRouter>
        <ModernMotionEffects />
        <FloatingCoachChat />
        <AppErrorBoundary>
        <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/atlas" element={<TrainingAtlasPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/onboarding" element={<OnboardingFlow />} />
          <Route path="/privacy" element={<LegalPolicyPage initialTab="privacy" />} />
          <Route path="/terms" element={<LegalPolicyPage initialTab="terms" />} />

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
            path="/app/logs"
            element={
              <ProtectedRoute allowedRoles={["MEMBER"]}>
                <WorkoutLogsPage />
              </ProtectedRoute>
            }
          />
          <Route path="/member/logs" element={<Navigate to="/app/logs" replace />} />

          <Route
            path="/app/progress"
            element={
              <ProtectedRoute allowedRoles={["MEMBER"]}>
                <ProgressPage />
              </ProtectedRoute>
            }
          />
          <Route path="/member/progress" element={<Navigate to="/app/progress" replace />} />

          <Route
            path="/member/body"
            element={
              <ProtectedRoute allowedRoles={["MEMBER"]}>
                <MemberBodyPage />
              </ProtectedRoute>
            }
          />
          <Route path="/app/body" element={<Navigate to="/member/body" replace />} />

          <Route
            path="/app/community"
            element={
              <ProtectedRoute allowedRoles={["MEMBER", "TRAINER", "ADMIN"]}>
                <CommunityPage />
              </ProtectedRoute>
            }
          />
          <Route path="/member/community" element={<Navigate to="/app/community" replace />} />

          <Route
            path="/app/alerts"
            element={
              <ProtectedRoute allowedRoles={["MEMBER"]}>
                <AlertsPage />
              </ProtectedRoute>
            }
          />
          <Route path="/member/alerts" element={<Navigate to="/app/alerts" replace />} />

          <Route
            path="/pt/dashboard"
            element={
              <ProtectedRoute allowedRoles={["TRAINER"]}>
                <TrainerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route path="/pt/members" element={<ProtectedRoute allowedRoles={["TRAINER"]}><TrainerMembersPage /></ProtectedRoute>} />
          <Route path="/pt/reviews" element={<ProtectedRoute allowedRoles={["TRAINER"]}><TrainerReviewsPage /></ProtectedRoute>} />
          <Route path="/pt/labels" element={<ProtectedRoute allowedRoles={["TRAINER"]}><PtBlindLabelingPage /></ProtectedRoute>} />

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
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/kb"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminKbPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </Suspense>
        </AppErrorBoundary>
        </BrowserRouter>
      </AuthProvider>
      </LocaleProvider>
    </MotionConfig>
  );
}
