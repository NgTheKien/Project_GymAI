import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../../shared/api/httpClient";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { Toast } from "../../shared/components/Toast";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  progressApi,
  type ProgressAlertItem,
  type ProgressAlertType,
} from "./progressApi";

function getAlertBadgeMeta(
  type: ProgressAlertType,
  t: (vi: string, en: string) => string
): { badge: string; tone: "danger" | "warning" | "info"; actionTo: string; actionLabel: string } {
  switch (type) {
    case "FAST_LOAD_INCREASE":
      return {
        badge: t("Quá tải / Tăng tạ nhanh", "Overload / Rapid weight jump"),
        tone: "danger",
        actionTo: "/member/video",
        actionLabel: t("Kiểm tra video form →", "Check form video →"),
      };
    case "PLATEAU":
      return {
        badge: t("Chững mức tạ", "Weight plateau"),
        tone: "warning",
        actionTo: "/app/progress",
        actionLabel: t("Xem biểu đồ 1RM →", "View 1RM chart →"),
      };
    case "MISSED_SESSION":
      return {
        badge: t("Gián đoạn lịch tập", "Missed schedule"),
        tone: "info",
        actionTo: "/app/logs",
        actionLabel: t("Ghi buổi tập mới →", "Log a new session →"),
      };
  }
}

export function AlertsPage() {
  const { locale, t } = useLocale();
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
          message:
            err instanceof ApiError
              ? err.message
              : t("Không thể tải danh sách cảnh báo.", "Could not load alerts."),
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
    const priorityRank: Record<ProgressAlertType, number> = {
      FAST_LOAD_INCREASE: 0,
      PLATEAU: 1,
      MISSED_SESSION: 2,
    };
    const filtered =
      filter === "UNREAD"
        ? alerts.filter((a) => !a.isRead)
        : filter === "READ"
          ? alerts.filter((a) => a.isRead)
          : alerts;
    return [...filtered].sort((a, b) => {
      if (a.isRead !== b.isRead) return a.isRead ? 1 : -1;
      return priorityRank[a.type] - priorityRank[b.type];
    });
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
        message:
          err instanceof ApiError
            ? err.message
            : t("Không thể cập nhật trạng thái.", "Could not update status."),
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
      setToast({
        variant: "success",
        message: t("Đã đánh dấu tất cả cảnh báo là đã đọc.", "Marked all alerts as read."),
      });
    } catch (err) {
      setToast({
        variant: "error",
        message:
          err instanceof ApiError
            ? err.message
            : t("Không thể cập nhật trạng thái.", "Could not update status."),
      });
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <AppShell
      role="MEMBER"
      title={t("Cảnh báo tập luyện", "Training alerts")}
      subtitle={t(
        "Rule Engine tự động giám sát nhịp độ tập, biên độ tăng tạ và điểm chững 1RM để phòng tránh chấn thương.",
        "The Rule Engine monitors training cadence, load progression, and 1RM plateaus to prevent injury."
      )}
      headerActions={
        unreadCount > 0 ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={markingAll}
            onClick={() => void handleMarkAllRead()}
          >
            {t(`Đánh dấu tất cả đã đọc (${unreadCount})`, `Mark all read (${unreadCount})`)}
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
          <div className="gymai-kpi-card__label">{t("Cảnh báo chưa đọc", "Unread alerts")}</div>
          <div className="gymai-kpi-card__value tabular-nums">{unreadCount}</div>
          <div className="gymai-kpi-card__sub">
            {t(`Tổng cộng ${alerts.length} cảnh báo`, `${alerts.length} alerts total`)}
          </div>
        </div>
        <div className="gymai-kpi-card">
          <div className="gymai-kpi-card__label">
            {t("Ngưỡng tăng tải an toàn", "Safe load-increase threshold")}
          </div>
          <div className="gymai-kpi-card__value tabular-nums">≤ 10%</div>
          <div className="gymai-kpi-card__sub">
            {t("Cảnh báo ngay khi 1RM nhảy vọt quá nhanh", "Alerts immediately if 1RM jumps too fast")}
          </div>
        </div>
        <div className="gymai-kpi-card">
          <div className="gymai-kpi-card__label">
            {t("Chu kỳ nhắc lịch tập", "Workout reminder cycle")}
          </div>
          <div className="gymai-kpi-card__value tabular-nums">{t("5 ngày", "5 days")}</div>
          <div className="gymai-kpi-card__sub">
            {t("Nhắc duy trì nhịp độ tối thiểu 2–3 buổi/tuần", "Reminds to keep at least 2–3 sessions/week")}
          </div>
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
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 600 }}>
            {t("Danh sách cảnh báo từ Rule Engine", "Rule Engine alert list")}
          </h2>

          <div className="gymai-segmented" role="tablist" aria-label={t("Lọc cảnh báo", "Filter alerts")}>
            {(
              [
                { id: "ALL", label: t("Tất cả", "All") },
                { id: "UNREAD", label: t(`Chưa đọc (${unreadCount})`, `Unread (${unreadCount})`) },
                { id: "READ", label: t("Đã đọc", "Read") },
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
            {t("Đang kiểm tra chỉ số tập luyện...", "Checking training metrics...")}
          </p>
        ) : visibleAlerts.length === 0 ? (
          <div className="gymai-auth-notice" style={{ textAlign: "center", padding: 28 }}>
            {t(
              "Không có cảnh báo nào trong mục này. Tiến độ tập luyện của bạn đang nằm trong ngưỡng an toàn.",
              "No alerts in this section. Your training progression is within safe thresholds."
            )}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {visibleAlerts.map((alert) => {
              const meta = getAlertBadgeMeta(alert.type, t);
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
                        <span className="gymai-chip gymai-chip--warning">{t("Mới", "New")}</span>
                      )}
                    </div>

                    <span className="tabular-nums" style={{ fontSize: 12, color: "var(--text-muted)" }}>
                      {new Date(alert.createdAt).toLocaleDateString(
                        locale === "en" ? "en-US" : "vi-VN"
                      )}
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
                      {t("Gợi ý xử lý:", "Recommended action:")}{" "}
                      <strong>{alert.actionHintVi}</strong>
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
                          {t("Đã đọc", "Mark read")}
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
