import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  BlurReveal,
  GlidePillTabs,
  MonotoneShineBorder,
  SegmentedMeter,
  SlidingNumber,
} from "./MotionPrimitives";

describe("MotionPrimitives", () => {
  it("renders BlurReveal words cleanly", () => {
    const html = renderToStaticMarkup(
      <BlurReveal text="Precision gym biomechanics" as="h1" />
    );
    expect(html).toContain("Precision");
    expect(html).toContain("gym");
    expect(html).toContain("biomechanics");
  });

  it("renders SlidingNumber with decimal separator and unit", () => {
    const html = renderToStaticMarkup(
      <SlidingNumber value={93.3} decimals={1} decimalSeparator="," unit=" kg" />
    );
    expect(html).toContain("93,3 kg");
  });

  it("renders SegmentedMeter with meter role and zone labels", () => {
    const html = renderToStaticMarkup(
      <SegmentedMeter
        label="Góc gối"
        valueText="11°"
        percent={78}
        zones={[
          { label: "Đạt chuẩn", tone: "ok", widthPct: 45 },
          { label: "Cảnh báo", tone: "warn", widthPct: 30 },
          { label: "Lỗi kỹ thuật", tone: "fault", widthPct: 25 },
        ]}
      />
    );
    expect(html).toContain('role="meter"');
    expect(html).toContain("11°");
    expect(html).toContain("Đạt chuẩn");
    expect(html).toContain("Lỗi kỹ thuật");
  });

  it("renders GlidePillTabs with active tab selected", () => {
    const html = renderToStaticMarkup(
      <GlidePillTabs
        ariaLabel="Bài tập"
        active="squat"
        onChange={() => {}}
        options={[
          { id: "squat", label: "Squat" },
          { id: "bench", label: "Bench Press" },
        ]}
      />
    );
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain("Bench Press");
  });

  it("renders MonotoneShineBorder wrapper around child content", () => {
    const html = renderToStaticMarkup(
      <MonotoneShineBorder>
        <div>Lab Viewport</div>
      </MonotoneShineBorder>
    );
    expect(html).toContain("Lab Viewport");
  });
});
