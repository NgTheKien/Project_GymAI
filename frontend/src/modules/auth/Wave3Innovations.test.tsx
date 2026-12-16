import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  Big3SymmetryRadar,
  evaluateBig3Symmetry,
} from "../../shared/components/Big3SymmetryRadar";
import { TempoMetronome } from "../../shared/components/TempoMetronome";
import { WelcomeWizard } from "./WelcomeWizard";

describe("evaluateBig3Symmetry", () => {
  it("returns balanced insight for ideal 4:3:5 ratio (100 / 75 / 125)", () => {
    const res = evaluateBig3Symmetry(100, 75, 125);
    expect(res.squatScore).toBe(100);
    expect(res.benchScore).toBe(100);
    expect(res.deadliftScore).toBe(100);
    expect(res.weakest).toBe("balanced");
    expect(res.insight).toContain("Cân đối");
  });

  it("flags upper-body Bench Press when bench lags behind squat and deadlift (120 / 60 / 140)", () => {
    const res = evaluateBig3Symmetry(120, 60, 140);
    expect(res.squatScore).toBe(100);
    expect(res.benchScore).toBeLessThan(88);
    expect(res.weakest).toBe("bench");
    expect(res.insight).toContain("Bench Press");
  });
});

describe("Wave-3 SSR component renders", () => {
  it("renders Big3SymmetryRadar SVG with ideal 4:3:5 polygon and 3 lift vertices", () => {
    const html = renderToStaticMarkup(
      <Big3SymmetryRadar
        squat1RM={100}
        bench1RM={75}
        deadlift1RM={125}
        activeExercise="squat"
      />
    );

    expect(html).toContain('viewBox="0 0 240 210"');
    expect(html).toContain("Squat");
    expect(html).toContain("Bench Press");
    expect(html).toContain("Deadlift");
    expect(html).toContain("100 kg");
    expect(html).toContain("75 kg");
    expect(html).toContain("125 kg");
    expect(html).toContain("Cân đối");
  });

  it("renders WelcomeWizard dialog when open and returns empty markup when closed", () => {
    const closedHtml = renderToStaticMarkup(
      <WelcomeWizard
        open={false}
        onClose={() => {}}
        initialName="Minh Khang"
        onComplete={async () => {}}
      />
    );
    expect(closedHtml).toBe("");

    const openHtml = renderToStaticMarkup(
      <WelcomeWizard
        open
        onClose={() => {}}
        initialName="Minh Khang"
        onComplete={async () => {}}
      />
    );
    expect(openHtml).toContain('role="dialog"');
    expect(openHtml).toContain('aria-modal="true"');
    expect(openHtml).toContain("Bước 1/3");
    expect(openHtml).toContain("Minh Khang");
    expect(openHtml).toContain("Nam");
    expect(openHtml).toContain("Nữ");
    expect(openHtml).toContain("Khác");
    expect(openHtml).toContain("Năm sinh");
  });

  it("renders TempoMetronome both collapsed by default and expanded with rest presets & 3-1-1 phases", () => {
    const collapsedHtml = renderToStaticMarkup(<TempoMetronome />);
    expect(collapsedHtml).toContain("Nghỉ giữa hiệp");
    expect(collapsedHtml).toContain("3-1-1");
    expect(collapsedHtml).toContain('aria-expanded="false"');

    const expandedHtml = renderToStaticMarkup(<TempoMetronome defaultExpanded />);
    expect(expandedHtml).toContain('aria-expanded="true"');
    expect(expandedHtml).toContain("60s");
    expect(expandedHtml).toContain("90s");
    expect(expandedHtml).toContain("120s");
    expect(expandedHtml).toContain("01:30");
    expect(expandedHtml).toContain("Hạ tạ · 3s");
    expect(expandedHtml).toContain("Giữ đáy · 1s");
    expect(expandedHtml).toContain("Đẩy lên · 1s");
  });
});
