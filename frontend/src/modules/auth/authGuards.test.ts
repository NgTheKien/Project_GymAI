import { describe, expect, it } from "vitest";
import {
  evaluatePasswordStrength,
  validateEmail,
  validatePasswordBr11,
} from "./passwordValidation";
import { getHomeRouteForRole } from "./roleRoutes";

describe("getHomeRouteForRole", () => {
  it("routes ADMIN to /admin/users, TRAINER to /pt/dashboard, MEMBER to /member/profile", () => {
    expect(getHomeRouteForRole("ADMIN")).toBe("/admin/users");
    expect(getHomeRouteForRole("TRAINER")).toBe("/pt/dashboard");
    expect(getHomeRouteForRole("MEMBER")).toBe("/member/profile");
  });
});

describe("passwordValidation (BR-11)", () => {
  it("validates email format", () => {
    expect(validateEmail("")).toBeTruthy();
    expect(validateEmail("not-an-email")).toBeTruthy();
    expect(validateEmail("khang@gymai.vn")).toBeUndefined();
  });

  it("enforces min 8 chars with uppercase, lowercase and digit", () => {
    expect(validatePasswordBr11("Ab12345")).toBeTruthy();
    expect(validatePasswordBr11("password123")).toBeTruthy();
    expect(validatePasswordBr11("PASSWORD123")).toBeTruthy();
    expect(validatePasswordBr11("PasswordOnly")).toBeTruthy();
    expect(validatePasswordBr11("StrongPass1")).toBeUndefined();
  });

  it("evaluates password strength levels", () => {
    expect(evaluatePasswordStrength("")).toBeNull();
    expect(evaluatePasswordStrength("abc123")?.level).toBe("weak");
    expect(evaluatePasswordStrength("Abcdef12")?.level).toBe("medium");
    expect(evaluatePasswordStrength("StrongPass123!")?.level).toBe("strong");
  });
});
