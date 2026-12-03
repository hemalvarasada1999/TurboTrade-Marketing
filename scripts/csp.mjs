/**
 * Content-Security-Policy for the static Marketing site (enforced).
 *
 * Delivery: Vercel serves static files and sends headers from vercel.json,
 * which is read at deploy time, so the policy there is a literal string. What
 * can be generated and checked at build time is the one thing that changes
 * with the HTML: the hashes of inline executable code. `inlineHashes()` finds
 * them in the FINAL prerendered pages and the test (src/lib/csp.test.ts) fails
 * if vercel.json does not carry exactly the policy `buildPolicy()` produces
 * for them. Update procedure when it fails: `pnpm csp:policy`, paste the line
 * into the Content-Security-Policy header in vercel.json.
 *
 * Nothing here is nonce-based on purpose: a nonce must change on every
 * response, which a CDN-cached static page cannot do.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

/* The backend origin comes from VITE_API_URL, the same value the app fetches
   from, so it is defined once. Order: the process environment (Vercel, CI), then
   .env / .env.local, then .env.example (committed, so a fresh checkout works).
   vercel.json cannot read env vars, so its header must carry the same origin;
   src/lib/csp.test.ts fails if it does not. */
function apiOrigin() {
  let value = process.env.VITE_API_URL;
  for (const file of [".env.local", ".env", ".env.example"]) {
    if (value) break;
    const path = join(resolve(import.meta.dirname, ".."), file);
    if (!existsSync(path)) continue;
    value = readFileSync(path, "utf8").match(/^VITE_API_URL=(\S+)/m)?.[1];
  }
  if (!value) throw new Error("csp: VITE_API_URL is not set (see .env.example)");
  return new URL(value).origin;
}

/** Every origin the site actually uses, and why (inventory in README). */
export const ORIGINS = {
  /* Meta Pixel loader (fbevents.js), injected by src/lib/metaPixel.ts after consent. */
  metaScript: "https://connect.facebook.net",
  /* Meta Pixel beacons (image and XHR to /tr). */
  metaBeacon: "https://www.facebook.com",
  /* PostHog ingestion. The host is a runtime env value (EU, US or a proxy), so the
     policy allows the PostHog family; a custom proxy host must be added here. */
  posthog: "https://*.posthog.com",
  /* Partner form: no-cors POST to a Google Apps Script web app (script.google.com
     answers with a redirect to script.googleusercontent.com). */
  sheet: ["https://script.google.com", "https://script.googleusercontent.com"],
  /* Public strategy descriptions (src/components/sections/Strategies.tsx), the
     production value of VITE_API_URL. A staging API origin is not listed: the policy blocks it
     on a preview, so point a preview at the production API or add its origin here. */
  api: apiOrigin(),
  fontsCss: "https://fonts.googleapis.com",
  fontsFiles: "https://fonts.gstatic.com",
};

/** The text of an inline event-handler or script, as the browser hashes it. */
const sha256 = (text) => `'sha256-${createHash("sha256").update(text, "utf8").digest("base64")}'`;

const decode = (s) =>
  s.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

const DATA_TYPES = /type\s*=\s*["'](application\/(ld\+)?json|importmap|speculationrules)["']/i;

/**
 * Hashes of inline executable code in one HTML document: classic inline
 * <script> bodies and on*="" event-handler attributes. JSON-LD is data, not
 * script, and is not subject to script-src.
 */
export function inlineHashes(html) {
  const found = new Set();
  for (const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const [, attrs, body] = m;
    if (/\ssrc\s*=/.test(attrs) || DATA_TYPES.test(attrs) || body.trim() === "") continue;
    found.add(sha256(body));
  }
  for (const m of html.matchAll(/<[a-z][^>]*?\s(on[a-z]+)\s*=\s*"([^"]*)"/gi)) found.add(sha256(decode(m[2])));
  return [...found].sort();
}

/** All HTML files under `dir` (the prerendered pages). */
export function htmlFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...htmlFiles(p));
    else if (name.endsWith(".html")) out.push(p);
  }
  return out;
}

export function distHashes(dir) {
  return [...new Set(htmlFiles(dir).flatMap((f) => inlineHashes(readFileSync(f, "utf8"))))].sort();
}

/**
 * Hash of the <style> element Sonner (the toast library) writes into <head>
 * when its code first runs, found in the built JS: it is a library string, not
 * ours, and it only loads with the partner page's chunk. Null when no chunk
 * carries it.
 */
export function runtimeStyleHashes(dir) {
  const assets = join(dir, "assets");
  if (!existsSync(assets)) return [];
  const out = new Set();
  for (const name of readdirSync(assets).filter((n) => n.endsWith(".js"))) {
    const js = readFileSync(join(assets, name), "utf8");
    const at = js.indexOf(':where(html[dir="ltr"])');
    if (at < 1 || js[at - 1] !== "`") continue;
    const end = js.indexOf("`", at);
    const css = js.slice(at, end);
    /* A backslash would mean the literal is not the string the browser sees. */
    if (end > at && !css.includes("\\")) out.add(sha256(css));
  }
  return [...out].sort();
}

export function buildPolicy(hashes, styleHashes = []) {
  const O = ORIGINS;
  const directives = {
    "default-src": ["'self'"],
    /* 'unsafe-hashes' is required for hashes to apply to event-handler
       attributes (the font stylesheet's onload). No 'unsafe-inline', no 'unsafe-eval'. */
    "script-src": ["'self'", ...(hashes.length ? ["'unsafe-hashes'", ...hashes] : []), O.metaScript],
    "style-src": ["'self'", O.fontsCss],
    /* The one runtime <style> is Sonner's: it appends an EMPTY element, then its text,
       so the hash of the empty string is listed with the hash of the CSS. */
    "style-src-elem": ["'self'", O.fontsCss, sha256(""), ...styleHashes],
    /* React style={{}} props are written to the markup as style="" attributes
       (animation delays, CSS variables, per-element sizes). Attributes need
       'unsafe-inline' or a hash per distinct value; they cannot run script. */
    "style-src-attr": ["'unsafe-inline'"],
    "img-src": ["'self'", "data:", O.metaBeacon],
    "font-src": ["'self'", O.fontsFiles],
    "connect-src": ["'self'", O.api, O.posthog, O.metaBeacon, O.metaScript, ...O.sheet],
    "media-src": ["'self'"],
    "frame-src": ["'none'"],
    "frame-ancestors": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
  };
  return Object.entries(directives).map(([k, v]) => `${k} ${v.join(" ")}`).join("; ");
}

export const CSP_HEADER = "Content-Security-Policy";

/** The policy currently configured in vercel.json, or null. */
export function configuredPolicy(root = resolve(import.meta.dirname, "..")) {
  const cfg = JSON.parse(readFileSync(join(root, "vercel.json"), "utf8"));
  for (const rule of cfg.headers ?? []) {
    const h = rule.headers?.find((x) => x.key === CSP_HEADER);
    if (h) return h.value;
  }
  return null;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dist = resolve(import.meta.dirname, "..", "dist");
  if (!existsSync(dist)) {
    console.error("csp: run `pnpm build` first (the hashes come from the final HTML)");
    process.exit(1);
  }
  console.log(buildPolicy(distHashes(dist), runtimeStyleHashes(dist)));
}
