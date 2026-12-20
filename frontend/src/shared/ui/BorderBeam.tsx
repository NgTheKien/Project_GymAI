import type { CSSProperties, ReactNode } from "react";

interface BorderBeamProps {
  children: ReactNode;
  className?: string;
  radius?: number;
  active?: boolean;
}

export function BorderBeam({
  children,
  className = "",
  radius = 12,
  active = true,
}: BorderBeamProps) {
  return (
    <div
      className={`gf-border-beam ${active ? "gf-border-beam--active" : ""} ${className}`.trim()}
      style={{ "--gf-beam-radius": `${radius}px` } as CSSProperties}
    >
      <span className="gf-border-beam__track" aria-hidden="true" />
      <div className="gf-border-beam__inner">{children}</div>
    </div>
  );
}
