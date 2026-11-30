import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/* The Marketing CSP is REPORT-ONLY (vercel.json). These tests keep the policy
   honest: no script escape hatches, nothing enforcing before a deployed preview
   has been reviewed, and the hashes in vercel.json are exactly the hashes of the
   final prerendered pages (run after `pnpm build`; skipped on a fresh checkout). */
const root = process.cwd();
const dist = join(root, "dist");
const built = existsSync(join(dist, "index.html"));

type Csp = {
  buildPolicy: (hashes: string[], styleHashes?: string[]) => string;
  inlineHashes: (html: string) => string[];
  distHashes: (dir: string) => string[];
  runtimeStyleHashes: (dir: string) => string[];
  configuredPolicy: (root: string) => string | null;
  CSP_HEADER: string;
};
const load = (): Promise<Csp> => import(pathToFileURL(join(root, "scripts", "csp.mjs")).href);

const directive = (policy: string, name: string) =>
  policy.split("; ").find((d) => d.startsWith(`${name} `))?.slice(name.length + 1).split(" ") ?? [];

describe("buildPolicy", () => {
  it("has every restrictive directive and no script escape hatch", async () => {
    const { buildPolicy } = await load();
    const policy = buildPolicy(["'sha256-abc='"], ["'sha256-def='"]);
    for (const d of ["default-src", "script-src", "style-src", "img-src", "font-src", "connect-src", "frame-src", "frame-ancestors", "object-src", "base-uri", "form-action"]) {
      expect(directive(policy, d).length, d).toBeGreaterThan(0);
    }
    const script = directive(policy, "script-src");
    expect(script).not.toContain("'unsafe-inline'");
    expect(script).not.toContain("'unsafe-eval'");
    expect(script).not.toContain("*");
    expect(policy).not.toContain("unsafe-eval");
    expect(directive(policy, "object-src")).toEqual(["'none'"]);
    expect(directive(policy, "frame-ancestors")).toEqual(["'none'"]);
    expect(directive(policy, "frame-src")).toEqual(["'none'"]);
    expect(directive(policy, "base-uri")).toEqual(["'self'"]);
    /* Style attributes only, never style elements. */
    expect(directive(policy, "style-src")).not.toContain("'unsafe-inline'");
    expect(directive(policy, "style-src-elem")).not.toContain("'unsafe-inline'");
  });

  it("allows only https origins, and a single wildcard host (PostHog)", async () => {
    const { buildPolicy } = await load();
    const origins = buildPolicy([]).match(/\S+:\/\/\S+/g) ?? [];
    expect(origins.every((o) => o.startsWith("https://"))).toBe(true);
    expect(origins.filter((o) => o.includes("*"))).toEqual(["https://*.posthog.com"]);
  });
});

describe("inlineHashes", () => {
  it("hashes inline scripts and event handlers, not JSON-LD or external scripts", async () => {
    const { inlineHashes } = await load();
    const html =
      '<script type="application/ld+json">{"a":1}</script><script type="module" src="/a.js"></script>' +
      "<script>window.x=1</script><link onload=\"this.media=&#x27;all&#x27;\">";
    expect(inlineHashes(html)).toHaveLength(2);
  });
});

describe("vercel.json", () => {
  it("sends the policy as report-only, and no enforcing CSP yet", async () => {
    const { CSP_HEADER } = await load();
    const cfg = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8"));
    const keys = cfg.headers.flatMap((r: { headers: { key: string }[] }) => r.headers.map((h) => h.key));
    expect(CSP_HEADER).toBe("Content-Security-Policy-Report-Only");
    expect(keys).toContain("Content-Security-Policy-Report-Only");
    expect(keys).not.toContain("Content-Security-Policy");
  });
});

describe.skipIf(!built)("the final pages", () => {
  it("vercel.json carries exactly the policy generated from the built HTML (pnpm csp:policy)", async () => {
    const { buildPolicy, distHashes, runtimeStyleHashes, configuredPolicy } = await load();
    expect(configuredPolicy(root)).toBe(buildPolicy(distHashes(dist), runtimeStyleHashes(dist)));
  });

  it("every inline executable in every page is covered by a hash", async () => {
    const { distHashes, configuredPolicy } = await load();
    const script = directive(configuredPolicy(root) ?? "", "script-src");
    for (const h of distHashes(dist)) expect(script).toContain(h);
  });
});
