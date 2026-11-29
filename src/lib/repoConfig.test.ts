import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/* The Node and package-manager requirements must say the same thing everywhere
   (M-25): .nvmrc, package.json engines and @types/node, and CI, which reads Node
   from .nvmrc rather than repeating it. */
const root = process.cwd();
const read = (file: string) => readFileSync(join(root, file), "utf8");
const pkg = JSON.parse(read("package.json"));
const nodeMajor = Number(read(".nvmrc").trim().split(".")[0]);

describe("runtime configuration", () => {
  it("pins one Node major in .nvmrc and the same major in engines", () => {
    expect(Number.isInteger(nodeMajor)).toBe(true);
    expect(pkg.engines.node).toBe(`${nodeMajor}.x`);
  });

  it("types Node at the same major it runs", () => {
    expect(pkg.devDependencies["@types/node"]).toMatch(new RegExp(`^\\^${nodeMajor}\\.`));
  });

  it("pins pnpm through packageManager and reads Node from .nvmrc in CI", () => {
    expect(pkg.packageManager).toMatch(/^pnpm@\d+\.\d+\.\d+$/);
    const ci = read(".github/workflows/ci.yml");
    expect(ci).not.toMatch(/node-version:\s*\d/);
    expect(ci.match(/node-version-file: \.nvmrc/g)?.length).toBeGreaterThanOrEqual(2);
    expect(ci).toContain("--frozen-lockfile");
    expect(read("vercel.json")).toContain("--frozen-lockfile");
  });

  it("builds the production site only from an https app origin", () => {
    // The guard that keeps "localhost" out of the structured data and llms files.
    expect(read("scripts/prerender.mjs")).toContain("VITE_APP_URL resolves to");
  });
});
