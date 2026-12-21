import { useLocale } from "../i18n/LocaleContext";

export type StatusType =
  | "PENDING_REVIEW"
  | "APPROVED"
  | "REVISED"
  | "REJECTED"
  | "AUTO_APPROVED"
  | "PARSE_FAILED"
  | "ACTIVE"
  | "LOCKED";

export type StatusTone = "success" | "info" | "warning" | "danger";
export type StatusIconName =
  | "clock"
  | "check"
  | "edit"
  | "x"
  | "spark"
  | "alert"
  | "dot"
  | "lock";

export interface StatusMeta {
  label: string;
  labelEn: string;
  tone: StatusTone;
  icon: StatusIconName;
}

export const STATUS_META: Record<StatusType, StatusMeta> = {
  PENDING_REVIEW: {
    label: "Chờ PT duyệt",
    labelEn: "Pending PT Review",
    tone: "warning",
    icon: "clock",
  },
  APPROVED: {
    label: "Đã duyệt",
    labelEn: "Approved",
    tone: "success",
    icon: "check",
  },
  REVISED: {
    label: "PT đã chỉnh sửa",
    labelEn: "PT Revised",
    tone: "info",
    icon: "edit",
  },
  REJECTED: {
    label: "Từ chối",
    labelEn: "Rejected",
    tone: "danger",
    icon: "x",
  },
  AUTO_APPROVED: {
    label: "Tự động duyệt",
    labelEn: "Auto-Approved",
    tone: "info",
    icon: "spark",
  },
  PARSE_FAILED: {
    label: "Cần sửa thủ công",
    labelEn: "Manual Edit Needed",
    tone: "danger",
    icon: "alert",
  },
  ACTIVE: {
    label: "Đang hoạt động",
    labelEn: "Active",
    tone: "success",
    icon: "dot",
  },
  LOCKED: {
    label: "Đã khóa",
    labelEn: "Locked",
    tone: "danger",
    icon: "lock",
  },
};

function StatusIcon({ name }: { name: StatusIconName }) {
  const common = {
    width: 13,
    height: 13,
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (name) {
    case "clock":
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="6" />
          <path d="M8 4.8V8l2.2 1.4" />
        </svg>
      );
    case "check":
      return (
        <svg {...common}>
          <path d="M3.5 8.5 6.5 11.5 12.5 4.8" />
        </svg>
      );
    case "edit":
      return (
        <svg {...common}>
          <path d="M11.2 2.8 13.2 4.8 6 12H4v-2l7.2-7.2Z" />
        </svg>
      );
    case "x":
      return (
        <svg {...common}>
          <path d="M4.2 4.2 11.8 11.8M11.8 4.2 4.2 11.8" />
        </svg>
      );
    case "spark":
      return (
        <svg {...common}>
          <path d="M8 2.2 9.4 6.6 13.8 8 9.4 9.4 8 13.8 6.6 9.4 2.2 8 6.6 6.6 8 2.2Z" />
        </svg>
      );
    case "alert":
      return (
        <svg {...common}>
          <path d="M8 2.5 14 13H2L8 2.5Z" />
          <path d="M8 6.4v2.8M8 11.2h.01" />
        </svg>
      );
    case "dot":
      return (
        <svg {...common} fill="currentColor" stroke="none">
          <circle cx="8" cy="8" r="3.5" />
        </svg>
      );
    case "lock":
      return (
        <svg {...common}>
          <rect x="3.5" y="7.2" width="9" height="6.3" rx="1.5" />
          <path d="M5.5 7.2V5.3a2.5 2.5 0 0 1 5 0v1.9" />
        </svg>
      );
  }
}

export interface StatusChipProps {
  status: StatusType;
  className?: string;
}

export function StatusChip({ status, className = "" }: StatusChipProps) {
  const { t } = useLocale();
  const meta = STATUS_META[status];
  return (
    <span
      className={`gymai-chip gymai-chip--${meta.tone} ${className}`.trim()}
      data-status={status}
    >
      <StatusIcon name={meta.icon} />
      <span>{t(meta.label, meta.labelEn)}</span>
    </span>
  );
}
