import { useEffect, useRef, useState } from "react";

export interface CountUpOnViewProps {
  target: number;
  suffix?: string;
  durationMs?: number;
}

function shouldSkipAnimation(): boolean {
  if (typeof window === "undefined") return true;
  if (typeof IntersectionObserver === "undefined") return true;
  if (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return true;
  }
  return false;
}

export function CountUpOnView({
  target,
  suffix = "",
  durationMs = 900,
}: CountUpOnViewProps) {
  const [value, setValue] = useState<number>(() =>
    shouldSkipAnimation() || target === 0 ? target : 0
  );
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const hasAnimatedRef = useRef<boolean>(false);

  useEffect(() => {
    if (shouldSkipAnimation() || target === 0) {
      setValue(target);
      return;
    }

    const el = spanRef.current;
    if (!el) return;

    let rafId = 0;
    const startAnimation = () => {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;
      const startTime = performance.now();

      const step = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / Math.max(durationMs, 1), 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        setValue(Math.round(eased * target));
        if (progress < 1) {
          rafId = requestAnimationFrame(step);
        }
      };

      rafId = requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          startAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [target, durationMs]);

  return (
    <span ref={spanRef} className="tabular-nums">
      {value}
      {suffix}
    </span>
  );
}
