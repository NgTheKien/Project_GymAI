import { useMemo, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { filterAuditEntries, type AuditSampleEntry } from "./adminAuditFilterHelper";

const SAMPLE_AUDITS: AuditSampleEntry[] = [
  { id: 1, action: "LOGIN_SUCCESS", entity: "users", actorName: "Nguyễn Minh Khang" },
  { id: 2, action: "ASSIGN_TRAINER", entity: "member_profiles", actorName: "Quản trị hệ thống" },
  { id: 3, action: "UPDATE_USER_STATUS_ACTIVE", entity: "users", actorName: "Quản trị hệ thống" },
];

export function AdminAuditFilterCard() {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [keyword, setKeyword] = useState("");

  const filtered = useMemo(
    () => filterAuditEntries(SAMPLE_AUDITS, keyword),
    [keyword]
  );

  return (
    <section className="gymai-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="gf-role-bar" style={{ padding: 0, border: 0, background: "transparent" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            {isEn ? "Audit Action Quick Filter" : "Tra cứu nhanh thao tác kiểm toán"}
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
            {isEn
              ? "Filter sample audit actions by keyword, entity, or actor."
              : "Lọc nhanh theo mã thao tác, bảng dữ liệu hoặc người thực hiện."}
          </p>
        </div>

        <input
          className="input"
          style={{ maxWidth: 260 }}
          placeholder={isEn ? "Search action or actor..." : "Tìm thao tác hoặc tên..."}
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
      </div>

      <div className="gymai-table-wrap">
        <table className="gymai-table">
          <thead>
            <tr>
              <th>{isEn ? "Action" : "Thao tác"}</th>
              <th>{isEn ? "Entity" : "Bảng"}</th>
              <th>{isEn ? "Actor" : "Người thực hiện"}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item.id}>
                <td style={{ fontWeight: 500 }}>{item.action}</td>
                <td>{item.entity}</td>
                <td>{item.actorName}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
