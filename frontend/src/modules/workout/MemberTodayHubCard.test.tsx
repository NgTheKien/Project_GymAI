import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "../../shared/i18n/LocaleContext";
import { MemberTodayHubCard } from "./MemberTodayHubCard";

describe("MemberTodayHubCard", () => {
  it("renders bilingual Today's Training Hub shell cleanly without DOM globals", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <LocaleProvider>
          <MemberTodayHubCard />
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(html).toContain("Tổng quan buổi tập hôm nay");
    expect(html).toContain("Đang đồng bộ phục hồi");
  });
});
