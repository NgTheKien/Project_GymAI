import { useMemo, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { filterByRoleCode, type AccountRoleFilter } from "./adminWorkflowHelpers";

const SAMPLE_ACCOUNTS = [
  { id: 1, name: "Nguyễn Minh Khang", role: "MEMBER", status: "ACTIVE" },
  { id: 2, name: "Trần Gia Huy", role: "TRAINER", status: "ACTIVE" },
  { id: 3, name: "Quản trị hệ thống", role: "ADMIN", status: "ACTIVE" },
];

export function AdminWorkspaceEnhancer() {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [roleFilter, setRoleFilter] = useState<AccountRoleFilter>("ALL");

  const visibleRows = useMemo(
    () => filterByRoleCode(SAMPLE_ACCOUNTS, roleFilter),
    [roleFilter]
  );

  const filters: Array<{ key: AccountRoleFilter; vi: string; en: string }> = [
    { key: "ALL", vi: "Tất cả", en: "All" },
    { key: "MEMBER", vi: "Hội viên", en: "Members" },
    { key: "TRAINER", vi: "HLV", en: "Trainers" },
    { key: "ADMIN", vi: "Quản trị", en: "Admins" },
  ];

  return (
    <section className="gymai-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="gf-role-bar" style={{ padding: 0, border: 0, background: "transparent" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            {isEn ? "Account Role Overview & Audit Filter" : "Tổng quan phân vai tài khoản & bộ lọc nhanh"}
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
            {isEn
              ? "Filter account roles and verify audit trail readiness."
              : "Lọc nhanh nhóm tài khoản và theo dõi trạng thái vận hành hệ thống."}
          </p>
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`gf-pill-btn ${roleFilter === f.key ? "is-selected" : ""}`}
              onClick={() => setRoleFilter(f.key)}
            >
              {isEn ? f.en : f.vi}
            </button>
          ))}
        </div>
      </div>

      <div className="gf-role-metrics">
        <div className="gf-role-metric">
          <div className="gf-role-metric__label">{isEn ? "Matched groups" : "Nhóm hiển thị"}</div>
          <div className="gf-role-metric__val tabular-nums">{visibleRows.length}</div>
        </div>
        <div className="gf-role-metric">
          <div className="gf-role-metric__label">{isEn ? "Audit log policy" : "Nhật ký kiểm toán"}</div>
          <div className="gf-role-metric__val">{isEn ? "REQUIRES_NEW" : "Tách giao dịch"}</div>
        </div>
        <div className="gf-role-metric">
          <div className="gf-role-metric__label">{isEn ? "Scope" : "Phạm vi"}</div>
          <div className="gf-role-metric__val">{isEn ? "Training & AI" : "Tập luyện & AI"}</div>
        </div>
      </div>
    </section>
  );
}
