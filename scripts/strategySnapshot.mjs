/**
 * Build-time snapshot of the strategy NAMES for the home page's table.
 *
 * Why: the table is filled by a request from the browser, so the prerendered
 * HTML (what a crawler and a visitor on a slow connection see first) used to
 * hold an empty table. This plugin reads the public listing once at build time
 * and exposes `virtual:strategy-snapshot`, so the first paint already lists
 * each strategy's name, position type and index.
 *
 * What it deliberately does NOT take: required margin, returns, P&L, the as-of
 * date, anything numeric. Those change daily and sit on a SEBI-regulated page,
 * so they are only ever shown live (src/components/sections/Strategies.tsx
 * fills them in after the browser's own request). A stale NAME is harmless and
 * is replaced the moment the live list arrives; a stale RETURN would not be.
 *
 * Safe by construction: any failure (API down, slow, odd shape) yields an empty
 * snapshot and the table falls back to its loading skeleton. It never fails a
 * build. The client build fetches and caches; the server-render build that
 * follows reads that cache, so both bundles carry the same rows and hydration
 * matches.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export const VIRTUAL_ID = "virtual:strategy-snapshot";
const RESOLVED_ID = "\0" + VIRTUAL_ID;
const LISTING_PATH = "fe/v2/explore-strategies/listing/returns-matrix";
const CACHE_MAX_AGE_MS = 30 * 60 * 1000;
const MAX_ROWS = 24;

/** Public, non-numeric fields only. */
export function toSnapshotRows(json) {
  const list = json?.success === true ? json?.data?.strategies : null;
  if (!Array.isArray(list)) return [];
  return list
    .filter((s) => s && s.available !== false && typeof s.name === "string" && s.name.trim())
    .slice(0, MAX_ROWS)
    .map((s) => ({
      id: Number(s.strategyInstrumentId),
      name: s.name.trim(),
      index: typeof s.underlying === "string" ? s.underlying : "",
      type: typeof s.strategyType === "string" ? s.strategyType : "",
    }))
    .filter((r) => Number.isFinite(r.id));
}

function readCache(file, now) {
  try {
    if (!file || !existsSync(file)) return null;
    const { at, rows } = JSON.parse(readFileSync(file, "utf8"));
    return Array.isArray(rows) && now - at < CACHE_MAX_AGE_MS ? rows : null;
  } catch {
    return null;
  }
}

export async function loadSnapshot({
  apiUrl,
  cacheFile,
  reuseCache = false,
  fetchImpl = globalThis.fetch,
  timeoutMs = 8000,
  now = Date.now(),
  log = () => {},
}) {
  if (reuseCache) {
    const cached = readCache(cacheFile, now);
    if (cached) {
      log(`strategy snapshot: ${cached.length} rows (from the client build)`);
      return cached;
    }
  }
  try {
    if (!apiUrl) throw new Error("VITE_API_URL is not set");
    const res = await fetchImpl(`${apiUrl.replace(/\/+$/, "")}/${LISTING_PATH}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = toSnapshotRows(await res.json());
    if (cacheFile) {
      mkdirSync(dirname(cacheFile), { recursive: true });
      writeFileSync(cacheFile, JSON.stringify({ at: now, rows }));
    }
    log(`strategy snapshot: ${rows.length} rows`);
    return rows;
  } catch (error) {
    log(`strategy snapshot unavailable (${error.message}); the table will load its skeleton first`);
    return readCache(cacheFile, now) ?? [];
  }
}

export function strategySnapshotPlugin({ apiUrl }) {
  let rows = [];
  return {
    name: "strategy-snapshot",
    async configResolved(config) {
      if (config.command !== "build" || config.mode === "test") return;
      rows = await loadSnapshot({
        apiUrl,
        cacheFile: `${config.cacheDir}/strategy-snapshot.json`,
        reuseCache: Boolean(config.build.ssr),
        log: (m) => console.log(`[strategies] ${m}`),
      });
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : null;
    },
    load(id) {
      return id === RESOLVED_ID ? `export default ${JSON.stringify(rows)};` : null;
    },
  };
}
