import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const SPOTLIGHT_SELECTOR = [
  ".gymai-why-card",
  ".gymai-sandbox__metric",
  ".gymai-calc__zone-card",
  ".gymai-calc-plan__card",
  ".gymai-compare-live__item",
  ".gymai-bento-card",
  ".gymai-faq-item",
  ".gymai-trust-card",
  ".gymai-scrolly__card",
  ".gymai-studio-step",
].join(", ");

const REVEAL_SELECTOR = [
  "#bai-tap",
  "#so-sanh",
  "#tinh-1rm",
  "#ly-do .gymai-why-card",
  "#quy-trinh",
  "#hoi-dap .gymai-faq-item",
  ".cta-full__inner",
].join(", ");

export function ModernMotionEffects() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduceMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // 1. Floating Glass Navbar khi cuộn trang
    const handleScroll = () => {
      const header = document.querySelector(".gymai-landing-header");
      if (header) {
        header.classList.toggle("gymai-landing-header--scrolled", window.scrollY > 36);
      }
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });

    // 2. Cursor Spotlight trên các thẻ + Hero Parallax
    let rafId = 0;
    const handlePointerMove = (e: PointerEvent) => {
      if (reduceMotion) return;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const target = e.target instanceof Element ? e.target.closest(SPOTLIGHT_SELECTOR) : null;
        if (target instanceof HTMLElement) {
          const rect = target.getBoundingClientRect();
          target.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
          target.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
        }

        const hero = document.querySelector(".gymai-hero-cinematic");
        if (hero instanceof HTMLElement) {
          const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
          const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
          hero.style.setProperty("--hero-px", `${(-nx * 14).toFixed(1)}px`);
          hero.style.setProperty("--hero-py", `${(-ny * 10).toFixed(1)}px`);
        }
      });
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    // 3. Scroll Reveal mượt mà bằng IntersectionObserver (an toàn cho Vitest/JSDOM)
    let observer: IntersectionObserver | null = null;
    if (!reduceMotion && typeof IntersectionObserver !== "undefined") {
      const targets = Array.from(document.querySelectorAll(REVEAL_SELECTOR));
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("gymai-reveal--visible");
              observer?.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.01, rootMargin: "120px 0px 80px 0px" }
      );

      for (const el of targets) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 1.05) {
          el.classList.add("gymai-reveal", "gymai-reveal--visible");
        } else {
          el.classList.add("gymai-reveal");
          observer.observe(el);
        }
      }
    }

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("pointermove", handlePointerMove);
      if (rafId) cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [pathname]);

  return null;
}
