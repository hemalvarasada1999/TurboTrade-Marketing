import { act } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { StaticRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { resetConsentSyncForTests } from "@/lib/analyticsConsent";
import { resetPosthogForTests } from "@/lib/posthog";
import { configure } from "@/test/helpers";

vi.mock("posthog-js", () => ({ default: { init: vi.fn(), capture: vi.fn(), reset: vi.fn() } }));

beforeEach(() => {
  window.matchMedia ??= ((query: string) => ({
    matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {},
    addListener: () => {}, removeListener: () => {}, onchange: null, dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
  window.scrollTo = (() => {}) as typeof window.scrollTo;
  (window as unknown as { IntersectionObserver: unknown }).IntersectionObserver ??= class {
    observe() {} unobserve() {} disconnect() {} takeRecords() { return []; }
  };
  resetPosthogForTests();
  resetConsentSyncForTests();
});
afterEach(() => resetPosthogForTests());

describe("hydrating the prerendered home page", () => {
  it("hydrates the server HTML without recoverable errors", async () => {
    const serverHtml = renderToString(
      <StaticRouter location="/"><App /></StaticRouter>,
    );
    configure();
    const errors: unknown[] = [];
    const spy = vi.spyOn(console, "error").mockImplementation((...a) => { errors.push(a); });
    const container = document.createElement("div");
    container.innerHTML = serverHtml;
    document.body.appendChild(container);
    await act(async () => {
      hydrateRoot(container, <MemoryRouter initialEntries={["/"]}><App /></MemoryRouter>, {
        onRecoverableError: (e) => errors.push(e),
      });
    });
    spy.mockRestore();
    expect(errors).toEqual([]);
  });
});
