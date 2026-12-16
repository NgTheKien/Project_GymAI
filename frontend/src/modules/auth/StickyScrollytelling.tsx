import { useEffect, useRef, useState } from "react";
import { BiomechanicalHudOverlay } from "../../shared/components/BiomechanicalHudOverlay";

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

const SCROLLY_STEPS: ScrollyStep[] = [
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
      "Gửi khung xương 2D gọn nhẹ cho PT phụ trách xác nhận kỹ thuật, ghi nhật ký bằng một câu tiếng Việt và theo dõi mức tạ tối đa tăng đều qua từng tuần.",
    image: "/images/bench-press.png",
    imageAlt: "Huấn luyện viên duyệt kỹ thuật bài tập Bench Press và theo dõi tiến độ",
    overlayTitle: "PT Trần Minh Quân đã duyệt · Mức tối đa ước tính 93,3 kg",
    overlaySub: "Đồng bộ nhật ký tập luyện và biểu đồ sức mạnh theo tuần",
  },
];

export function StickyScrollytelling() {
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

  const current = SCROLLY_STEPS[activeIndex] ?? SCROLLY_STEPS[0];

  return (
    <section
      id="quy-trinh"
      className="gymai-scrolly"
      aria-labelledby="gymai-scrolly-heading"
    >
      <div className="gymai-scrolly__inner">
        <div className="gymai-scrolly__header">
          <div className="gymai-scrolly__eyebrow">Quy trình 3 bước</div>
          <h2 id="gymai-scrolly-heading" className="gymai-scrolly__title">
            Từ kiểm tra tư thế đến nâng tạ chuẩn cùng huấn luyện viên
          </h2>
          <p className="gymai-scrolly__sub">
            Cuộn xuống hoặc chạm vào từng bước để xem cách GymAI đồng hành xuyên suốt buổi tập của
            bạn.
          </p>
        </div>

        <div className="gymai-scrolly__grid">
          {/* Left column: 3 generous interactive step cards */}
          <div className="gymai-scrolly__steps" role="list" aria-label="Các bước quy trình GymAI">
            {SCROLLY_STEPS.map((step, index) => {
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
                  <span>Bước 0{activeIndex + 1} / 03</span>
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
