export type PasswordStrengthLevel = "weak" | "medium" | "strong";

export interface PasswordStrengthResult {
  level: PasswordStrengthLevel;
  label: "Yếu" | "Khá" | "Mạnh";
  score: 1 | 2 | 3;
}

const UPPER_RE = /[A-Z]/;
const LOWER_RE = /[a-z]/;
const DIGIT_RE = /\d/;
const SYMBOL_RE = /[^A-Za-z0-9]/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | undefined {
  const trimmed = email.trim();
  if (!trimmed) {
    return "Vui lòng nhập email.";
  }
  if (!EMAIL_RE.test(trimmed)) {
    return "Email không đúng định dạng.";
  }
  return undefined;
}

/**
 * Matches Backend BR-11 password policy: >= 8 chars, uppercase, lowercase, and digit.
 */
export function validatePasswordBr11(password: string): string | undefined {
  if (!password) {
    return "Vui lòng nhập mật khẩu.";
  }
  if (password.length < 8) {
    return "Mật khẩu cần tối thiểu 8 ký tự.";
  }
  if (!UPPER_RE.test(password) || !LOWER_RE.test(password) || !DIGIT_RE.test(password)) {
    return "Mật khẩu phải gồm chữ hoa, chữ thường và chữ số.";
  }
  return undefined;
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult | null {
  if (!password) return null;

  let points = 0;
  if (password.length >= 8) points += 1;
  if (password.length >= 12) points += 1;
  if (UPPER_RE.test(password) && LOWER_RE.test(password)) points += 1;
  if (DIGIT_RE.test(password)) points += 1;
  if (SYMBOL_RE.test(password)) points += 1;

  if (points <= 2) {
    return { level: "weak", label: "Yếu", score: 1 };
  }
  if (points <= 3) {
    return { level: "medium", label: "Khá", score: 2 };
  }
  return { level: "strong", label: "Mạnh", score: 3 };
}
