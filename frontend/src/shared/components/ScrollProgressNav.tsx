import { useEffect, useState } from "react";

export interface ChapterItem {
  id: string;
  label: string;
}

export const LANDING_CHAPTERS: ChapterItem[] = [
  { id: "tong-quan", label: "Tổng quan" },
  { id: "bai-tap", label: "Thử AI" },
  { id: "so-sanh", label: "So sánh" },
  { id: "tinh-1rm", label: "Tính 1RM" },
  { id: "nhat-ky-thu", label: "Nhật ký" },
  { id: "quy-trinh", label: "Quy trình" },
];

export function ScrollProgressNav() {
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState<string>(LANDING_CHAPTERS[0].id);

  useEffect(() => {
    const updateScroll = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100));
      setProgress(pct);

      const threshold = window.innerHeight * 0.35;
      let current = LANDING_CHAPTERS[0].id;
      for (const chapter of LANDING_CHAPTERS) {
        const el = document.getElementById(chapter.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= threshold) {
          current = chapter.id;
        }
      }
      setActiveId(current);
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
    };
  }, []);

  const handleJump = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  };

  return (
    <>
      <div
        className="gymai-scroll-bar"
        aria-hidden="true"
      >
        <div
          className="gymai-scroll-bar__fill"
          style={{ width: `${progress}%` }}
        />
      </div>

      <nav className="gymai-chapter-rail" aria-label="Mục lục trang chủ">
        {LANDING_CHAPTERS.map((chapter) => {
          const isActive = activeId === chapter.id;
          return (
            <button
              key={chapter.id}
              type="button"
              className={`gymai-chapter-rail__dot ${
                isActive ? "gymai-chapter-rail__dot--active" : ""
              }`}
              aria-label={`Chuyển đến phần ${chapter.label}`}
              aria-current={isActive ? "location" : undefined}
              onClick={() => handleJump(chapter.id)}
            >
              <span className="gymai-chapter-rail__tooltip" aria-hidden="true">
                {chapter.label}
              </span>
              <span className="gymai-chapter-rail__pip" aria-hidden="true" />
            </button>
          );
        })}
      </nav>
    </>
  );
}
