import { lazy, Suspense, useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import type { CameraPresetId } from "../../shared/components/GymLab3D";
import { useLocale, type Locale } from "../../shared/i18n/LocaleContext";
import { resolveWorkoutVideoUrl } from "../video/workoutVideoCatalog";
import {
  GlidePillTabs,
  MonotoneShineBorder,
  SegmentedMeter,
  SlidingNumber,
} from "../../shared/ui/MotionPrimitives";

const GymLab3D = lazy(() => import("../../shared/components/GymLab3D"));

export type LabExerciseId = "squat" | "bench" | "deadlift";

export interface LabMetric {
  id: string;
  label: string;
  /** Clear target threshold shown beside metric, e.g. "Chuẩn ≤ 90°" */
  targetLabel: string;
  /** Plain-language status at bottom peak, e.g. "Đạt chuẩn" or "Cần chỉnh" */
  statusLabel: string;
  /** Formatted display value at bottom of rep (50%) */
  value: string;
  /** Numeric value at top of rep (0% / 100%) */
  topNum: number;
  /** Numeric value at bottom of rep (50%) */
  bottomNum: number;
  unit: string;
  decimals?: number;
  cue: string;
  alert?: boolean;
  /** Coordinates at top of rep (0% / 100%) on 600x360 viewport */
  topX: number;
  topY: number;
  /** Coordinates at bottom of rep (50%) on 600x360 viewport */
  bottomX: number;
  bottomY: number;
  /** Label placement side to avoid overlapping circle focus ring (r=17) */
  labelSide?: "left" | "right";
}

export interface LabExercisePreset {
  id: LabExerciseId;
  name: string;
  image: string;
  alt: string;
  metrics: [LabMetric, LabMetric, LabMetric];
  /** Skeleton bone connections referencing node keys or fixed anchor points */
  anchorTop: [number, number];
  anchorBottom: [number, number];
}

export const LAB_EXERCISES: Record<LabExerciseId, LabExercisePreset> = {
  squat: {
    id: "squat",
    name: "Squat",
    image: "/exercise-img/Barbell_Squat/1.jpg",
    alt: "Phân tích kỹ thuật Squat trong khung Carbon & Volt Lab",
    anchorTop: [338, 308],
    anchorBottom: [338, 308],
    metrics: [
      {
        id: "hip",
        label: "Độ sâu Hông",
        targetLabel: "Chuẩn ≤ 90°",
        statusLabel: "Đạt chuẩn",
        value: "88°",
        topNum: 164,
        bottomNum: 88,
        unit: "°",
        cue: "Độ sâu hông đạt ngưỡng song song chuẩn (≤ 90°), giữ ngực mở ổn định.",
        topX: 332,
        topY: 162,
        bottomX: 312,
        bottomY: 222,
        labelSide: "left",
      },
      {
        id: "knee",
        label: "Độ lệch Gối",
        targetLabel: "Chuẩn < 8°",
        statusLabel: "Cần chỉnh",
        value: "11°",
        topNum: 2,
        bottomNum: 11,
        unit: "°",
        cue: "Mở nhẹ mũi chân 10° và chủ động đẩy hai gối ra ngoài theo trục mũi chân khi đứng lên.",
        alert: true,
        topX: 354,
        topY: 236,
        bottomX: 376,
        bottomY: 256,
        labelSide: "right",
      },
      {
        id: "tempo",
        label: "Nhịp hạ tạ",
        targetLabel: "Chuẩn 2–4s",
        statusLabel: "Ổn định",
        value: "3,1s",
        topNum: 0.4,
        bottomNum: 3.1,
        unit: "s",
        decimals: 1,
        cue: "Nhịp hạ 2 giây và đẩy lên 1 giây giúp kiểm soát lực ở đáy nhịp tốt hơn.",
        topX: 342,
        topY: 98,
        bottomX: 348,
        bottomY: 164,
        labelSide: "right",
      },
    ],
  },
  bench: {
    id: "bench",
    name: "Bench Press",
    image: "/exercise-img/Barbell_Bench_Press_-_Medium_Grip/0.jpg",
    alt: "Phân tích kỹ thuật Bench Press trong khung Carbon & Volt Lab",
    anchorTop: [222, 162],
    anchorBottom: [222, 162],
    metrics: [
      {
        id: "elbow",
        label: "Góc Khuỷu tay",
        targetLabel: "Chuẩn 45–60°",
        statusLabel: "Cần chỉnh",
        value: "78°",
        topNum: 54,
        bottomNum: 78,
        unit: "°",
        cue: "Khép khuỷu tay về khoảng 55° so với thân người để giảm áp lực lên khớp vai trước.",
        alert: true,
        topX: 326,
        topY: 120,
        bottomX: 338,
        bottomY: 164,
        labelSide: "right",
      },
      {
        id: "depth",
        label: "Độ sâu xuống tạ",
        targetLabel: "Chuẩn ≥ 90%",
        statusLabel: "Đạt chuẩn",
        value: "96%",
        topNum: 18,
        bottomNum: 96,
        unit: "%",
        cue: "Thanh đòn chạm sát ngực giữa gọn gàng, không nảy ngực ở đáy nhịp.",
        topX: 282,
        topY: 122,
        bottomX: 282,
        bottomY: 156,
        labelSide: "left",
      },
      {
        id: "tempo",
        label: "Nhịp hạ tạ",
        targetLabel: "Chuẩn 1,5–3s",
        statusLabel: "Ổn định",
        value: "1,8s",
        topNum: 0.3,
        bottomNum: 1.8,
        unit: "s",
        decimals: 1,
        cue: "Giữ bả vai ghìm chặt xuống ghế suốt pha hạ và đẩy thanh đòn lên đều hai bên.",
        topX: 344,
        topY: 74,
        bottomX: 344,
        bottomY: 118,
        labelSide: "right",
      },
    ],
  },
  deadlift: {
    id: "deadlift",
    name: "Deadlift",
    image: "/exercise-img/Barbell_Deadlift/0.jpg",
    alt: "Phân tích kỹ thuật Deadlift trong khung Carbon & Volt Lab",
    anchorTop: [272, 246],
    anchorBottom: [272, 246],
    metrics: [
      {
        id: "spine",
        label: "Độ cong Lưng dưới",
        targetLabel: "Chuẩn < 10°",
        statusLabel: "Cần chỉnh",
        value: "18°",
        topNum: 4,
        bottomNum: 18,
        unit: "°",
        cue: "Hít sâu gồng bụng và kéo bả vai về sau để khóa lưng thẳng trước khi rời sàn.",
        alert: true,
        topX: 282,
        topY: 126,
        bottomX: 284,
        bottomY: 152,
        labelSide: "left",
      },
      {
        id: "hip",
        label: "Góc Hông",
        targetLabel: "Chuẩn 55–75°",
        statusLabel: "Đạt chuẩn",
        value: "64°",
        topNum: 166,
        bottomNum: 64,
        unit: "°",
        cue: "Góc hông khởi phát tối ưu, giữ thanh đòn đi sát ống chân trong suốt pha kéo.",
        topX: 300,
        topY: 164,
        bottomX: 312,
        bottomY: 190,
        labelSide: "right",
      },
      {
        id: "tempo",
        label: "Nhịp kéo tạ",
        targetLabel: "Chuẩn 1,5–3s",
        statusLabel: "Ổn định",
        value: "2,4s",
        topNum: 0.4,
        bottomNum: 2.4,
        unit: "s",
        decimals: 1,
        cue: "Đạp mạnh gót chân xuống sàn và siết mông khóa hông gọn ở đỉnh nhịp.",
        topX: 266,
        topY: 90,
        bottomX: 266,
        bottomY: 116,
        labelSide: "left",
      },
    ],
  },
};

const LAB_EXERCISES_EN: Record<LabExerciseId, LabExercisePreset> = {
  squat: {
    ...LAB_EXERCISES.squat,
    alt: "Squat technique analysis inside Carbon & Volt Lab viewport",
    metrics: [
      {
        ...LAB_EXERCISES.squat.metrics[0],
        label: "Hip Depth",
        targetLabel: "Target ≤ 90°",
        statusLabel: "Optimal",
        cue: "Hip depth meets the parallel standard (≤ 90°) with a stable torso angle.",
      },
      {
        ...LAB_EXERCISES.squat.metrics[1],
        label: "Knee Valgus",
        targetLabel: "Target < 8°",
        statusLabel: "Needs fix",
        cue: "Turn toes out 10° and actively drive both knees outward over your toes on ascent.",
      },
      {
        ...LAB_EXERCISES.squat.metrics[2],
        label: "Eccentric Tempo",
        targetLabel: "Target 2–4s",
        statusLabel: "Steady",
        value: "3.1s",
        cue: "A 2-second descent and 1-second drive keeps tension controlled out of the hole.",
      },
    ],
  },
  bench: {
    ...LAB_EXERCISES.bench,
    alt: "Bench Press technique analysis inside Carbon & Volt Lab viewport",
    metrics: [
      {
        ...LAB_EXERCISES.bench.metrics[0],
        label: "Elbow Flare",
        targetLabel: "Target 45–60°",
        statusLabel: "Needs fix",
        cue: "Tuck elbows closer to 55° relative to your torso to reduce anterior shoulder load.",
      },
      {
        ...LAB_EXERCISES.bench.metrics[1],
        label: "Bar Depth",
        targetLabel: "Target ≥ 90%",
        statusLabel: "Optimal",
        cue: "Clean mid-chest touch without bouncing off the sternum at the bottom.",
      },
      {
        ...LAB_EXERCISES.bench.metrics[2],
        label: "Eccentric Tempo",
        targetLabel: "Target 1.5–3s",
        statusLabel: "Steady",
        value: "1.8s",
        cue: "Keep shoulder blades retracted on the bench for an even, balanced bar path.",
      },
    ],
  },
  deadlift: {
    ...LAB_EXERCISES.deadlift,
    alt: "Deadlift technique analysis inside Carbon & Volt Lab viewport",
    metrics: [
      {
        ...LAB_EXERCISES.deadlift.metrics[0],
        label: "Lumbar Flex",
        targetLabel: "Target < 10°",
        statusLabel: "Needs fix",
        cue: "Brace your core and pack your lats back to lock a neutral spine before pulling.",
      },
      {
        ...LAB_EXERCISES.deadlift.metrics[1],
        label: "Hip Hinge",
        targetLabel: "Target 55–75°",
        statusLabel: "Optimal",
        cue: "Optimal starting hinge angle; keep the bar gliding close to your shins.",
      },
      {
        ...LAB_EXERCISES.deadlift.metrics[2],
        label: "Pull Tempo",
        targetLabel: "Target 1.5–3s",
        statusLabel: "Steady",
        value: "2.4s",
        cue: "Push through the floor evenly and finish with a crisp glute lockout at the top.",
      },
    ],
  },
};

const LAB_BY_LOCALE: Record<Locale, Record<LabExerciseId, LabExercisePreset>> = {
  vi: LAB_EXERCISES,
  en: LAB_EXERCISES_EN,
};

const EXERCISE_ORDER: LabExerciseId[] = ["squat", "bench", "deadlift"];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function formatLiveValue(metric: LabMetric, depthFactor: number, isEn: boolean): string {
  const val = lerp(metric.topNum, metric.bottomNum, depthFactor);
  if (metric.decimals) {
    const fixed = val.toFixed(metric.decimals);
    return `${isEn ? fixed : fixed.replace(".", ",")}${metric.unit}`;
  }
  return `${Math.round(val)}${metric.unit}`;
}

function AnimatedNumber({
  target,
  decimals = 0,
  unit,
  isEn,
}: {
  target: number;
  decimals?: number;
  unit: string;
  isEn: boolean;
}) {
  const reduced = useReducedMotion();
  const [display, setDisplay] = useState<number>(target);
  const currentRef = useRef<number>(target);

  useEffect(() => {
    if (typeof window === "undefined") return;
    EXERCISE_ORDER.forEach((id) => {
      const img = new window.Image();
      img.src = LAB_EXERCISES[id].image;
    });
  }, []);

  useEffect(() => {
    if (reduced || typeof window === "undefined" || typeof requestAnimationFrame === "undefined") {
      currentRef.current = target;
      setDisplay(target);
      return;
    }
    const startVal = currentRef.current;
    const diff = target - startVal;
    if (Math.abs(diff) < 0.01) {
      currentRef.current = target;
      setDisplay(target);
      return;
    }
    let rafId = 0;
    const duration = 180;
    const startTime = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = startVal + diff * eased;
      currentRef.current = next;
      setDisplay(next);
      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, reduced]);

  const formatted = decimals
    ? (isEn ? display.toFixed(decimals) : display.toFixed(decimals).replace(".", ","))
    : String(Math.round(display));
  return <>{`${formatted}${unit}`}</>;
}

export interface InteractiveBiomechanicsLabProps {
  initialExercise?: LabExerciseId;
}

export function InteractiveBiomechanicsLab({
  initialExercise = "squat",
}: InteractiveBiomechanicsLabProps) {
  const { locale, t } = useLocale();
  const isEn = locale === "en";
  const reduced = useReducedMotion();
  const labRef = useRef<HTMLDivElement | null>(null);
  const labVideoRef = useRef<HTMLVideoElement | null>(null);

  const [activeId, setActiveId] = useState<LabExerciseId>(initialExercise);
  const [aiEnabled, setAiEnabled] = useState<boolean>(true);
  const [selectedMetricIdx, setSelectedMetricIdx] = useState<number>(1);
  const [repPhase, setRepPhase] = useState<number>(50);
  const [playing, setPlaying] = useState<boolean>(false);
  const [videoFailed, setVideoFailed] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<"3d" | "2d">(() =>
    typeof window !== "undefined" ? "3d" : "2d"
  );
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>("threeQuarter");
  const [cameraPresetNonce, setCameraPresetNonce] = useState<number>(0);
  const [pointer, setPointer] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  const handleWebGLFallback = useCallback(() => {
    setViewMode("2d");
  }, []);

  const selectCameraPreset = (preset: CameraPresetId) => {
    setCameraPreset(preset);
    setCameraPresetNonce((n) => n + 1);
  };

  const { scrollYProgress } = useScroll({
    target: labRef,
    offset: ["start end", "center center"],
  });
  const scrollScale = useTransform(scrollYProgress, [0, 1], [0.97, 1]);
  const scrollOpacity = useTransform(scrollYProgress, [0, 1], [0.85, 1]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    EXERCISE_ORDER.forEach((id) => {
      const img = new window.Image();
      img.src = LAB_EXERCISES[id].image;
    });
  }, []);

  const videoActiveIn2D = typeof window !== "undefined" && viewMode === "2d" && !videoFailed;

  useEffect(() => {
    if (!playing || reduced || typeof window === "undefined") return;
    let rafId = 0;
    if (videoActiveIn2D) {
      const syncFromVideo = () => {
        const vid = labVideoRef.current;
        if (vid && Number.isFinite(vid.duration) && vid.duration > 0) {
          setRepPhase((vid.currentTime / vid.duration) * 100);
        }
        rafId = requestAnimationFrame(syncFromVideo);
      };
      rafId = requestAnimationFrame(syncFromVideo);
      return () => cancelAnimationFrame(rafId);
    }
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setRepPhase((prev) => (prev + dt * 34) % 100);
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [playing, reduced, videoActiveIn2D]);

  const exercises = LAB_BY_LOCALE[locale];
  const current = exercises[activeId];
  const activeMetric = current.metrics[selectedMetricIdx] ?? current.metrics[0];
  const currentVideoUrl = resolveWorkoutVideoUrl(
    undefined,
    activeId === "bench" ? "BENCH_PRESS" : activeId === "deadlift" ? "DEADLIFT" : "SQUAT"
  );

  useEffect(() => {
    setVideoFailed(false);
  }, [activeId]);

  useEffect(() => {
    const vid = labVideoRef.current;
    if (!vid || viewMode !== "2d" || videoFailed) return;
    if (playing && !reduced) {
      void vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [playing, viewMode, reduced, currentVideoUrl, videoFailed]);

  // Smooth rep cycle: 0% = top, 50% = bottom peak, 100% = top lockout
  const depthFactor = Math.sin((repPhase / 100) * Math.PI);
  // While playing continuously, lock metric evaluation to bottom peak (depthFactor = 1)
  // so digits stay readable instead of spinning at 60fps; when paused/scrubbing, inspect exact frame.
  const displayDepthFactor = playing ? 1 : depthFactor;
  const atFaultZone = (playing ? true : depthFactor >= 0.72);

  const livePoints = current.metrics.map((m) => ({
    ...m,
    cx: lerp(m.topX, m.bottomX, depthFactor),
    cy: lerp(m.topY, m.bottomY, depthFactor),
    liveNum: lerp(m.topNum, m.bottomNum, displayDepthFactor),
    liveText: formatLiveValue(m, displayDepthFactor, isEn),
    isFaultActive: Boolean(m.alert && atFaultZone),
  }));

  const anchorX = lerp(current.anchorTop[0], current.anchorBottom[0], depthFactor);
  const anchorY = lerp(current.anchorTop[1], current.anchorBottom[1], depthFactor);

  const handleExerciseChange = (next: LabExerciseId) => {
    setActiveId(next);
    setRepPhase(50);
    const alertIndex = exercises[next].metrics.findIndex((m) => m.alert);
    setSelectedMetricIdx(alertIndex >= 0 ? alertIndex : 0);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setPointer({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  return (
    <motion.div
      ref={labRef}
      data-active-exercise={current.id}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setPointer((prev) => ({ ...prev, active: false }))}
      className="relative rounded-xl"
      style={{
        scale: reduced ? 1 : scrollScale,
        opacity: reduced ? 1 : scrollOpacity,
        boxShadow: pointer.active
          ? `0 0 0 1px rgba(0, 153, 255, 0.25)`
          : "none",
      }}
    >
      <MonotoneShineBorder borderRadius={12}>
        <div
          className="rounded-[11px] overflow-hidden select-none"
          style={{
            background: "var(--lab-void)",
            color: "var(--lab-ink)",
            userSelect: "none",
            WebkitUserSelect: "none",
          }}
        >
          {/* Minimal top bar: 2-layer GlidePillTabs + AI toggle switch */}
          <div
            className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b"
            style={{
              background: "var(--lab-surface)",
              borderColor: "var(--lab-border)",
            }}
          >
            <GlidePillTabs
              ariaLabel={t("Chọn bài tập phân tích", "Select exercise to analyze")}
              active={activeId}
              onChange={handleExerciseChange}
              darkSurface
              options={EXERCISE_ORDER.map((id) => ({
                id,
                label: exercises[id].name,
              }))}
            />

          <button
            type="button"
            role="switch"
            aria-checked={aiEnabled}
            onClick={() => setAiEnabled((prev) => !prev)}
            className="inline-flex items-center gap-2.5 text-sm font-medium cursor-pointer"
            style={{
              minHeight: 36,
              padding: "4px 2px",
              background: "transparent",
              border: "none",
              color: "var(--lab-ink)",
            }}
          >
            <span style={{ color: "#A1A1AA", fontSize: 13 }}>
              {t("Phân tích AI:", "AI Analysis:")}
            </span>
            <span
              style={{
                color: aiEnabled ? "var(--brand-volt)" : "#A1A1AA",
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {aiEnabled ? t("Bật", "On") : t("Tắt", "Off")}
            </span>
            <span
              aria-hidden="true"
              style={{
                width: 38,
                height: 22,
                borderRadius: 9999,
                padding: 2,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: aiEnabled ? "flex-end" : "flex-start",
                background: aiEnabled ? "var(--brand-volt)" : "#262626",
                border: "1px solid rgba(255,255,255,0.16)",
                transition: "background-color var(--ease-ui)",
              }}
            >
              <span
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: "50%",
                  background: aiEnabled ? "#141413" : "#A1A1AA",
                }}
              />
            </span>
          </button>
        </div>

        {/* Dedicated 3D Camera Preset Sub-bar & 3D/2D Toggle (never overlaps viewport) */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b"
          style={{
            background: "#0E0E10",
            borderColor: "rgba(255,255,255,0.08)",
          }}
        >
          <div className="inline-flex flex-wrap items-center gap-1.5">
            {viewMode === "3d" && (
              <GlidePillTabs
                ariaLabel={t("Chọn góc camera 3D", "Select 3D camera angle")}
                active={cameraPreset}
                onChange={selectCameraPreset}
                darkSurface
                options={[
                  { id: "front", label: isEn ? "Front" : "Chính diện" },
                  { id: "side", label: isEn ? "Side 90°" : "Nghiêng 90°" },
                  { id: "threeQuarter", label: isEn ? "3/4 View" : "Góc 3/4" },
                ]}
              />
            )}
          </div>

          <button
            type="button"
            onClick={() => setViewMode((m) => (m === "3d" ? "2d" : "3d"))}
            className="rounded-md border px-2.5 text-xs font-medium cursor-pointer"
            style={{
              height: 28,
              minHeight: 28,
              background: "rgba(18, 18, 18, 0.86)",
              borderColor: "rgba(255, 255, 255, 0.16)",
              color: "#F5F5F4",
            }}
          >
            {viewMode === "3d" ? t("Chế độ 2D", "2D Fallback") : t("Phòng Lab 3D", "3D Studio")}
          </button>
        </div>

        {/* Main Lab Viewport: 3D Gym Studio (lazy) with automatic 2D Canvas/SVG fallback */}
        <div
          role="tabpanel"
          aria-label={t(`Khung phân tích ${current.name}`, `${current.name} analysis viewport`)}
          className="relative w-full overflow-hidden"
          style={{
            aspectRatio: "16 / 9",
            maxHeight: 460,
            minHeight: 320,
            background: "var(--lab-void)",
          }}
        >

          {viewMode === "3d" ? (
            <Suspense
              fallback={
                <div
                  className="w-full h-full flex items-center justify-center text-xs"
                  style={{ color: "#A1A1AA", background: "#0A0A0A" }}
                >
                  {t("Đang nạp phòng Lab 3D…", "Loading 3D Gym Studio…")}
                </div>
              }
            >
              <GymLab3D
                exercise={activeId}
                repPhase={repPhase}
                aiEnabled={aiEnabled}
                selectedJointId={activeMetric.id}
                faults={{
                  kneeValgus: activeId === "squat" && atFaultZone,
                  elbowFlare: activeId === "bench" && atFaultZone,
                  backRounding: activeId === "deadlift" && atFaultZone,
                }}
                cameraPreset={cameraPreset}
                cameraPresetNonce={cameraPresetNonce}
                onWebGLFallback={handleWebGLFallback}
              />
            </Suspense>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0 w-full h-full"
              >
                {typeof window !== "undefined" && !videoFailed ? (
                  <video
                    ref={labVideoRef}
                    key={currentVideoUrl}
                    src={currentVideoUrl}
                    poster={current.image}
                    crossOrigin="anonymous"
                    muted
                    loop
                    playsInline
                    onError={() => setVideoFailed(true)}
                    className="w-full h-full object-cover block"
                    style={{
                      opacity: aiEnabled ? 0.78 : 0.96,
                      filter: aiEnabled ? "saturate(0.84) contrast(1.06)" : "none",
                      transition: "opacity var(--ease-view), filter var(--ease-view)",
                    }}
                  />
                ) : (
                  <img
                    src={current.image}
                    alt={current.alt}
                    className="w-full h-full object-cover block"
                    style={{
                      opacity: aiEnabled ? 0.78 : 0.96,
                      filter: aiEnabled ? "saturate(0.84) contrast(1.06)" : "none",
                      transition: "opacity var(--ease-view), filter var(--ease-view)",
                    }}
                  />
                )}
                <div
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: aiEnabled
                      ? "linear-gradient(180deg, rgba(10,10,10,0.22) 0%, rgba(10,10,10,0.56) 100%)"
                      : "linear-gradient(180deg, rgba(10,10,10,0.04) 0%, rgba(10,10,10,0.22) 100%)",
                  }}
                />

                {aiEnabled && videoActiveIn2D && (
                  <div
                    className="absolute top-3 left-3 z-10 inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium pointer-events-none select-none"
                    style={{
                      background: "rgba(18, 18, 18, 0.88)",
                      borderColor: "rgba(184, 242, 44, 0.35)",
                      color: "#F5F5F4",
                    }}
                  >
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: "50%",
                        background: activeMetric.alert && atFaultZone ? "#F87171" : "#B8F22C",
                      }}
                    />
                    <span>
                      {activeMetric.label}: {formatLiveValue(activeMetric, displayDepthFactor, isEn)} ·{" "}
                      {activeMetric.statusLabel}
                    </span>
                  </div>
                )}

                {aiEnabled && !videoActiveIn2D && (
                  <svg
                    viewBox="0 0 600 360"
                    preserveAspectRatio="xMidYMid slice"
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full pointer-events-none select-none"
                    style={{ userSelect: "none", WebkitUserSelect: "none" }}
                  >
                    <line
                      x1={livePoints[0].cx}
                      y1="28"
                      x2={livePoints[0].cx}
                      y2="334"
                      stroke="rgba(184, 242, 44, 0.24)"
                      strokeWidth="1.2"
                      strokeDasharray="4 5"
                    />
                    <line
                      x1={livePoints[2].cx}
                      y1={livePoints[2].cy}
                      x2={livePoints[0].cx}
                      y2={livePoints[0].cy}
                      stroke={livePoints[0].isFaultActive ? "#F87171" : "#B8F22C"}
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                    <line
                      x1={livePoints[0].cx}
                      y1={livePoints[0].cy}
                      x2={livePoints[1].cx}
                      y2={livePoints[1].cy}
                      stroke={livePoints[1].isFaultActive ? "#F87171" : "#B8F22C"}
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                    <line
                      x1={livePoints[1].cx}
                      y1={livePoints[1].cy}
                      x2={anchorX}
                      y2={anchorY}
                      stroke="#B8F22C"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                    />
                    <circle cx={anchorX} cy={anchorY} r="4.5" fill="#E5E5E5" stroke="#0A0A0A" strokeWidth="1.4" />
                    {livePoints.map((pt, idx) => {
                      const isSelected = idx === selectedMetricIdx;
                      const fill = isSelected ? "#0099FF" : pt.isFaultActive ? "#F87171" : "#B8F22C";
                      const labelText = `${pt.liveText} ${pt.label}`;
                      const pillW = Math.max(82, labelText.length * 7.6 + 18);
                      const pillH = 24;
                      const isLeft = pt.labelSide === "left";
                      const pillX = isLeft ? pt.cx - 26 - pillW : pt.cx + 26;
                      const pillY = pt.cy - pillH / 2;

                      return (
                        <g key={pt.id}>
                          {isSelected && (
                            <circle
                              cx={pt.cx}
                              cy={pt.cy}
                              r="17"
                              fill="rgba(0, 153, 255, 0.16)"
                              stroke="#0099FF"
                              strokeWidth="1.8"
                            />
                          )}
                          <circle
                            cx={pt.cx}
                            cy={pt.cy}
                            r={isSelected ? "6.5" : "5.2"}
                            fill={fill}
                            stroke="#0A0A0A"
                            strokeWidth="1.6"
                          />
                          <rect
                            x={pillX}
                            y={pillY}
                            width={pillW}
                            height={pillH}
                            rx="6"
                            fill="rgba(18, 18, 18, 0.92)"
                            stroke={isSelected ? "#0099FF" : "rgba(255, 255, 255, 0.16)"}
                            strokeWidth="1"
                          />
                          <text
                            x={pillX + pillW / 2}
                            y={pillY + pillH / 2 + 4}
                            textAnchor="middle"
                            fill={isSelected ? "#0099FF" : "#F5F5F4"}
                            fontSize="11.5"
                            fontWeight="600"
                            fontFamily="Inter, system-ui, sans-serif"
                            style={{ userSelect: "none", WebkitUserSelect: "none" }}
                          >
                            {labelText}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>

        {/* Rep Timeline Scrubber (Play/Pause + 0%-100%) */}
        <div
          className="px-5 py-3 border-t flex flex-wrap items-center gap-3"
          style={{
            background: "var(--lab-surface)",
            borderColor: "var(--lab-border)",
          }}
        >
          <button
            type="button"
            onClick={() => {
              setPlaying((prev) => !prev);
            }}
            className="inline-flex items-center justify-center rounded-md border px-3 text-xs font-medium cursor-pointer"
            style={{
              height: 30,
              minHeight: 30,
              background: "var(--lab-elevated)",
              borderColor: "var(--lab-border)",
              color: "var(--lab-ink)",
            }}
          >
            {playing ? t("Tạm dừng", "Pause") : t("Phát rep mẫu", "Play rep")}
          </button>

          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(repPhase)}
            onChange={(e) => {
              const nextPhase = Number(e.target.value);
              setPlaying(false);
              setRepPhase(nextPhase);
              const vid = labVideoRef.current;
              if (vid && viewMode === "2d" && Number.isFinite(vid.duration) && vid.duration > 0) {
                vid.currentTime = (nextPhase / 100) * vid.duration;
              }
            }}
            aria-label={t("Tua chu kỳ rep mẫu", "Scrub sample rep timeline")}
            className="flex-1 min-w-[140px] cursor-pointer"
            style={{ accentColor: "var(--brand-volt)" }}
          />

          <span
            className="tabular-nums text-xs font-medium"
            style={{ color: atFaultZone ? "#F87171" : "#A1A1AA", minWidth: 96, textAlign: "right" }}
          >
            {Math.round(repPhase)}% ·{" "}
            {atFaultZone ? t("Đáy rep", "Bottom peak") : t("Pha chuyển", "In motion")}
          </span>
        </div>

        {/* Bottom Lab Readout Strip: hidden when AI is off; readable target + status when AI is on */}
        <div
          className="px-5 py-5 border-t flex flex-col gap-4"
          style={{
            background: "var(--lab-surface)",
            borderColor: "var(--lab-border)",
          }}
        >
          {aiEnabled ? (
            <>
              <div className="flex items-center justify-between gap-2 text-xs" style={{ color: "#A1A1AA" }}>
                <span>
                  {playing
                    ? t(
                        "Đang phát video/3D — chốt chỉ số tại điểm đáy rep để dễ đối chiếu:",
                        "Playing — metrics locked at bottom peak for clear inspection:"
                      )
                    : t(
                        "Đang tạm dừng — kéo thanh tua để kiểm tra góc khớp tại từng thời điểm:",
                        "Paused — scrub timeline to inspect joint angles at any moment:"
                      )}
                </span>
              </div>

              <div
                className="flex flex-wrap items-start gap-x-10 gap-y-4"
                role="group"
                aria-label={t("Chọn thông số khớp để xem hướng dẫn", "Select a joint metric to inspect cue")}
              >
                {livePoints.map((metric, idx) => {
                  const isSelected = idx === selectedMetricIdx;
                  return (
                    <button
                      key={metric.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedMetricIdx(idx)}
                      style={{
                        minHeight: 44,
                        padding: "4px 0",
                        background: "transparent",
                        border: "none",
                        borderBottom: isSelected ? "2px solid #0099FF" : "2px solid transparent",
                        display: "inline-flex",
                        flexDirection: "column",
                        alignItems: "flex-start",
                        gap: 4,
                        cursor: "pointer",
                        textAlign: "left",
                        transition: "border-color var(--ease-ui), opacity var(--ease-ui)",
                      }}
                    >
                      <div className="inline-flex items-baseline gap-2.5">
                        <span
                          className="tabular-nums"
                          style={{
                            fontSize: "clamp(24px, 3vw, 32px)",
                            fontWeight: 600,
                            letterSpacing: "-0.025em",
                            lineHeight: 1.05,
                            color: isSelected
                              ? "#0099FF"
                              : metric.isFaultActive
                                ? "#F87171"
                                : "var(--brand-volt)",
                          }}
                        >
                          <SlidingNumber
                            value={metric.liveNum}
                            decimals={metric.decimals ?? 0}
                            decimalSeparator={isEn ? "." : ","}
                            unit={metric.unit}
                          />
                        </span>
                        <span
                          style={{
                            fontSize: 14,
                            fontWeight: 600,
                            color: isSelected ? "var(--lab-ink)" : "#E5E5E5",
                          }}
                        >
                          {metric.label}
                        </span>
                      </div>
                      <span
                        className="tabular-nums"
                        style={{
                          fontSize: 12,
                          fontWeight: 500,
                          color: metric.isFaultActive ? "#FCA5A5" : "#A1A1AA",
                        }}
                      >
                        {metric.targetLabel} · {metric.statusLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              <SegmentedMeter
                darkSurface
                label={t(
                  `Ngưỡng kỹ thuật · ${activeMetric.label} (${activeMetric.targetLabel})`,
                  `Technique threshold · ${activeMetric.label} (${activeMetric.targetLabel})`
                )}
                valueText={`${formatLiveValue(activeMetric, displayDepthFactor, isEn)} · ${activeMetric.statusLabel}`}
                percent={
                  activeMetric.alert
                    ? Math.min(96, 18 + displayDepthFactor * 74)
                    : Math.min(82, 16 + displayDepthFactor * 48)
                }
                zones={[
                  { label: t("Đạt chuẩn", "Optimal"), tone: "ok", widthPct: 48 },
                  { label: t("Cảnh báo", "Caution"), tone: "warn", widthPct: 26 },
                  { label: t("Lỗi kỹ thuật", "Fault"), tone: "fault", widthPct: 26 },
                ]}
              />

              <p
                aria-live="polite"
                style={{
                  margin: 0,
                  fontSize: 15,
                  lineHeight: 1.55,
                  color: "var(--lab-ink)",
                  maxWidth: 760,
                }}
              >
                {activeMetric.cue}
              </p>
            </>
          ) : (
            <p
              aria-live="polite"
              style={{
                margin: 0,
                fontSize: 14,
                lineHeight: 1.55,
                color: "#A1A1AA",
                maxWidth: 760,
              }}
            >
              {t(
                "Phân tích AI đang tắt — chỉ hiển thị video/mô hình tập gốc. Bật công tắc 'Phân tích AI' ở góc trên để xem chỉ số khớp và hướng dẫn sửa kỹ thuật.",
                "AI Analysis is off — showing the clean video/model only. Turn 'AI Analysis' on above to inspect joint checks and correction cues."
              )}
            </p>
          )}
        </div>
        </div>
      </MonotoneShineBorder>
    </motion.div>
  );
}
