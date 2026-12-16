import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { Toast } from "../../shared/components/Toast";
import {
  progressApi,
  type ProgressAlertItem,
  type ProgressAlertType,
} from "./progressApi";

const ALERT_BADGE_META: Record<
  ProgressAlertType,
  { badge: string; tone: "danger" | "warning" | "info"; actionTo: string; actionLabel: string }
> = {
  FAST_LOAD_INCREASE: {
    badge: "Quá tải / Tăng tạ nhanh",
    tone: "danger",
    actionTo: "/member/video",
    actionLabel: "Kiểm tra video form →",
  },
  PLATEAU: {
    badge: "Chững mức tạ",
    tone: "warning",
    actionTo: "/app/progress",
    actionLabel: "Xem biểu đồ 1RM →",
  },
  MISSED_SESSION: {
    badge: "Gián đoạn lịch tập",
    tone: "info",
    actionTo: "/app/logs",
    actionLabel: "Ghi buổi tập mới →",
  },
};

export function AlertsPage() {
  const [alerts, setAlerts] = useState<ProgressAlertItem[]>([]);
  const [filter, setFilter] = useState<"ALL" | "UNREAD" | "READ">("ALL");
  const [loading, setLoading] = useState<boolean>(true);
  const [markingAll, setMarkingAll] = useState<boolean>(false);
  const [toast, setToast] = useState<{ variant: "success" | "error"; message: string } | null>(
    null
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    progressApi
      .listAlerts()
      .then((res) => {
        if (!active) return;
        setAlerts(res.data ?? []);
      })
      .catch((err) => {
        if (!active) return;
        setToast({
          variant: "error",
          message: err instanceof ApiError ? err.message : "Không thể tải danh sách cảnh báo.",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const unreadCount = useMemo(
    () => alerts.filter((item) => !item.isRead).length,
    [alerts]
  );

  const visibleAlerts = useMemo(() => {
    if (filter === "UNREAD") return alerts.filter((a) => !a.isRead);
    if (filter === "READ") return alerts.filter((a) => a.isRead);
    return alerts;
  }, [alerts, filter]);

  const handleMarkRead = async (id: number) => {
    try {
      const res = await progressApi.markAlertRead(id);
      if (res.data) {
        setAlerts((prev) => prev.map((a) => (a.id === id ? res.data! : a)));
      }
    } catch (err) {
      setToast({
        variant: "error",
        message: err instanceof ApiError ? err.message : "Không thể cập nhật trạng thái.",
      });
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);
    try {
      const res = await progressApi.markAllAlertsRead();
      if (res.data) {
        setAlerts(res.data);
      }
      setToast({ variant: "success", message: "Đã đánh dấu tất cả cảnh báo là đã đọc." });
    } catch (err) {
      setToast({
        variant: "error",
        message: err instanceof ApiError ? err.message : "Không thể cập nhật trạng thái.",
      });
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <AppShell
      role="MEMBER"
      title="Cảnh báo tập luyện"
      subtitle="Rule Engine tự động giám sát nhịp độ tập, biên độ tăng tạ và điểm chững 1RM để phòng tránh chấn thương."
      headerActions={
        unreadCount > 0 ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={markingAll}
            onClick={() => void handleMarkAllRead()}
          >
            Đánh dấu tất cả đã đọc ({unreadCount})
          </Button>
        ) : undefined
      }
    >
      {toast && (
        <div style={{ marginBottom: 18 }}>
          <Toast
            variant={toast.variant}
            message={toast.message}
            onClose={() => setToast(null)}
          />
        </div>
      )}

      <div className="gymai-kpi-grid" style={{ marginBottom: 22 }}>
        <div className="gymai-kpi-card">
          <div className="gymai-kpi-card__label">Cảnh báo chưa đọc</div>
          <div className="gymai-kpi-card__value tabular-nums">{unreadCount}</div>
          <div className="gymai-kpi-card__sub">Tổng cộng {alerts.length} cảnh báo</div>
        </div>
        <div className="gymai-kpi-card">
          <div className="gymai-kpi-card__label">Ngưỡng tăng tải an toàn</div>
          <div className="gymai-kpi-card__value tabular-nums">≤ 10%</div>
          <div className="gymai-kpi-card__sub">Cảnh báo ngay khi 1RM nhảy vọt quá nhanh</div>
        </div>
        <div className="gymai-kpi-card">
          <div className="gymai-kpi-card__label">Chu kỳ nhắc lịch tập</div>
          <div className="gymai-kpi-card__value tabular-nums">5 ngày</div>
          <div className="gymai-kpi-card__sub">Nhắc duy trì nhịp độ tối thiểu 2–3 buổi/tuần</div>
        </div>
      </div>

      <section className="gymai-card">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 18,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>
            Danh sách cảnh báo từ Rule Engine
          </h2>

          <div className="gymai-segmented" role="tablist" aria-label="Lọc cảnh báo">
            {(
              [
                { id: "ALL", label: "Tất cả" },
                { id: "UNREAD", label: `Chưa đọc (${unreadCount})` },
                { id: "READ", label: "Đã đọc" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                className={`gymai-segmented__btn ${
                  filter === tab.id ? "gymai-segmented__btn--active" : ""
                }`}
                onClick={() => setFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>
            Đang kiểm tra chỉ số tập luyện...
          </p>
        ) : visibleAlerts.length === 0 ? (
          <div className="gymai-auth-notice" style={{ textAlign: "center", padding: 28 }}>
            Không có cảnh báo nào trong mục này. Tiến độ tập luyện của bạn đang nằm trong ngưỡng an
            toàn.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {visibleAlerts.map((alert) => {
              const meta = ALERT_BADGE_META[alert.type];
              return (
                <article
                  key={alert.id}
                  style={{
                    padding: 18,
                    borderRadius: 12,
                    background: alert.isRead ? "var(--bg-surface)" : "var(--bg-demo-box)",
                    border: alert.isRead
                      ? "1px solid var(--border-subtle)"
                      : "1px solid var(--border-accent)",
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                      <span className={`gymai-chip gymai-chip--${meta.tone}`}>{meta.badge}</span>
                      <strong style={{ fontSize: 15 }}>{alert.titleVi}</strong>
                      {!alert.isRead && (
                        <span className="gymai-chip gymai-chip--warning">Mới</span>
                      )}
                    </div>

                    <span className="tabular-nums" style={{ fontSize: 12, color: "var(--text-muted)" }}>
                      {new Date(alert.createdAt).toLocaleDateString("vi-VN")}
                    </span>
                  </div>

                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "var(--text-primary)" }}>
                    {alert.message}
                  </p>

                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      paddingTop: 8,
                      borderTop: "1px solid var(--border-row)",
                    }}
                  >
                    <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                      Gợi ý xử lý: <strong>{alert.actionHintVi}</strong>
                    </span>

                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <Link to={meta.actionTo}>
                        <Button type="button" variant="secondary" size="sm">
                          {meta.actionLabel}
                        </Button>
                      </Link>
                      {!alert.isRead && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleMarkRead(alert.id)}
                        >
                          Đã đọc
                        </Button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </AppShell>
  );
}
