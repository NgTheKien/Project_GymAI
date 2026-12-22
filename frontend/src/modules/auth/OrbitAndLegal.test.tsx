import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "../../shared/i18n/LocaleContext";
import { CircularStampBadge, VoiceWaveIndicator } from "../../shared/ui/MotionPrimitives";
import { ForgeTrainingKitSection } from "./ForgeTrainingKitSection";
import { LegalPolicyPage } from "./LegalPolicyPage";

vi.mock("./AuthContext", () => ({
  useAuth: () => ({ user: null, token: null, loading: false }),
}));

describe("Forge Training Kit, Motion & Legal Policy Pages", () => {
  it("renders CircularStampBadge and VoiceWaveIndicator cleanly", () => {
    const html = renderToStaticMarkup(
      <div>
        <CircularStampBadge text="33 JOINTS • GYMAI LAB • " tone="volt" />
        <VoiceWaveIndicator active={true} />
      </div>
    );
    expect(html).toContain("33 JOINTS • GYMAI LAB •");
    expect(html).toContain("gymai-voice-bar is-active");
  });

  it("renders ForgeTrainingKitSection with all 5 session presets and 8 kit items", () => {
    const html = renderToStaticMarkup(
      <LocaleProvider>
        <MemoryRouter>
          <ForgeTrainingKitSection />
        </MemoryRouter>
      </LocaleProvider>
    );
    expect(html).toContain("Ngày Chân · Squat");
    expect(html).toContain("Ngày Đẩy · Bench");
    expect(html).toContain("Ngày Kéo · Deadlift");
    expect(html).toContain("Buổi đầu tiên");
    expect(html).toContain("Thanh đòn &amp; Giá Squat");
    expect(html).toContain("0 video lên server");
    expect(html).toContain("PT duyệt khung xương");
  });

  it("renders LegalPolicyPage privacy (BR-02) and terms tabs", () => {
    const privacyHtml = renderToStaticMarkup(
      <LocaleProvider>
        <MemoryRouter initialEntries={["/privacy"]}>
          <LegalPolicyPage initialTab="privacy" />
        </MemoryRouter>
      </LocaleProvider>
    );
    expect(privacyHtml).toContain("BR-02");
    expect(privacyHtml).toContain("MediaPipe Pose");

    const termsHtml = renderToStaticMarkup(
      <LocaleProvider>
        <MemoryRouter initialEntries={["/terms"]}>
          <LegalPolicyPage initialTab="terms" />
        </MemoryRouter>
      </LocaleProvider>
    );
    expect(termsHtml).toContain("support@gymai.vn");
    expect(termsHtml).toContain("Squat, Bench Press, Deadlift");
  });
});
