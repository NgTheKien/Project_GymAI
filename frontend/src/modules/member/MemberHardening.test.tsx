import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "../../shared/i18n/LocaleContext";
import { BodyMetricsTrackerCard } from "../body/BodyMetricsTrackerCard";
import { DailyReadinessCard } from "../readiness/DailyReadinessCard";
import { CommunityPage } from "../community/CommunityPage";
import { PosturePage } from "../posture/PosturePage";

vi.mock("../auth/AuthContext", () => ({
  useAuth: () => ({
    user: {
      id: 1,
      email: "khang@gymai.vn",
      fullName: "Nguyễn Minh Khang",
      role: "MEMBER",
      status: "ACTIVE",
    },
    logout: vi.fn(),
    refreshMe: vi.fn(),
  }),
}));

describe("Member Hardening UI Components", () => {
  it("renders BodyMetricsTrackerCard without duplicate StatTiles and with future-date guard", () => {
    const html = renderToStaticMarkup(
      <LocaleProvider>
        <BodyMetricsTrackerCard />
      </LocaleProvider>
    );
    expect(html).not.toContain("gf-bento-grid");
    expect(html).toContain('type="date"');
    expect(html).toContain('max="');
  });

  it("renders DailyReadinessCard with labeled 1-5 readiness scales and no duplicate StatTiles", () => {
    const html = renderToStaticMarkup(
      <LocaleProvider>
        <DailyReadinessCard />
      </LocaleProvider>
    );
    expect(html).not.toContain("gf-bento-grid");
    expect(html).toContain("Hoàn toàn thoải mái");
    expect(html).toContain("Đỉnh cao phong độ");
  });

  it("renders CommunityPage as real PT Coaching Inbox without dead demo strings", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <LocaleProvider>
          <CommunityPage />
        </LocaleProvider>
      </MemoryRouter>
    );
    expect(html).toContain("Hộp thư ghi chú từ HLV");
    expect(html).not.toContain("mẫu 5 phút trước");
    expect(html).not.toContain("trong hạn 15 phút");
  });

  it("renders PosturePage cleanly in SSR", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <LocaleProvider>
          <PosturePage />
        </LocaleProvider>
      </MemoryRouter>
    );
    expect(html).toContain("Đánh giá tư thế");
  });
});
