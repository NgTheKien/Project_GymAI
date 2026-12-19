import { useId, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

export interface BlurRevealProps {
  text: string;
  className?: string;
  style?: React.CSSProperties;
  as?: "h1" | "h2" | "p" | "span";
}

export function BlurReveal({ text, className, style, as = "h1" }: BlurRevealProps) {
  const reduced = useReducedMotion();
  const words = text.split(" ");
  const Tag = as;

  if (reduced) {
    return (
      <Tag className={className} style={style}>
        {text}
      </Tag>
    );
  }

  return (
    <Tag className={className} style={style} aria-label={text}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          aria-hidden="true"
          initial={{ opacity: 0, filter: "blur(8px)", y: 8 }}
          animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
          transition={{
            duration: 0.42,
            delay: Math.min(idx * 0.045, 0.45),
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{ display: "inline-block", marginRight: idx < words.length - 1 ? "0.26em" : 0 }}
        >
          {word}
        </motion.span>
      ))}
    </Tag>
  );
}

export interface SlidingNumberProps {
  value: number;
  decimals?: number;
  decimalSeparator?: "." | ",";
  unit?: string;
  className?: string;
}

function DigitRoller({ digit }: { digit: number }) {
  return (
    <span
      className="inline-block overflow-hidden relative align-baseline"
      style={{ height: "1.12em", width: "0.62em", lineHeight: 1.12 }}
      aria-hidden="true"
    >
      <motion.span
        className="flex flex-col items-center"
        animate={{ y: `-${digit * 10}%` }}
        transition={{ type: "spring", stiffness: 320, damping: 32 }}
        style={{ willChange: "transform" }}
      >
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <span key={n} style={{ height: "1.12em", lineHeight: "1.12em", display: "block" }}>
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export function SlidingNumber({
  value,
  decimals = 0,
  decimalSeparator = ".",
  unit = "",
  className = "",
}: SlidingNumberProps) {
  const reduced = useReducedMotion();
  const safeVal = Number.isFinite(value) ? value : 0;
  const fixed = safeVal.toFixed(decimals);
  const formatted = decimalSeparator === "," ? fixed.replace(".", ",") : fixed;

  if (reduced) {
    return (
      <span className={`tabular-nums ${className}`.trim()}>
        {formatted}
        {unit}
      </span>
    );
  }

  return (
    <span className={`tabular-nums inline-flex items-baseline ${className}`.trim()} aria-label={`${formatted}${unit}`}>
      {formatted.split("").map((ch, idx) => {
        if (ch >= "0" && ch <= "9") {
          return <DigitRoller key={`d-${idx}`} digit={Number(ch)} />;
        }
        return (
          <span key={`c-${idx}`} aria-hidden="true">
            {ch}
          </span>
        );
      })}
      {unit && <span aria-hidden="true">{unit}</span>}
    </span>
  );
}

export interface SegmentedMeterZone {
  label: string;
  tone: "ok" | "warn" | "fault";
  /** Percentage width of this segment (sum = 100) */
  widthPct: number;
}

export interface SegmentedMeterProps {
  label: string;
  valueText: string;
  /** 0..100 position of the marker across the full meter */
  percent: number;
  zones: SegmentedMeterZone[];
  minLabel?: string;
  midLabel?: string;
  maxLabel?: string;
  darkSurface?: boolean;
}

export function SegmentedMeter({
  label,
  valueText,
  percent,
  zones,
  minLabel,
  midLabel,
  maxLabel,
  darkSurface = false,
}: SegmentedMeterProps) {
  const reduced = useReducedMotion();
  const clampedPct = Math.max(2, Math.min(98, Number.isFinite(percent) ? percent : 50));

  const zoneBg = (tone: SegmentedMeterZone["tone"]) => {
    if (tone === "ok") return darkSurface ? "rgba(184, 242, 44, 0.72)" : "#15803D";
    if (tone === "warn") return darkSurface ? "rgba(251, 191, 36, 0.75)" : "#D97706";
    return darkSurface ? "rgba(248, 113, 113, 0.8)" : "#DC2626";
  };

  return (
    <div className="flex flex-col gap-1.5 w-full">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span style={{ color: darkSurface ? "#A1A1AA" : "var(--ink-secondary)", fontWeight: 500 }}>{label}</span>
        <span
          className="tabular-nums font-semibold"
          style={{ color: darkSurface ? "#F5F5F4" : "var(--ink-primary)" }}
        >
          {valueText}
        </span>
      </div>

      <div className="relative py-1">
        <div
          className="flex w-full overflow-hidden rounded-full"
          style={{
            height: 8,
            gap: 2,
            background: darkSurface ? "rgba(255,255,255,0.08)" : "var(--border-hairline)",
          }}
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(clampedPct)}
        >
          {zones.map((z, idx) => (
            <div
              key={`${z.label}-${idx}`}
              title={z.label}
              style={{
                width: `${z.widthPct}%`,
                height: "100%",
                background: zoneBg(z.tone),
              }}
            />
          ))}
        </div>

        <motion.span
          aria-hidden="true"
          animate={{ left: `${clampedPct}%` }}
          transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 360, damping: 32 }}
          style={{
            position: "absolute",
            top: "50%",
            transform: "translate(-50%, -50%)",
            width: 14,
            height: 14,
            borderRadius: "9999px",
            background: darkSurface ? "#F5F5F4" : "#141413",
            border: `2px solid ${darkSurface ? "#0A0A0A" : "#FFFFFF"}`,
            boxShadow: "0 1px 4px rgba(0,0,0,0.35)",
          }}
        />
      </div>

      <div
        className="flex items-center justify-between gap-2 text-[11px] tabular-nums"
        style={{ color: darkSurface ? "#71717A" : "var(--ink-muted)" }}
      >
        <span>{minLabel ?? zones[0]?.label}</span>
        <span>{midLabel ?? zones[1]?.label}</span>
        <span>{maxLabel ?? zones[zones.length - 1]?.label}</span>
      </div>
    </div>
  );
}

