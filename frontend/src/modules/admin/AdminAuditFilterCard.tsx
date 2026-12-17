import { useCallback, useEffect, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  EmptyState,
  SectionCard,
  StatusBadge,
  type SemanticTone,
} from "../../shared/ui/GymFlowPrimitives";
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

function severityTone(sev: AuditSeverity): SemanticTone {
  if (sev === "CRITICAL") return "danger";
  if (sev === "WARN") return "warn";
  return "accent";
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
    <SectionCard
      title={isEn ? "System Audit Log Explorer" : "Tra cứu nhật ký kiểm toán hệ thống"}
      subtitle={
        isEn
          ? "Live paginated query against system_audit_events with severity filter and UTF-8 BOM export."
          : "Truy vấn trực tiếp từ cơ sở dữ liệu có phân trang, lọc mức độ và xuất tệp CSV UTF-8 BOM."
      }
      actions={
        <div className="gf-inline-row">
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
          <button type="button" className="gf-btn gf-btn--sm" onClick={handleExportCsv}>
            {isEn ? "Export CSV" : "Xuất CSV"}
          </button>
        </div>
      }
    >
      <div className="gf-inline-row" style={{ justifyContent: "space-between" }}>
        <div className="gf-inline-row">
          {(["ALL", "INFO", "WARN", "CRITICAL"] as SeverityFilter[]).map((sev) => (
            <button
              key={sev}
              type="button"
              className={`gf-btn gf-btn--sm ${severity === sev ? "gf-btn--primary" : ""}`}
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
          <div className="gf-field__label tabular-nums">
            INFO: {data.infoCount} · WARN: {data.warnCount} · CRITICAL: {data.criticalCount}
          </div>
        )}
      </div>

      {loading ? (
        <p className="gf-card__sub">{isEn ? "Loading audit logs..." : "Đang tải nhật ký kiểm toán..."}</p>
      ) : items.length === 0 ? (
        <EmptyState
          title={isEn ? "No matching audit events" : "Không tìm thấy thao tác kiểm toán phù hợp"}
          description={isEn ? "Try adjusting your search keyword or severity filter." : "Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc mức độ."}
        />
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
                  <td>
                    <StatusBadge tone={severityTone(item.severity)}>{item.severity}</StatusBadge>
                  </td>
                  <td style={{ fontWeight: 500 }}>{item.actionCode}</td>
                  <td>{item.actorName}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{item.detail ?? item.entityName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="gf-inline-row" style={{ justifyContent: "space-between" }}>
        <span className="gf-field__label tabular-nums">
          {isEn ? `Page ${page + 1} / ${totalPages}` : `Trang ${page + 1} / ${totalPages}`} ({data?.totalElements ?? 0})
        </span>
        <div className="gf-inline-row">
          <button
            type="button"
            className="gf-btn gf-btn--sm"
            disabled={page <= 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            {isEn ? "Prev" : "Trước"}
          </button>
          <button
            type="button"
            className="gf-btn gf-btn--sm"
            disabled={page + 1 >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            {isEn ? "Next" : "Sau"}
          </button>
        </div>
      </div>
    </SectionCard>
  );
}
