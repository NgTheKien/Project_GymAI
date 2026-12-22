import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MESSAGES } from "../constants/messages";
import { LocaleProvider } from "../i18n/LocaleContext";
import { STATUS_META, StatusChip, type StatusType } from "./StatusChip";
import { Toast } from "./Toast";

const ALL_STATUSES: StatusType[] = [
  "PENDING_REVIEW",
  "APPROVED",
  "REVISED",
  "REJECTED",
  "AUTO_APPROVED",
  "PARSE_FAILED",
  "ACTIVE",
  "LOCKED",
];

describe("StatusChip (colorblind-safe pills)", () => {
  it("defines metadata and renders icon + Vietnamese label for all 8 statuses", () => {
    expect(Object.keys(STATUS_META)).toHaveLength(8);

    for (const status of ALL_STATUSES) {
      const html = renderToStaticMarkup(
        <LocaleProvider>
          <StatusChip status={status} />
        </LocaleProvider>
      );
      expect(html).toContain(`data-status="${status}"`);
      expect(html).toContain("<svg");
      expect(html).toContain(STATUS_META[status].label);
      expect(STATUS_META[status].labelEn.length).toBeGreaterThan(2);
    }
  });
});

describe("Toast wired to MESSAGES", () => {
  it("renders exact Vietnamese text for MSG-04, MSG-08, MSG-09 and MSG-01", () => {
    const lockedHtml = renderToStaticMarkup(<Toast code="MSG-04" />);
    expect(lockedHtml).toContain(MESSAGES["MSG-04"]);
    expect(lockedHtml).toContain('role="alert"');

    const conflictHtml = renderToStaticMarkup(<Toast code="MSG-08" />);
    expect(conflictHtml).toContain(MESSAGES["MSG-08"]);

    const badCredsHtml = renderToStaticMarkup(<Toast code="MSG-09" />);
    expect(badCredsHtml).toContain(MESSAGES["MSG-09"]);

    const savedHtml = renderToStaticMarkup(<Toast code="MSG-01" />);
    expect(savedHtml).toContain(MESSAGES["MSG-01"]);
    expect(savedHtml).toContain('role="status"');
  });
});
