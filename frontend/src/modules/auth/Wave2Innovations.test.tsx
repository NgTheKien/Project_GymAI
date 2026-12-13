import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { describe, expect, it } from "vitest";
import {
  buildCommandItems,
  CommandPalette,
  filterCommandItems,
  normalizeViSearch,
} from "../../shared/components/CommandPalette";
import { ScrollProgressNav } from "../../shared/components/ScrollProgressNav";
import {
  LiveVoiceLogPreview,
  parseVietnameseWorkoutPreview,
} from "./LiveVoiceLogPreview";
import { ShareCardModal } from "./ShareCardModal";

describe("parseVietnameseWorkoutPreview", () => {
  it("parses full Vietnamese Squat sentence with sets, reps, weight, RPE, and Epley 1RM", () => {
    expect(parseVietnameseWorkoutPreview("Hôm nay Squat 80kg 3 hiệp 5 cái RPE 8")).toEqual({
      exercise: "Squat",
      weightKg: 80,
      sets: 3,
      reps: 5,
      rpe: 8,
      estimated1RM: 93.3,
    });
  });

  it("parses compact 4x8 Bench Press sentence with 'ký' unit and Epley 1RM", () => {
    expect(parseVietnameseWorkoutPreview("Bench Press 65 ký 4x8 RPE 7")).toEqual({
      exercise: "Bench Press",
      weightKg: 65,
      sets: 4,
      reps: 8,
      rpe: 7,
      estimated1RM: 82.3,
    });
  });

  it("supports Vietnamese exercise aliases and clamps RPE to 1-10", () => {
    expect(parseVietnameseWorkoutPreview("Kéo tạ 110 cân 3x5 RPE 12")).toEqual({
      exercise: "Deadlift",
      weightKg: 110,
      sets: 3,
      reps: 5,
      rpe: 10,
      estimated1RM: 128.3,
    });

    expect(parseVietnameseWorkoutPreview("Đẩy ngực 60kg 4 set 6 rep RPE 0")).toEqual({
      exercise: "Bench Press",
      weightKg: 60,
      sets: 4,
      reps: 6,
      rpe: 1,
      estimated1RM: 72,
    });
  });
});

describe("CommandPalette search & role-aware commands", () => {
  it("matches Vietnamese labels without diacritics and respects user roles", () => {
    expect(normalizeViSearch("Đánh giá tư thế")).toBe("danh gia tu the");

    const memberItems = buildCommandItems({
      role: "MEMBER",
      onNavigate: () => {},
      onLogout: () => {},
    });
    const postureMatches = filterCommandItems(memberItems, "tu the");
    expect(postureMatches.map((item) => item.label)).toContain("Đánh giá tư thế");

    const logoutMatches = filterCommandItems(memberItems, "dang xuat");
    expect(logoutMatches.map((item) => item.label)).toContain("Đăng xuất");

    expect(memberItems.some((item) => item.label === "Quản lý tài khoản")).toBe(false);

    const adminItems = buildCommandItems({
      role: "ADMIN",
      onNavigate: () => {},
      onLogout: () => {},
    });
    expect(adminItems.some((item) => item.label === "Quản lý tài khoản")).toBe(true);
    expect(adminItems.some((item) => item.label === "Đánh giá tư thế")).toBe(false);
  });

  it("renders open CommandPalette dialog safely on SSR", () => {
    const html = renderToStaticMarkup(
      <CommandPalette
        open
        onOpenChange={() => {}}
        role="MEMBER"
        onNavigate={() => {}}
        onLogout={() => {}}
      />
    );

    expect(html).toContain('role="dialog"');
    expect(html).toContain("Hồ sơ &amp; Trung tâm");
    expect(html).toContain("Đánh giá tư thế");
    expect(html).toContain("Chuyển giao diện Tối");
    expect(html).toContain("Chuyển giao diện Sáng");
    expect(html).toContain("Đăng xuất");
  });
});

describe("Wave-2 SSR component renders", () => {
  it("renders LiveVoiceLogPreview with sample pills, structured cards, honesty badge, and CTA", () => {
    const html = renderToStaticMarkup(
      <StaticRouter location="/">
        <LiveVoiceLogPreview />
      </StaticRouter>
    );

    expect(html).toContain('id="nhat-ky-thu"');
    expect(html).toContain("Mô phỏng minh họa");
    expect(html).toContain("Hôm nay Squat 80kg 3 hiệp 5 cái RPE 8");
    expect(html).toContain("Bài tập");
    expect(html).toContain("Mức tạ");
    expect(html).toContain("Khối lượng");
    expect(html).toContain("Cường độ RPE");
    expect(html).toContain("Ước tính 1RM");
    expect(html).toContain("93,3 kg");
    expect(html).toContain("Dùng nhật ký thật miễn phí →");
    expect(html).toContain('href="/register"');
  });

  it("renders ShareCardModal when open and returns empty markup when closed", () => {
    const closedHtml = renderToStaticMarkup(
      <ShareCardModal
        open={false}
        onClose={() => {}}
        exerciseLabel="Squat"
        weightKg={80}
        reps={5}
        estimated1RM={93.3}
      />
    );
    expect(closedHtml).toBe("");

    const openHtml = renderToStaticMarkup(
      <ShareCardModal
        open
        onClose={() => {}}
        exerciseLabel="Squat"
        weightKg={80}
        reps={5}
        estimated1RM={93.3}
      />
    );
    expect(openHtml).toContain('role="dialog"');
    expect(openHtml).toContain('aria-modal="true"');
    expect(openHtml).toContain("Squat");
    expect(openHtml).toContain("93,3 kg");
    expect(openHtml).toContain("80 kg × 5 lần");
    expect(openHtml).toContain("85%");
    expect(openHtml).toContain("75%");
    expect(openHtml).toContain("65%");
    expect(openHtml).toContain("Tải ảnh PNG");
  });

  it("renders ScrollProgressNav with progress bar and all 6 Vietnamese chapter dots", () => {
    const html = renderToStaticMarkup(<ScrollProgressNav />);

    expect(html).toContain("gymai-scroll-bar");
    expect(html).toContain("Tổng quan");
    expect(html).toContain("Thử AI");
    expect(html).toContain("So sánh");
    expect(html).toContain("Tính 1RM");
    expect(html).toContain("Nhật ký");
    expect(html).toContain("Quy trình");
  });
});
