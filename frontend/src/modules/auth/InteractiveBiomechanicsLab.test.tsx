import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { describe, expect, it } from "vitest";
import { CountUpOnView } from "../../shared/components/CountUpOnView";
import {
  InteractiveBiomechanicsLab,
  LAB_EXERCISES,
  type LabExerciseId,
} from "./InteractiveBiomechanicsLab";

function renderLab(initialExercise?: LabExerciseId) {
  return renderToStaticMarkup(
    <StaticRouter location="/">
      <InteractiveBiomechanicsLab initialExercise={initialExercise} />
    </StaticRouter>
  );
}

describe("InteractiveBiomechanicsLab", () => {
  it("renders Squat by default with hero-squat image, metrics, and demo badge", () => {
    const html = renderLab();
    expect(html).toContain('data-active-exercise="squat"');
    expect(html).toContain('src="/images/hero-squat.png"');
    expect(html).toContain("Mô phỏng minh họa");
    expect(html).toContain("Gối đổ vào trong · 88°");
    expect(html).toContain("Độ sâu hông");
    expect(html).toContain("88°");
    expect(html).toContain("Lệch gối");
    expect(html).toContain("11°");
    expect(html).toContain("Nhịp lên tạ");
    expect(html).toContain("3,1s");
    expect(html).toContain("Ngưỡng chuẩn");
    expect(html).toContain("Đo được");
    expect(html).toContain('href="/register"');
    expect(html).toContain("Phân tích bài tập của bạn →");
  });

  it("updates image, joint alert, and telemetry metrics across Squat, Bench Press, and Deadlift", () => {
    const ids: LabExerciseId[] = ["squat", "bench", "deadlift"];
    for (const id of ids) {
      const preset = LAB_EXERCISES[id];
      const html = renderLab(id);

      expect(html).toContain(`data-active-exercise="${id}"`);
      expect(html).toContain(`src="${preset.image}"`);
      expect(html).toContain("Mô phỏng minh họa");
      expect(html).toContain(preset.jointAlert);
      expect(html).toContain(preset.standardRange);
      expect(html).toContain(preset.measuredValue);
      expect(html).toContain(preset.coachingCue);
      for (const metric of preset.metrics) {
        expect(html).toContain(metric.label);
        expect(html).toContain(metric.value);
      }
    }
  });
});

describe("CountUpOnView", () => {
  it("falls back safely to target value with suffix in Node/Vitest without IntersectionObserver", () => {
    const html = renderToStaticMarkup(<CountUpOnView target={33} suffix=" khớp" />);
    expect(html).toContain("tabular-nums");
    expect(html).toContain("33 khớp");

    const zeroHtml = renderToStaticMarkup(<CountUpOnView target={0} suffix=" video rời máy" />);
    expect(zeroHtml).toContain("0 video rời máy");
  });
});