export interface GlidePillOption<T extends string> {
  id: T;
  label: string;
}

export interface GlidePillTabsProps<T extends string> {
  options: GlidePillOption<T>[];
  active: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  darkSurface?: boolean;
}

export function GlidePillTabs<T extends string>({
  options,
  active,
  onChange,
  ariaLabel,
  darkSurface = true,
}: GlidePillTabsProps<T>) {
  const uid = useId();
  const reduced = useReducedMotion();
  const [hovered, setHovered] = useState<T | null>(null);

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      onMouseLeave={() => setHovered(null)}
      className="inline-flex flex-wrap items-center gap-1 rounded-lg p-1"
      style={{
        background: darkSurface ? "rgba(255,255,255,0.04)" : "var(--bg-subtle)",
        border: `1px solid ${darkSurface ? "rgba(255,255,255,0.08)" : "var(--border-hairline)"}`,
      }}
    >
      {options.map((opt) => {
        const isActive = opt.id === active;
        const isHovered = hovered === opt.id && !isActive;

        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onMouseEnter={() => setHovered(opt.id)}
            onClick={() => onChange(opt.id)}
            className="relative rounded-md px-3 py-1 text-xs font-medium cursor-pointer"
            style={{
              minHeight: 28,
              color: isActive
                ? darkSurface
                  ? "#141413"
                  : "var(--btn-primary-ink)"
                : darkSurface
                  ? "#E5E5E5"
                  : "var(--ink-secondary)",
              transition: "color 160ms ease",
            }}
          >
            {isHovered && !reduced && (
              <motion.span
                layoutId={`${uid}-hover`}
                aria-hidden="true"
                className="absolute inset-0 rounded-md"
                style={{
                  background: darkSurface ? "rgba(255,255,255,0.09)" : "rgba(20,20,19,0.06)",
                }}
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            {isActive && (
              <motion.span
                layoutId={`${uid}-active`}
                aria-hidden="true"
                className="absolute inset-0 rounded-md"
                style={{
                  background: darkSurface ? "var(--brand-volt)" : "var(--btn-primary)",
                }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 460, damping: 36 }
                }
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function MonotoneShineBorder({
  children,
  className = "",
  borderRadius = 12,
}: {
  children: ReactNode;
  className?: string;
  borderRadius?: number;
}) {
  const reduced = useReducedMotion();

  return (
    <div
      className={`relative p-[1px] ${className}`.trim()}
      style={{
        borderRadius,
        background: "rgba(255,255,255,0.12)",
      }}
    >
      {!reduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{ borderRadius }}
        >
          <div
            style={{
              position: "absolute",
              inset: "-100%",
              background:
                "conic-gradient(from 0deg, transparent 0deg, transparent 300deg, rgba(255,255,255,0.42) 330deg, rgba(184,242,44,0.55) 348deg, transparent 360deg)",
              animation: "gymai-shine-spin 7s linear infinite",
            }}
          />
        </div>
      )}
      <div className="relative z-10" style={{ borderRadius: Math.max(0, borderRadius - 1), overflow: "hidden" }}>
        {children}
      </div>
    </div>
  );
}

export interface CircularStampBadgeProps {
  text: string;
  size?: number;
  tone?: "light" | "dark" | "volt";
  className?: string;
}

export function CircularStampBadge({
  text,
  size = 82,
  tone = "dark",
  className = "",
}: CircularStampBadgeProps) {
  const uid = useId();
  const reduced = useReducedMotion();
  const pathId = `gymai-stamp-path-${uid}`;

  const strokeColor =
    tone === "volt"
      ? "rgba(184, 242, 44, 0.36)"
      : tone === "light"
        ? "rgba(255, 255, 255, 0.24)"
        : "var(--border-strong)";

  const textColor =
    tone === "volt"
      ? "#B8F22C"
      : tone === "light"
        ? "rgba(255, 255, 255, 0.84)"
        : "var(--ink-secondary)";

  const dotColor =
    tone === "volt" ? "#B8F22C" : tone === "light" ? "#B8F22C" : "var(--brand-pine)";

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none pointer-events-none ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        className={reduced ? "" : "gymai-stamp-spin"}
      >
        <defs>
          <path
            id={pathId}
            d="M 50,50 m -36,0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0"
          />
        </defs>
        <circle
          cx="50"
          cy="50"
          r="45"
          fill="none"
          stroke={strokeColor}
          strokeWidth="1"
        />
        <text
          fill={textColor}
          fontSize="7.8"
          fontWeight="600"
          letterSpacing="2.1"
          fontFamily="Inter, system-ui, sans-serif"
        >
          <textPath href={`#${pathId}`} startOffset="0%">
            {text}
          </textPath>
        </text>
      </svg>
      <span
        className="absolute rounded-full"
        style={{
          width: 7,
          height: 7,
          background: dotColor,
        }}
      />
    </div>
  );
}

export interface VoiceWaveIndicatorProps {
  active?: boolean;
  className?: string;
}

const VOICE_BAR_DELAYS = [0, 0.14, 0.28, 0.42, 0.56];

export function VoiceWaveIndicator({ active = true, className = "" }: VoiceWaveIndicatorProps) {
  const reduced = useReducedMotion();

  return (
    <span
      className={`inline-flex items-center gap-[2.5px] ${className}`.trim()}
      style={{ height: 14 }}
      aria-hidden="true"
    >
      {VOICE_BAR_DELAYS.map((delay, idx) => (
        <span
          key={idx}
          className={active && !reduced ? "gymai-voice-bar is-active" : "gymai-voice-bar"}
          style={{
            animationDelay: `${delay}s`,
          }}
        />
      ))}
    </span>
  );
}
