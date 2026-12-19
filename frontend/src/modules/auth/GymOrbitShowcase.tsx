import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { useLocale } from "../../shared/i18n/LocaleContext";

interface OrbitCapability {
  id: string;
  tag: string;
  metric: string;
  title: string;
  detail: string;
}

const RING_RADIUS_PX = 310;
const DEGREES_PER_SECOND = 14;

export function GymOrbitShowcase() {
  const { t } = useLocale();
  const reduced = useReducedMotion();

  const capabilities: OrbitCapability[] = useMemo(
    () => [
      {
        id: "squat",
        tag: "BIG-3 · 01",
        metric: "88°",
        title: t("Squat · Độ sâu hông", "Squat · Hip depth"),
        detail: t("Theo dõi gập hông & độ ổn định gối", "Tracks hip crease & knee alignment"),
      },
      {
        id: "bench",
        tag: "BIG-3 · 02",
        metric: "55°",
        title: t("Bench Press · Khuỷu tay", "Bench Press · Elbow tuck"),
        detail: t("Kiểm soát góc vai & đường đòn", "Monitors shoulder safety & bar path"),
      },
      {
        id: "deadlift",
        tag: "BIG-3 · 03",
        metric: "18°",
        title: t("Deadlift · Lưng trung lập", "Deadlift · Neutral lumbar"),
        detail: t("Cảnh báo sớm gù lưng dưới", "Early lumbar rounding detection"),
      },
      {
        id: "mediapipe",
        tag: "MEDIAPIPE",
        metric: "33",
        title: t("33 khớp 3D trên trình duyệt", "33 browser-native 3D joints"),
        detail: t("Xử lý trực tiếp không cần cài app", "Real-time browser tracking, zero app"),
      },
      {
        id: "privacy",
        tag: "BR-02",
        metric: "0",
        title: t("0 video tải lên server", "0 raw videos uploaded"),
        detail: t("Video gốc nằm hoàn toàn trên thiết bị", "Original video stays strictly on-device"),
      },
      {
        id: "epley",
        tag: "STRENGTH",
        metric: "1RM",
        title: t("Ước tính 1RM & Deload", "Epley 1RM & Deload radar"),
        detail: t("Tính tự động từ câu nhật ký tiếng Việt", "Auto-computed from natural-language logs"),
      },
      {
        id: "pt",
        tag: "COACHING",
        metric: "2D",
        title: t("PT duyệt khung xương", "Coach skeleton review"),
        detail: t("So sánh 2 buổi & ghi chú chuẩn xác", "Side-by-side replay & targeted cues"),
      },
      {
        id: "atlas",
        tag: "LIBRARY",
        metric: "57",
        title: t("57 bài tập & 13 dụng cụ", "57 exercises · 13 tools"),
        detail: t("Hướng dẫn kỹ thuật & lỗi thường gặp", "Form guides & common fault checks"),
      },
    ],
    [t]
  );

  const stageRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const angleRef = useRef(0);
  const hoveredRef = useRef(false);
  const visibleRef = useRef(true);

  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  const stepAngle = 360 / capabilities.length;

  const applyTransforms = useCallback(
    (deg: number) => {
      if (ringRef.current) {
        ringRef.current.style.transform = `rotateX(-6deg) rotateY(${deg}deg)`;
      }
      const radFactor = Math.PI / 180;
      capabilities.forEach((_, idx) => {
        const card = cardRefs.current[idx];
        if (!card) return;
        const cardAngle = idx * stepAngle + deg;
        const facing = Math.cos(cardAngle * radFactor);
        if (facing < -0.15) {
          card.classList.add("is-back");
        } else {
          card.classList.remove("is-back");
        }
      });
    },
    [capabilities, stepAngle]
  );

  useEffect(() => {
    applyTransforms(angleRef.current);
  }, [applyTransforms]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries.some((entry) => entry.isIntersecting);
      },
      { threshold: 0.1 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reduced) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      if (!pausedRef.current && !hoveredRef.current && visibleRef.current && !document.hidden) {
        angleRef.current = (angleRef.current + DEGREES_PER_SECOND * dt) % 360;
        applyTransforms(angleRef.current);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [applyTransforms, reduced]);

  const rotateBy = (delta: number) => {
    angleRef.current = (angleRef.current + delta) % 360;
    applyTransforms(angleRef.current);
  };

  return (
    <section
      className="w-full mx-auto px-6 py-14 md:py-16 border-t"
      style={{ maxWidth: 1280, borderColor: "var(--border-hairline)" }}
      aria-label={t("Hệ sinh thái phân tích GymAI", "GymAI capability orbit")}
    >
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div style={{ maxWidth: 620 }}>
          <span
            className="inline-block text-[11px] font-semibold uppercase tracking-[0.08em] mb-2"
            style={{ color: "var(--brand-pine)" }}
          >
            {t("HỆ THỐNG ĐO LƯỜNG TOÀN DIỆN", "UNIFIED BIOMECHANICS STACK")}
          </span>
          <h2
            style={{
              margin: 0,
              fontSize: "clamp(22px, 2.8vw, 30px)",
              fontWeight: 600,
              letterSpacing: "-0.025em",
              lineHeight: 1.15,
              color: "var(--ink-primary)",
            }}
          >
            {t("Tám chỉ số cốt lõi vận hành cùng một nhịp.", "Eight core signals working in one loop.")}
          </h2>
        </div>

        <div className="hidden md:flex items-center gap-2">
          <button
            type="button"
            onClick={() => rotateBy(stepAngle)}
            className="rounded-md border px-2.5 text-xs font-medium cursor-pointer"
            style={{
              height: 32,
              background: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              color: "var(--ink-primary)",
            }}
            aria-label={t("Xoay sang thẻ trước", "Previous capability card")}
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="rounded-md border px-3 text-xs font-medium cursor-pointer"
            style={{
              height: 32,
              background: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              color: "var(--ink-primary)",
            }}
          >
            {paused ? t("Tiếp tục xoay", "Resume orbit") : t("Tạm dừng", "Pause orbit")}
          </button>
          <button
            type="button"
            onClick={() => rotateBy(-stepAngle)}
            className="rounded-md border px-2.5 text-xs font-medium cursor-pointer"
            style={{
              height: 32,
              background: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              color: "var(--ink-primary)",
            }}
            aria-label={t("Xoay sang thẻ tiếp theo", "Next capability card")}
          >
            →
          </button>
        </div>
      </div>

      {/* Desktop 3D Cylindrical Orbit */}
      <div
        ref={stageRef}
        className="hidden md:flex gymai-orbit-stage"
        onMouseEnter={() => {
          hoveredRef.current = true;
        }}
        onMouseLeave={() => {
          hoveredRef.current = false;
        }}
      >
        <div ref={ringRef} className="gymai-orbit-ring">
          {capabilities.map((item, idx) => (
            <div
              key={item.id}
              ref={(node) => {
                cardRefs.current[idx] = node;
              }}
              className="gymai-orbit-card"
              style={{
                transform: `rotateY(${idx * stepAngle}deg) translateZ(${RING_RADIUS_PX}px)`,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[10px] font-semibold uppercase tracking-[0.08em]"
                  style={{ color: "var(--ink-muted)" }}
                >
                  {item.tag}
                </span>
                <span
                  className="tabular-nums text-lg font-semibold"
                  style={{ color: "var(--brand-pine)" }}
                >
                  {item.metric}
                </span>
              </div>
              <div>
                <h3
                  style={{
                    margin: "0 0 4px",
                    fontSize: 15,
                    fontWeight: 600,
                    lineHeight: 1.25,
                    color: "var(--ink-primary)",
                  }}
                >
                  {item.title}
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: 12.5,
                    lineHeight: 1.45,
                    color: "var(--ink-secondary)",
                  }}
                >
                  {item.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Mobile 390px Crisp Snap Strip */}
      <div className="md:hidden gymai-orbit-strip">
        {capabilities.map((item) => (
          <article key={item.id} className="gymai-orbit-strip__card">
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-[10px] font-semibold uppercase tracking-[0.08em]"
                style={{ color: "var(--ink-muted)" }}
              >
                {item.tag}
              </span>
              <span
                className="tabular-nums text-lg font-semibold"
                style={{ color: "var(--brand-pine)" }}
              >
                {item.metric}
              </span>
            </div>
            <div>
              <h3
                style={{
                  margin: "0 0 4px",
                  fontSize: 15,
                  fontWeight: 600,
                  lineHeight: 1.25,
                  color: "var(--ink-primary)",
                }}
              >
                {item.title}
              </h3>
              <p
                style={{
                  margin: 0,
                  fontSize: 12.5,
                  lineHeight: 1.45,
                  color: "var(--ink-secondary)",
                }}
              >
                {item.detail}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
