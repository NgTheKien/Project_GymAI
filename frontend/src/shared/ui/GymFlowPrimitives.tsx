import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export type SemanticTone = "neutral" | "accent" | "ok" | "warn" | "danger";

export function SectionCard({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="gf-card">
      <div className="gf-card__head">
        <div>
          <h2 className="gf-card__title">{title}</h2>
          {subtitle && <p className="gf-card__sub">{subtitle}</p>}
        </div>
        {actions && <div className="gf-card__actions">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

export function StatTile({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: SemanticTone;
}) {
  const toneClass = tone === "neutral" ? "" : `gf-stat--${tone}`;
  return (
    <div className={`gf-stat ${toneClass}`}>
      <div className="gf-stat__label">{label}</div>
      <div className="gf-stat__row">
        <div className="gf-stat__val">{value}</div>
        {hint && <span className="gf-stat__hint">{hint}</span>}
      </div>
    </div>
  );
}

export function StatusBadge({
  tone = "neutral",
  dot = true,
  children,
}: {
  tone?: SemanticTone;
  dot?: boolean;
  children: ReactNode;
}) {
  const toneClass = tone === "neutral" ? "" : `gf-badge--${tone}`;
  return (
    <span className={`gf-badge ${toneClass}`}>
      {dot && <span className="gf-badge__dot" aria-hidden="true" />}
      {children}
    </span>
  );
}

export interface TabOption<T extends string> {
  key: T;
  label: string;
  badge?: number;
}

export function SegmentedTabs<T extends string>({
  tabs,
  active,
  onChange,
  rightSlot,
}: {
  tabs: TabOption<T>[];
  active: T;
  onChange: (key: T) => void;
  rightSlot?: ReactNode;
}) {
  return (
    <div className="gf-tabs-bar">
      <div className="gf-tabs" role="tablist">
        {tabs.map((tab) => {
          const isActive = tab.key === active;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`gf-tab ${isActive ? "is-active" : ""}`}
              onClick={() => onChange(tab.key)}
            >
              <span>{tab.label}</span>
              {typeof tab.badge === "number" && tab.badge > 0 && (
                <span className="gf-tab__badge">{tab.badge}</span>
              )}
            </button>
          );
        })}
      </div>
      {rightSlot && <div className="gf-card__actions">{rightSlot}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  actionTo,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  actionTo?: string;
}) {
  return (
    <div className="gf-empty">
      <div
        className="mx-auto mb-2 inline-flex items-center justify-center rounded-full border"
        style={{
          width: 40,
          height: 40,
          borderColor: "var(--border-hairline)",
          background: "var(--bg-surface)",
          color: "var(--ink-secondary)",
        }}
        aria-hidden="true"
      >
        {icon ?? (
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
        )}
      </div>
      <p className="gf-empty__title">{title}</p>
      {description && <p className="gf-empty__desc">{description}</p>}
      {actionLabel && actionTo && (
        <div style={{ marginTop: 12 }}>
          <Link to={actionTo} className="gf-btn gf-btn--primary gf-btn--sm">
            {actionLabel}
          </Link>
        </div>
      )}
      {actionLabel && !actionTo && onAction && (
        <div style={{ marginTop: 12 }}>
          <button type="button" className="gf-btn gf-btn--primary gf-btn--sm" onClick={onAction}>
            {actionLabel}
          </button>
        </div>
      )}
    </div>
  );
}

export function LoadingSkeleton({
  variant = "card",
  height,
  className = "",
}: {
  variant?: "card" | "chart" | "row" | "text";
  height?: number;
  className?: string;
}) {
  const resolvedHeight =
    height ??
    (variant === "chart" ? 240 : variant === "card" ? 132 : variant === "row" ? 48 : 16);

  return (
    <div
      className={`gf-skeleton gf-skeleton--${variant} ${className}`.trim()}
      style={{ height: resolvedHeight }}
      role="status"
      aria-busy="true"
      aria-label="Loading"
    />
  );
}
