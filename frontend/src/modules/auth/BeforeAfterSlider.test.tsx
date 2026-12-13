import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  BiomechanicalHudOverlay,
  type HudExercisePreset,
} from "../../shared/components/BiomechanicalHudOverlay";
import { BeforeAfterSlider } from "./BeforeAfterSlider";

describe("BiomechanicalHudOverlay", () => {
  it.each<[HudExercisePreset, string, string]>([
    ["squat", "Gối · 88°", "88°"],
    ["bench", "Khuỷu tay · 78°", "78°"],
    ["deadlift", "Lưng dưới · 18°", "18°"],
  ])("renders %s preset with viewfinder corners, laser scan, and %s telemetry tag", (preset, tag, angle) => {
    const html = renderToStaticMarkup(<BiomechanicalHudOverlay preset={preset} />);
    expect(html).toContain(`data-hud-preset="${preset}"`);
    expect(html).toContain("gymai-hud-scan");
    expect(html).toContain("gymai-hud-corner--tl");
    expect(html).toContain("gymai-hud-corner--br");
    expect(html).toContain("gymai-hud-reticle");
    expect(html).toContain(tag);
    expect(html).toContain(angle);
  });

  it("applies compact modifier class when compact prop is enabled", () => {
    const html = renderToStaticMarkup(<BiomechanicalHudOverlay preset="squat" compact />);
    expect(html).toContain("gymai-hud-overlay--compact");
    expect(html).toContain("Gối · 88°");
  });
});

describe("BeforeAfterSlider", () => {
  it("renders default 52% split with before/after badges, HUD overlay, and accessible range slider", () => {
    const html = renderToStaticMarkup(<BeforeAfterSlider />);
    expect(html).toContain('data-compare-pos="52"');
    expect(html).toContain("Tự tập không rõ lỗi");
    expect(html).toContain("GymAI chỉ đúng lỗi + PT duyệt");
    expect(html).toContain("MÔ PHỎNG MINH HỌA");
    expect(html).toContain("TỰ TẬP KHÔNG RÕ LỖI");
    expect(html).toContain("Khó tự biết hông hạ đủ sâu hay gối có bị đổ vào trong");
    expect(html).toContain("GYMAI CHỈ ĐÚNG LỖI + PT DUYỆT");
    expect(html).toContain("Phát hiện gối đổ 11° · PT xác nhận");
    expect(html).toContain('clip-path:inset(0 0 0 52%)');
    expect(html).toContain('left:52%');
    expect(html).toContain('type="range"');
    expect(html).toContain('aria-label="Kéo để so sánh trước và sau khi dùng GymAI"');
    expect(html).toContain("Gối · 88°");
  });

  it("supports custom initialPosition prop for slider clipPath and divider alignment", () => {
    const html = renderToStaticMarkup(<BeforeAfterSlider initialPosition={35} />);
    expect(html).toContain('data-compare-pos="35"');
    expect(html).toContain('clip-path:inset(0 0 0 35%)');
    expect(html).toContain('left:35%');
  });
});
