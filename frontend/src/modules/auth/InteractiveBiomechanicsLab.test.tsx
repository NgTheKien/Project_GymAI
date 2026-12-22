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
  it("renders Carbon & Volt Lab for Squat by default with AI toggle, Volt skeleton, and 3 unboxed metrics", () => {
    const html = renderLab();
    expect(html).toContain('data-active-exercise="squat"');
    expect(html).toContain('src="/exercise-img/Barbell_Squat/1.jpg"');
    expect(html).toContain("Phân tích AI:");
    expect(html).toContain('type="range"');
    expect(html).toContain("#B8F22C");
    expect(html).toContain("#0099FF");
    expect(html).toContain("88°");
    expect(html).toContain("Hông");
    expect(html).toContain("11°");
    expect(html).toContain("Gối");
    expect(html).toContain("3,1s");
    expect(html).toContain("Nhịp");
  });

  it("renders exercise photo and all 3 metrics across Squat, Bench Press, and Deadlift", () => {
    const ids: LabExerciseId[] = ["squat", "bench", "deadlift"];
    for (const id of ids) {
      const preset = LAB_EXERCISES[id];
      const html = renderLab(id);

      expect(html).toContain(`data-active-exercise="${id}"`);
      expect(html).toContain(`src="${preset.image}"`);
      expect(html).toContain('role="switch"');
      const decodedHtml = html.replace(/&lt;/g, "<").replace(/&gt;/g, ">");
      for (const metric of preset.metrics) {
        expect(decodedHtml).toContain(metric.label);
        expect(decodedHtml).toContain(metric.value);
        expect(decodedHtml).toContain(metric.targetLabel);
        expect(decodedHtml).toContain(metric.statusLabel);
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
