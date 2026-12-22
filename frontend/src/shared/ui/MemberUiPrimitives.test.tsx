import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { MemberProfileCard } from "../../modules/auth/MemberProfileCard";
import { LocaleProvider } from "../i18n/LocaleContext";
import { BorderBeam } from "./BorderBeam";
import { MorphingPageDots } from "./MorphingPageDots";
import { TopNavbarMenu } from "./TopNavbarMenu";

describe("21st.dev Shared UI Primitives", () => {
  it("renders BorderBeam wrapper with active track", () => {
    const html = renderToStaticMarkup(
      <BorderBeam radius={14}>
        <div>Lab content</div>
      </BorderBeam>
    );
    expect(html).toContain("gf-border-beam--active");
    expect(html).toContain("Lab content");
  });

  it("renders MorphingPageDots only when total > 1", () => {
    const singleHtml = renderToStaticMarkup(
      <LocaleProvider>
        <MorphingPageDots total={1} activeIndex={0} onChange={vi.fn()} />
      </LocaleProvider>
    );
    expect(singleHtml).toBe("");

    const multiHtml = renderToStaticMarkup(
      <LocaleProvider>
        <MorphingPageDots total={4} activeIndex={1} onChange={vi.fn()} />
      </LocaleProvider>
    );
    expect(multiHtml).toContain("gf-page-dots");
    expect(multiHtml).toContain("aria-selected=\"true\"");
  });

  it("renders role-specific TopNavbarMenu groups for MEMBER, TRAINER, and ADMIN", () => {
    const memberHtml = renderToStaticMarkup(
      <MemoryRouter>
        <LocaleProvider>
          <TopNavbarMenu role="MEMBER" onNavigate={vi.fn()} />
        </LocaleProvider>
      </MemoryRouter>
    );
    expect(memberHtml).toContain("Tập luyện");
    expect(memberHtml).toContain("Phân tích AI");

    const ptHtml = renderToStaticMarkup(
      <MemoryRouter>
        <LocaleProvider>
          <TopNavbarMenu role="TRAINER" onNavigate={vi.fn()} />
        </LocaleProvider>
      </MemoryRouter>
    );
    expect(ptHtml).toContain("Huấn luyện");
    expect(ptHtml).toContain("Đánh giá AI");

    const adminHtml = renderToStaticMarkup(
      <MemoryRouter>
        <LocaleProvider>
          <TopNavbarMenu role="ADMIN" onNavigate={vi.fn()} />
        </LocaleProvider>
      </MemoryRouter>
    );
    expect(adminHtml).toContain("Hệ thống &amp; AI");
    expect(adminHtml).toContain("Quản trị");
  });

  it("renders MemberProfileCard with initials, completion percentage, and coach", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <LocaleProvider>
          <MemberProfileCard
            fullName="Nguyễn Minh Khang"
            email="khang@gymai.vn"
            role="MEMBER"
            phone="0912345678"
            memberCode="GYM-0004"
            trainerName="Trần Minh Quân"
            heightCm="175"
            goal="Tăng cơ"
          />
        </LocaleProvider>
      </MemoryRouter>
    );
    expect(html).toContain("NM");
    expect(html).toContain("100%");
    expect(html).toContain("GYM-0004");
    expect(html).toContain("Trần Minh Quân");
  });
});
