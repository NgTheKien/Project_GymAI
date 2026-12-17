import { useCallback, useEffect, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  auditExplorerApi,
  type AuditEventItem,
  type AuditPageResponse,
  type AuditSeverity,
} from "./auditExplorerApi";

type SeverityFilter = "ALL" | AuditSeverity;

function escapeCsv(val: unknown): string {
  const s = String(val ?? "");
  const safe = /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function AdminAuditFilterCard() {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [keyword, setKeyword] = useState("");
  const [severity, setSeverity] = useState<SeverityFilter>("ALL");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<AuditPageResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await auditExplorerApi.search({ keyword, severity, page, size: 8 });
    setData(res);
    setLoading(false);
  }, [keyword, severity, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [load]);

  const handleExportCsv = () => {
    const rows: AuditEventItem[] = data?.items ?? [];
    const header = ["ID", "Time", "Severity", "Action", "Entity", "Actor", "Detail"];
    const lines = [
      header.map(escapeCsv).join(","),
      ...rows.map((r) =>
        [r.id, r.createdAt, r.severity, r.actionCode, r.entityName, r.actorName, r.detail ?? ""]
          .map(escapeCsv)
          .join(",")
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gymai-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const items = data?.items ?? [];
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  return (
    <section className="gymai-card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
      <div className="gf-role-bar" style={{ padding: 0, border: 0, background: "transparent" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            {isEn ? "System Audit Log Explorer (DB)" : "Tra cứu nhật ký kiểm toán hệ thống (DB)"}
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
            {isEn
              ? "Live paginated query against system_audit_events with severity filter and CSV export."
              : "Truy vấn trực tiếp từ cơ sở dữ liệu có phân trang, lọc mức độ và xuất tệp CSV UTF-8 BOM."}
          </p>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input
            className="input"
            style={{ maxWidth: 220 }}
            placeholder={isEn ? "Search action, actor..." : "Tìm thao tác, người dùng..."}
            value={keyword}
            onChange={(e) => {
              setPage(0);
              setKeyword(e.target.value);
            }}
          />
          <button type="button" className="gf-pill-btn" onClick={handleExportCsv}>
            {isEn ? "Export CSV" : "Xuất CSV"}
          </button>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {(["ALL", "INFO", "WARN", "CRITICAL"] as SeverityFilter[]).map((sev) => (
            <button
              key={sev}
              type="button"
              className={`gf-pill-btn ${severity === sev ? "is-selected" : ""}`}
              onClick={() => {
                setPage(0);
                setSeverity(sev);
              }}
            >
              {sev === "ALL" ? (isEn ? "All" : "Tất cả") : sev}
            </button>
          ))}
        </div>

        {data && (
          <div className="tabular-nums" style={{ fontSize: 12, color: "var(--text-muted)" }}>
            INFO: {data.infoCount} · WARN: {data.warnCount} · CRITICAL: {data.criticalCount}
          </div>
        )}
      </div>

      {loading ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
          {isEn ? "Loading audit logs..." : "Đang tải nhật ký kiểm toán..."}
        </p>
      ) : items.length === 0 ? (
        <p style={{ margin: 0, fontSize: 13, color: "var(--text-muted)" }}>
          {isEn ? "No matching audit events found." : "Không tìm thấy thao tác kiểm toán phù hợp."}
        </p>
      ) : (
        <div className="gymai-table-wrap">
          <table className="gymai-table">
            <thead>
              <tr>
                <th>{isEn ? "Time" : "Thời gian"}</th>
                <th>{isEn ? "Severity" : "Mức độ"}</th>
                <th>{isEn ? "Action" : "Thao tác"}</th>
                <th>{isEn ? "Actor" : "Người thực hiện"}</th>
                <th>{isEn ? "Detail" : "Chi tiết"}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="tabular-nums" style={{ fontSize: 12, whiteSpace: "nowrap" }}>
                    {item.createdAt.slice(0, 19).replace("T", " ")}
                  </td>
                  <td style={{ fontWeight: 600, fontSize: 12 }}>{item.severity}</td>
                  <td style={{ fontWeight: 500 }}>{item.actionCode}</td>
                  <td>{item.actorName}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{item.detail ?? item.entityName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, color: "var(--text-muted)" }}>
        <span className="tabular-nums">
          {isEn ? `Page ${page + 1} / ${totalPages}` : `Trang ${page + 1} / ${totalPages}`} ({data?.totalElements ?? 0})
        </span>
        <div style={{ display: "flex", gap: 6 }}>
          <button
            type="button"
            className="gf-pill-btn"
            disabled={page <= 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            {isEn ? "Prev" : "Trước"}
          </button>
          <button
            type="button"
            className="gf-pill-btn"
            disabled={page + 1 >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            {isEn ? "Next" : "Sau"}
          </button>
        </div>
      </div>
    </section>
  );
}
