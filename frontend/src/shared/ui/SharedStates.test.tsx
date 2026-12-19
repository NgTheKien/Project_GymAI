import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { OnboardingFlow } from "../../modules/auth/OnboardingFlow";

vi.mock("../../modules/auth/AuthContext", () => ({
  useAuth: () => ({
    user: null,
    token: null,
    loading: false,
    login: vi.fn(),
    logout: vi.fn(),
    refreshProfile: vi.fn(),
  }),
}));
import { NotFoundPage } from "../components/NotFoundPage";
import { LocaleProvider } from "../i18n/LocaleContext";
import { EmptyState, LoadingSkeleton } from "./GymFlowPrimitives";

describe("Shared System States & Public Flows", () => {
  it("renders EmptyState with icon and CTA link", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <EmptyState
          title="Chưa có nhật ký"
          description="Bắt đầu ghi buổi tập đầu tiên."
          actionLabel="Ghi nhật ký"
          actionTo="/app/logs"
        />
      </MemoryRouter>
    );
    expect(html).toContain("Chưa có nhật ký");
    expect(html).toContain("Ghi nhật ký");
    expect(html).toContain("/app/logs");
  });

  it("renders LoadingSkeleton variants cleanly", () => {
    const html = renderToStaticMarkup(
      <div>
        <LoadingSkeleton variant="card" height={120} />
        <LoadingSkeleton variant="chart" height={240} />
      </div>
    );
    expect(html).toContain("gf-skeleton--card");
    expect(html).toContain("gf-skeleton--chart");
  });

  it("renders NotFoundPage with 404 status and links back to Home and Atlas", () => {
    const html = renderToStaticMarkup(
      <LocaleProvider>
        <MemoryRouter>
          <NotFoundPage />
        </MemoryRouter>
      </LocaleProvider>
    );
    expect(html).toContain("404");
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/atlas"');
  });

  it("renders OnboardingFlow Step 1 goal selection with progress bar", () => {
    const html = renderToStaticMarkup(
      <LocaleProvider>
        <MemoryRouter>
          <OnboardingFlow />
        </MemoryRouter>
      </LocaleProvider>
    );
    expect(html).toContain('role="progressbar"');
    expect(html).toContain("Chỉnh kỹ thuật Big-3");
    expect(html).toContain("Tăng sức mạnh ổn định");
  });
});
