import type { ReactNode } from "react";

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
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="gf-empty">
      <p className="gf-empty__title">{title}</p>
      {description && <p className="gf-empty__desc">{description}</p>}
    </div>
  );
}
