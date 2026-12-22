import { useEffect, useRef, useState } from "react";
import { BiomechanicalHudOverlay } from "../../shared/components/BiomechanicalHudOverlay";
import { useLocale, type Locale } from "../../shared/i18n/LocaleContext";

export interface ScrollyStep {
  id: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  overlayTitle: string;
  overlaySub: string;
  showSquatHud?: boolean;
}

const SCROLLY_STEPS_BY_LOCALE: Record<Locale, ScrollyStep[]> = {
  vi: [
    {
      id: "step-1",
      title: "01 · Quét tư thế từ ảnh tại chỗ",
      description:
        "Chụp một bức ảnh đứng thẳng hoặc góc nghiêng ngay trên điện thoại. Trình duyệt tự trích xuất 33 điểm khớp để đo độ lệch vai, đầu và cột sống mà không gửi ảnh gốc lên mạng.",
      image: "/images/posture-scan.png",
      imageAlt: "Quét tư thế đứng thẳng với trục kiểm tra cân bằng hình thể",
      overlayTitle: "Trục tư thế đứng · Phát hiện đầu nhô nhẹ",
      overlaySub: "Xử lý trực tiếp trên trình duyệt · 0 ảnh rời khỏi thiết bị",
    },
    {
      id: "step-2",
      title: "02 · Chấm lỗi từng nhịp video",
      description:
        "Phân tích rõ từng lần lặp cho Squat, Bench Press và Deadlift: nhịp nào đạt ngưỡng chuẩn, nhịp nào gối đổ hoặc lưng cong, kèm gợi ý chỉnh ngay cho hiệp tiếp theo.",
      image: "/images/hero-squat.png",
      imageAlt: "Phân tích kỹ thuật từng nhịp bài tập Squat với khung xương AI",
      overlayTitle: "Squat · 3 lần chuẩn · 2 lần cần chỉnh gối",
      overlaySub: "Đo góc khớp & nhịp lặp tự động theo thời gian thực",
      showSquatHud: true,
    },
    {
      id: "step-3",
      title: "03 · Huấn luyện viên duyệt & theo dõi tiến độ",
      description:
        "Gửi khung xương 2D gọn nhẹ cho PT phụ trách xác nhận kỹ thuật, ghi nhật ký bằng một câu tiếng Việt và theo dõi mức tạ tăng đều qua từng tuần.",
      image: "/images/bench-press.png",
      imageAlt: "Huấn luyện viên duyệt kỹ thuật bài tập Bench Press và theo dõi tiến độ",
      overlayTitle: "PT Trần Minh Quân đã duyệt · Khối lượng buổi tập ổn định",
      overlaySub: "Đồng bộ nhật ký tập luyện và biểu đồ sức mạnh theo tuần",
    },
  ],
  en: [
    {
      id: "step-1",
      title: "01 · On-device posture scan from photo",
      description:
        "Snap a front or side standing photo right on your phone. Your browser extracts 33 landmarks to measure shoulder tilt, forward head offset, and alignment without uploading raw images.",
      image: "/images/posture-scan.png",
      imageAlt: "Standing posture scan with alignment axis",
      overlayTitle: "Standing axis · Mild forward head detected",
      overlaySub: "Processed locally in browser · 0 photos leave device",
    },
    {
      id: "step-2",
      title: "02 · Rep-by-rep video fault scoring",
      description:
        "Break down each rep across Squat, Bench Press, and Deadlift: which reps meet angle thresholds, where knees cave or spine rounds, plus immediate cues for your next set.",
      image: "/images/hero-squat.png",
      imageAlt: "AI skeleton analysis for each Squat repetition",
      overlayTitle: "Squat · 3 clean reps · 2 knee-valgus alerts",
      overlaySub: "Automated joint angles & tempo cadence tracking",
      showSquatHud: true,
    },
    {
      id: "step-3",
      title: "03 · Trainer sign-off & progression tracking",
      description:
        "Send lightweight 2D pose data to your trainer for review, log workouts with natural text, and monitor steady weekly progression.",
      image: "/images/bench-press.png",
      imageAlt: "Trainer reviewing Bench Press technique and progression",
      overlayTitle: "Trainer approved · Stable weekly workload",
      overlaySub: "Synced with workout logs and weekly progress charts",
    },
  ],
};

