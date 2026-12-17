import { useCallback, useEffect, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { directoryApi, type AdminOverviewData } from "../../shared/api/directoryApi";
import {
  SectionCard,
  StatTile,
  StatusBadge,
} from "../../shared/ui/GymFlowPrimitives";

export function AdminWorkspaceEnhancer() {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await directoryApi.getAdminOverview();
    setOverview(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const activeRatio =
    overview && overview.totalUsers > 0
      ? Math.round((overview.activeUsers / overview.totalUsers) * 100)
      : 0;

  return (
    <SectionCard
      title={isEn ? "Live System Account & Audit Overview" : "Tổng quan tài khoản & trạng thái kiểm toán (DB)"}
      subtitle={
        isEn
          ? "Real-time directory metrics and audit severity counts queried from PostgreSQL/MySQL."
          : "Số liệu phân vai tài khoản và mức độ kiểm toán truy vấn trực tiếp từ cơ sở dữ liệu."
      }
      actions={
        <div className="gf-inline-row">
          <StatusBadge tone="accent" dot={false}>
            {isEn ? "Training & AI Scope" : "Phạm vi Tập luyện & AI"}
          </StatusBadge>
          <button type="button" className="gf-btn gf-btn--sm" onClick={() => void load()}>
            {isEn ? "Refresh" : "Làm mới"}
          </button>
        </div>
      }
    >
      {loading && !overview ? (
        <p className="gf-card__sub">{isEn ? "Loading system overview..." : "Đang tải tổng quan hệ thống..."}</p>
      ) : (
        <div className="gf-bento-grid">
          <StatTile
            label={isEn ? "Total Accounts" : "Tổng tài khoản"}
            value={overview?.totalUsers ?? 0}
            hint={`${activeRatio}% ${isEn ? "active" : "hoạt động"}`}
          />
          <StatTile
            label={isEn ? "Members" : "Hội viên"}
            value={overview?.memberCount ?? 0}
            tone="accent"
          />
          <StatTile
            label={isEn ? "Trainers (PT)" : "Huấn luyện viên"}
            value={overview?.trainerCount ?? 0}
            tone="ok"
          />
          <StatTile
            label={isEn ? "Admins" : "Quản trị viên"}
            value={overview?.adminCount ?? 0}
          />
          <StatTile
            label={isEn ? "Audit Warnings" : "Cảnh báo kiểm toán"}
            value={overview?.auditWarnCount ?? 0}
            hint={`CRITICAL: ${overview?.auditCriticalCount ?? 0}`}
            tone={(overview?.auditCriticalCount ?? 0) > 0 ? "danger" : (overview?.auditWarnCount ?? 0) > 0 ? "warn" : "ok"}
          />
        </div>
      )}
    </SectionCard>
  );
}
