import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { describe, expect, it } from "vitest";
import { MuscleJointMap } from "../../shared/components/MuscleJointMap";
import { RepRhythmBar, type RepRhythmItem } from "../../shared/components/RepRhythmBar";
import { StickyScrollytelling } from "./StickyScrollytelling";
import { calculateEpley1RM, StrengthCalculator } from "./StrengthCalculator";

const SAMPLE_REPS: RepRhythmItem[] = [
  { rep: 1, durationSec: 2.6, status: "ok", note: "Độ sâu đạt ngưỡng" },
  { rep: 2, durationSec: 2.7, status: "ok", note: "Nhịp ổn định" },
  { rep: 3, durationSec: 3.1, status: "warn", note: "Gối hơi đổ vào trong ở đáy nhịp" },
  { rep: 4, durationSec: 2.9, status: "ok", note: "Giữ trục gối tốt" },
  { rep: 5, durationSec: 3.8, status: "slow", note: "Pha đứng lên chậm hơn nhịp đầu" },
];

describe("calculateEpley1RM", () => {
  it("computes Epley 1RM accurately for multi-rep and single-rep sets", () => {
    expect(calculateEpley1RM(80, 5)).toBe(93.3);
    expect(calculateEpley1RM(100, 1)).toBe(100);
  });
});

describe("StrengthCalculator", () => {
  it("renders segmented exercises, default Epley calculation, training zones, and register CTA", () => {
    const html = renderToStaticMarkup(
      <StaticRouter location="/">
        <StrengthCalculator />
      </StaticRouter>
    );

    expect(html).toContain("Squat");
    expect(html).toContain("Bench Press");
    expect(html).toContain("Deadlift");
    expect(html).toContain("Mức tạ đang tập (kg)");
    expect(html).toContain("Số lần lặp thực hiện được");
    expect(html).toContain("80 kg × 5 lần → 93,3 kg");
    expect(html).toContain("1RM là mức tạ tối đa");
    expect(html).toContain("Khởi động · 50%");
    expect(html).toContain("Sức mạnh · 85%");
    expect(html).toContain("Tăng cơ · 75%");
    expect(html).toContain("Sửa kỹ thuật · 65%");
    expect(html).toContain("Lưu chỉ số này miễn phí →");
    expect(html).toContain('href="/register"');
  });
});

describe("MuscleJointMap", () => {
  it("renders anatomical Front + Back SVGs and Vietnamese focus captions for all 4 modes", () => {
    const squatHtml = renderToStaticMarkup(<MuscleJointMap focus="squat" />);
    expect(squatHtml).toContain('viewBox="-10 -10 1020 2230"');
    expect(squatHtml).toContain("Mặt trước");
    expect(squatHtml).toContain("Mặt sau");
    expect(squatHtml).toContain("Vùng chịu lực: Đùi trước · Điểm chú ý: Khớp gối");

    const benchHtml = renderToStaticMarkup(<MuscleJointMap focus="bench" />);
    expect(benchHtml).toContain("Vùng chịu lực: Ngực &amp; vai · Điểm chú ý: Khuỷu tay");

    const deadliftHtml = renderToStaticMarkup(<MuscleJointMap focus="deadlift" />);
    expect(deadliftHtml).toContain("Vùng chịu lực: Đùi sau &amp; mông · Điểm chú ý: Lưng dưới");

    const postureHtml = renderToStaticMarkup(<MuscleJointMap focus="posture" />);
    expect(postureHtml).toContain("Vùng kiểm tra: Cổ, vai &amp; cột sống");
  });
});

describe("RepRhythmBar", () => {
  it("renders 5 rep bars with active rep readout formatted in Vietnamese", () => {
    const html = renderToStaticMarkup(<RepRhythmBar reps={SAMPLE_REPS} initialRep={3} />);

    expect(html).toContain("Lần 1");
    expect(html).toContain("Lần 5");
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("Lần 3 · 3,1 giây · Gối hơi đổ vào trong ở đáy nhịp");
  });
});

describe("StickyScrollytelling", () => {
  it("renders all 3 Vietnamese steps and initial sticky visual scene safely without IntersectionObserver", () => {
    const html = renderToStaticMarkup(<StickyScrollytelling />);

    expect(html).toContain('id="quy-trinh"');
    expect(html).toContain("01 · Quét tư thế từ ảnh tại chỗ");
    expect(html).toContain("02 · Chấm lỗi từng nhịp video");
    expect(html).toContain("03 · Huấn luyện viên duyệt &amp; theo dõi tiến độ");
    expect(html).toContain('src="/images/posture-scan.png"');
    expect(html).toContain("Trục tư thế đứng · Phát hiện đầu nhô nhẹ");
  });
});
