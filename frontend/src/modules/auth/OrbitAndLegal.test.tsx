import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { LocaleProvider } from "../../shared/i18n/LocaleContext";
import { CircularStampBadge, VoiceWaveIndicator } from "../../shared/ui/MotionPrimitives";
import { GymOrbitShowcase } from "./GymOrbitShowcase";
import { LegalPolicyPage } from "./LegalPolicyPage";

describe("OrbitHero Motion & Legal Policy Pages", () => {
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

  it("renders all 8 capability cards in GymOrbitShowcase", () => {
    const html = renderToStaticMarkup(
      <LocaleProvider>
        <GymOrbitShowcase />
      </LocaleProvider>
    );
    expect(html).toContain("88°");
    expect(html).toContain("55°");
    expect(html).toContain("18°");
    expect(html).toContain("1RM");
    expect(html).toContain("BR-02");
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
