import { describe, expect, it } from "vitest";

import { PUBLIC_CONTENT } from "@/content/publicContent";
import { buildLlmsFullTxt, buildLlmsTxt, NON_PRODUCTION_LLMS_TXT } from "./llms";
import { ROUTE_META } from "./routeMeta";
import { pageStructuredData } from "./structuredData";

const links = (txt: string) => [...txt.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)].map((m) => m[1]);

describe("llms.txt", () => {
  const txt = buildLlmsTxt();
  const full = buildLlmsFullTxt();

  it("lists every indexable route exactly once, as an absolute link", () => {
    const urls = links(txt);
    for (const { path, noindex } of ROUTE_META) {
      if (noindex) continue;
      const u = path === "/" ? "https://www.turbotrade.ai/" : `https://www.turbotrade.ai${path}`;
      expect(urls.filter((x) => x === u)).toHaveLength(1);
    }
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("links only to this site and to the public app pages", () => {
    for (const u of [...links(txt), ...links(full)]) {
      const { host, pathname } = new URL(u);
      if (host === "www.turbotrade.ai") continue;
      expect(["/marketplace", "/auth/signup", "/llms.txt"]).toContain(pathname);
    }
    expect([...links(txt), ...links(full)].some((u) => /\/(dashboard|account|admin|api)\b/.test(u))).toBe(false);
  });

  it("makes no registration, price or return claim", () => {
    // The full file repeats the visible FAQ verbatim, which quotes a plan price once.
    expect(txt).not.toMatch(/₹\s?\d/);
    for (const body of [txt, full]) {
      expect(body).not.toMatch(/SEBI regist/i);
      expect(body).not.toMatch(/\d+-month return/i);
    }
  });

  it("carries the FAQ only in the full file", () => {
    expect(full).toContain("Will this make me money?");
    expect(txt).not.toContain("Will this make me money?");
  });

  it("names no page for a non-production deployment", () => {
    expect(links(NON_PRODUCTION_LLMS_TXT).every((u) => u === "https://www.turbotrade.ai/llms.txt")).toBe(true);
  });
});

describe("public learning content allowlist", () => {
  it("is empty until content is approved, so nothing extra is exposed", () => {
    expect(PUBLIC_CONTENT).toHaveLength(0);
    expect(buildLlmsFullTxt()).not.toContain("/learn/");
    expect(JSON.stringify(pageStructuredData("/"))).not.toContain("/learn/");
    expect(ROUTE_META.some((r) => r.path.startsWith("/learn"))).toBe(false);
  });

  it("requires an approver and date on every entry that is ever added", () => {
    for (const e of PUBLIC_CONTENT) {
      expect(e.approvedBy.trim()).not.toBe("");
      expect(e.approvedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