export function StickyScrollytelling() {
  const { locale, t } = useLocale();
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idxAttr = entry.target.getAttribute("data-step-index");
            if (idxAttr !== null) {
              const parsed = Number(idxAttr);
              if (!Number.isNaN(parsed)) {
                setActiveIndex(parsed);
              }
            }
          }
        }
      },
      {
        rootMargin: "-35% 0px -45% 0px",
        threshold: 0.2,
      }
    );

    cardRefs.current.forEach((node) => {
      if (node) observer.observe(node);
    });

    return () => observer.disconnect();
  }, []);

  const steps = SCROLLY_STEPS_BY_LOCALE[locale];
  const current = steps[activeIndex] ?? steps[0];

  return (
    <section
      id="quy-trinh"
      className="gymai-scrolly"
      aria-labelledby="gymai-scrolly-heading"
    >
      <div className="gymai-scrolly__inner">
        <div className="gymai-scrolly__header">
          <div className="gymai-scrolly__eyebrow">{t("Quy trình 3 bước", "3-step workflow")}</div>
          <h2 id="gymai-scrolly-heading" className="gymai-scrolly__title">
            {t(
              "Từ kiểm tra tư thế đến nâng tạ chuẩn cùng huấn luyện viên",
              "From posture check to clean lifts with your trainer"
            )}
          </h2>
          <p className="gymai-scrolly__sub">
            {t(
              "Cuộn xuống hoặc chạm vào từng bước để xem cách GymAI đồng hành xuyên suốt buổi tập của bạn.",
              "Scroll or click each step to see how GymAI guides your entire training session."
            )}
          </p>
        </div>

        <div className="gymai-scrolly__grid">
          {/* Left column: 3 generous interactive step cards */}
          <div className="gymai-scrolly__steps" role="list" aria-label={t("Các bước quy trình GymAI", "GymAI workflow steps")}>
            {steps.map((step, index) => {
              const isActive = index === activeIndex;
              return (
                <button
                  key={step.id}
                  ref={(el) => {
                    cardRefs.current[index] = el;
                  }}
                  type="button"
                  role="listitem"
                  data-step-index={index}
                  aria-pressed={isActive}
                  className={`gymai-scrolly__card ${
                    isActive ? "gymai-scrolly__card--active" : ""
                  }`}
                  onClick={() => setActiveIndex(index)}
                  onFocus={() => setActiveIndex(index)}
                >
                  <div className="gymai-scrolly__card-bar" aria-hidden="true" />
                  <h3 className="gymai-scrolly__card-title">{step.title}</h3>
                  <p className="gymai-scrolly__card-desc">{step.description}</p>
                </button>
              );
            })}
          </div>

          {/* Right column: Sticky 1px-bordered visual viewport */}
          <div className="gymai-scrolly__sticky-col">
            <div
              className="gymai-scrolly__viewport gymai-photo-dark-surface"
              data-active-step={activeIndex + 1}
            >
              <img
                key={current.id}
                src={current.image}
                alt={current.imageAlt}
                className="gymai-scrolly__img"
              />
              {current.showSquatHud && <BiomechanicalHudOverlay preset="squat" compact />}

              <div className="gymai-scrolly__overlay" aria-live="polite">
                <div className="gymai-scrolly__overlay-pill">
                  <span className="gymai-pulse-dot" aria-hidden="true" />
                  <span>{t(`Bước 0${activeIndex + 1} / 03`, `Step 0${activeIndex + 1} / 03`)}</span>
                </div>
                <div className="gymai-scrolly__overlay-title">{current.overlayTitle}</div>
                <div className="gymai-scrolly__overlay-sub">{current.overlaySub}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
