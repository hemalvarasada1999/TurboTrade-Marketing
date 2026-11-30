import { act } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AnalyticsConsent from "@/components/AnalyticsConsent";
import { AccessibilityToolbar, STORAGE_KEY } from "@/components/site/AccessibilityToolbar";
import AnalyticsPreferencesLink from "@/components/AnalyticsPreferencesLink";
import { resetConsentSyncForTests } from "@/lib/analyticsConsent";
import { resetPosthogForTests } from "@/lib/posthog";
import { configure } from "@/test/helpers";

vi.mock("posthog-js", () => ({ default: { init: vi.fn(), capture: vi.fn(), reset: vi.fn() } }));

function Page() {
  return (
    <>
      <ul>
        <AnalyticsPreferencesLink />
      </ul>
      <AnalyticsConsent />
    </>
  );
}

beforeEach(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    onchange: null,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  resetPosthogForTests();
  resetConsentSyncForTests();
});
afterEach(() => resetPosthogForTests());

/* The page is prerendered where there is no window, so analytics reads as
   "not configured" and the consent card and footer entry are absent from the
   HTML. A visitor on the real host has analytics configured and has not chosen,
   so the browser must hydrate that HTML without a mismatch and only then add the
   card. A mismatch makes React discard the prerendered page (errors #418, #423,
   #425 in production). */
describe("hydrating the prerendered page", () => {
  it("does not mismatch for a first-time visitor on a configured host", async () => {
    const serverHtml = renderToString(<Page />);
    expect(serverHtml).not.toContain("Analytics preferences");

    configure();
    const errors: unknown[] = [];
    const spy = vi.spyOn(console, "error").mockImplementation((...args) => {
      errors.push(args);
    });

    const container = document.createElement("div");
    container.innerHTML = serverHtml;
    document.body.appendChild(container);
    await act(async () => {
      hydrateRoot(container, <Page />, { onRecoverableError: (e) => errors.push(e) });
    });

    spy.mockRestore();
    expect(errors).toEqual([]);
    expect(container.querySelector('[data-testid="analytics-consent"]')).not.toBeNull();
    expect(container.textContent).toContain("Analytics preferences");
    container.remove();
  });

  it("does not mismatch for a returning visitor with saved accessibility settings", async () => {
    const serverHtml = renderToString(<AccessibilityToolbar />);

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ scale: 125, theme: "dark", underlineLinks: true, reduceMotion: true }),
    );
    window.localStorage.setItem("turbotrade-theme", "dark");
    const errors: unknown[] = [];
    const spy = vi.spyOn(console, "error").mockImplementation((...args) => {
      errors.push(args);
    });

    const container = document.createElement("div");
    container.innerHTML = serverHtml;
    document.body.appendChild(container);
    await act(async () => {
      hydrateRoot(container, <AccessibilityToolbar />, { onRecoverableError: (e) => errors.push(e) });
    });

    spy.mockRestore();
    window.localStorage.clear();
    expect(errors).toEqual([]);
    container.remove();
  });
});
