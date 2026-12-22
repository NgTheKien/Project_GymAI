import { Link } from "react-router-dom";
import type { UserRole } from "./authApi";
import { useLocale } from "../../shared/i18n/LocaleContext";

interface MemberProfileCardProps {
  fullName: string;
  email: string;
  role: UserRole;
  phone?: string;
  memberCode?: string | null;
  trainerName?: string | null;
  heightCm?: string | null;
  goal?: string | null;
}

export function MemberProfileCard({
  fullName,
  email,
  role,
  phone,
  memberCode,
  trainerName,
  heightCm,
  goal,
}: MemberProfileCardProps) {
  const { t } = useLocale();

  const initials =
    fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? "")
      .join("") || "GA";

  const trackedFields =
    role === "MEMBER"
      ? [fullName.trim(), (phone ?? "").trim(), (heightCm ?? "").trim(), (goal ?? "").trim()]
      : [fullName.trim(), (phone ?? "").trim()];
  const filledCount = trackedFields.filter(Boolean).length;
  const pct = Math.round((filledCount / trackedFields.length) * 100);

  const roleText =
    role === "ADMIN"
      ? t("Quản trị viên", "Administrator")
      : role === "TRAINER"
        ? t("Huấn luyện viên (PT)", "Trainer (PT)")
        : t("Hội viên", "Member");

  return (
    <aside
      className="gymai-card"
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
      aria-label={t("Thẻ hồ sơ tóm tắt", "Profile summary card")}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div
          aria-hidden="true"
          style={{
            width: 52,
            height: 52,
            borderRadius: 999,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 17,
            fontWeight: 600,
            flexShrink: 0,
            background: "var(--btn-primary)",
            color: "var(--btn-primary-ink)",
          }}
        >
          {initials}
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: 16, fontWeight: 600, color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {fullName || t("Tài khoản GymAI", "GymAI Account")}
          </div>
          <div style={{ fontSize: 13, color: "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {email}
          </div>
        </div>
        <span
          style={{
            fontSize: 11.5,
            fontWeight: 600,
            padding: "4px 10px",
            borderRadius: 999,
            background: "var(--brand-pine-soft)",
            color: "var(--brand-pine)",
            border: "1px solid var(--border-accent)",
            whiteSpace: "nowrap",
          }}
        >
          {roleText}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--text-secondary)" }}>
            {t("Mức độ hoàn thiện hồ sơ", "Profile completion")}
          </span>
          <span className="tabular-nums" style={{ fontSize: 13, fontWeight: 600, color: "var(--brand-pine)" }}>
            {pct}%
          </span>
        </div>
        <div style={{ height: 6, borderRadius: 999, background: "var(--bg-elevated)", overflow: "hidden" }}>
          <div
            style={{
              width: `${pct}%`,
              height: "100%",
              borderRadius: 999,
              background: "var(--brand-pine)",
              transition: "width 280ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          />
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 10,
          paddingTop: 10,
          borderTop: "1px solid var(--border-subtle)",
          fontSize: 13,
        }}
      >
        {memberCode && (
          <div>
            <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{t("Mã hội viên", "Member ID")}</div>
            <div className="tabular-nums" style={{ fontWeight: 600, color: "var(--text-primary)" }}>{memberCode}</div>
          </div>
        )}
        {role === "MEMBER" && (
          <div>
            <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{t("PT phụ trách", "Coach")}</div>
            <div style={{ fontWeight: 600, color: "var(--text-primary)" }}>
              {trainerName ?? t("Chưa phân công", "Unassigned")}
            </div>
          </div>
        )}
        {role === "MEMBER" && (
          <div style={{ gridColumn: "1 / -1" }}>
            <div style={{ fontSize: 11.5, color: "var(--text-muted)" }}>{t("Mục tiêu hiện tại", "Current goal")}</div>
            <div style={{ fontWeight: 500, color: "var(--text-primary)" }}>
              {(goal ?? "").trim() || t("Chưa đặt mục tiêu", "Not set yet")}
            </div>
          </div>
        )}
      </div>

      {role === "MEMBER" && (
        <div style={{ paddingTop: 4 }}>
          <Link
            to="/member/body"
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: "var(--brand-pine)",
              textDecoration: "none",
            }}
          >
            {t("Theo dõi chỉ số cơ thể & phục hồi →", "Open body metrics & readiness →")}
          </Link>
        </div>
      )}
    </aside>
  );
}
