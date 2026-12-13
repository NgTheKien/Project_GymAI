import type { UserRole } from "./authApi";

/**
 * Single source of truth for post-login and RBAC fallback routing.
 * Ensures TRAINER always lands on /pt/dashboard (never /member/profile).
 */
export function getHomeRouteForRole(role: UserRole): string {
  switch (role) {
    case "ADMIN":
      return "/admin/users";
    case "TRAINER":
      return "/pt/dashboard";
    case "MEMBER":
    default:
      return "/member/profile";
  }
}
