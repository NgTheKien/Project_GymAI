import { useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";

function escapeCsvCell(value: unknown): string {
  const s = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function ProgressExportBar() {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [exported, setExported] = useState(false);

  const handleExportCsv = () => {
    const rows: unknown[][] = [];
    const tables = Array.from(document.querySelectorAll("table"));
    if (tables.length > 0) {
      tables[0]!.querySelectorAll("tr").forEach((tr) => {
        const cells = Array.from(tr.querySelectorAll("th, td")).map((c) =>
          (c.textContent ?? "").trim()
        );
        if (cells.length > 0) rows.push(cells);
      });
    } else {
      rows.push([
        isEn ? "Exported at" : "Ngày xuất",
        isEn ? "Note" : "Ghi chú",
      ]);
      rows.push([
        new Date().toISOString().slice(0, 10),
        isEn ? "No visible table data on page" : "Chưa có bảng dữ liệu hiển thị trên trang",
      ]);
    }

    const csv = "\uFEFF" + rows.map((r) => r.map(escapeCsvCell).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gymai-progress-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setExported(true);
    window.setTimeout(() => setExported(false), 2500);
  };

  return (
    <section
      className="gymai-card"
      style={{
        padding: "14px 20px",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
        flexWrap: "wrap",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <strong style={{ fontSize: 14, fontWeight: 600 }}>
          {isEn ? "Export & Print Report" : "Xuất dữ liệu & In báo cáo tiến độ"}
        </strong>
        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
          {isEn
            ? "CSV includes UTF-8 BOM for clean Vietnamese display in Excel."
            : "Tệp CSV có mã hóa UTF-8 BOM, mở bằng Excel không lỗi tiếng Việt."}
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <button
          type="button"
          onClick={handleExportCsv}
          className="gymai-btn gymai-btn--secondary gymai-btn--sm"
          style={{
            minHeight: 36,
            padding: "0 14px",
            borderRadius: 8,
            border: "1px solid var(--border-subtle)",
            background: "transparent",
            color: "var(--text-primary)",
            fontSize: 13,
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          {exported
            ? isEn
              ? "Downloaded CSV"
              : "Đã tải tệp CSV"
            : isEn
              ? "Export CSV"
              : "Xuất CSV"}
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="gymai-btn gymai-btn--secondary gymai-btn--sm"
          style={{
            minHeight: 36,
            padding: "0 14px",
            borderRadius: 8,
            border: "1px solid var(--border-subtle)",
            background: "transparent",
            color: "var(--text-primary)",
            fontSize: 13,
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          {isEn ? "Print Report" : "In báo cáo"}
        </button>
      </div>
    </section>
  );
}
