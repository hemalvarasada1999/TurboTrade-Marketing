import { describe, expect, it } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

/* scripts/strategySnapshot.mjs is plain Node, so it is loaded dynamically
   (same approach as csp.test.ts) rather than imported with types. */
const load = () => import(pathToFileURL(join(process.cwd(), "scripts/strategySnapshot.mjs")).href);

const listing = {
  success: true,
  data: {
    asOf: "2026-12-01",
    strategies: [
      {
        strategyInstrumentId: 7,
        name: " Cadence ",
        underlying: "NIFTY",
        strategyType: "Intraday",
        requiredMargin: 200000,
        netReturns: { "12M": { netPnl: 47345, pctOfMargin: 23.67 } },
        pnlCurve12m: [1, 2, 3],
      },
      { strategyInstrumentId: 8, name: "Hidden", available: false },
      { strategyInstrumentId: "x", name: "No id" },
    ],
  },
};
const ok = (body: unknown) => async () => ({ ok: true, status: 200, json: async () => body }) as Response;

describe("strategy snapshot", () => {
  it("keeps only name, type and index: never a margin, a return or a curve", async () => {
    const { toSnapshotRows } = await load();
    const rows = toSnapshotRows(listing);
    expect(rows).toEqual([{ id: 7, name: "Cadence", index: "NIFTY", type: "Intraday" }]);
    expect(JSON.stringify(rows)).not.toMatch(/47345|200000|pnl|margin|curve/i);
  });

  it("returns nothing for an unsuccessful or odd response", async () => {
    const { toSnapshotRows } = await load();
    expect(toSnapshotRows({ success: false })).toEqual([]);
    expect(toSnapshotRows(null)).toEqual([]);
    expect(toSnapshotRows({ success: true, data: { strategies: "nope" } })).toEqual([]);
  });

  it("falls back to an empty snapshot, never an error, when the API fails", async () => {
    const { loadSnapshot } = await load();
    const down = async () => {
      throw new Error("ECONNREFUSED");
    };
    expect(await loadSnapshot({ apiUrl: "https://api.example", fetchImpl: down })).toEqual([]);
    expect(await loadSnapshot({ apiUrl: undefined })).toEqual([]);
    const bad = async () => ({ ok: false, status: 503 }) as Response;
    expect(await loadSnapshot({ apiUrl: "https://api.example", fetchImpl: bad })).toEqual([]);
  });

  it("lets the server-render build reuse what the client build fetched", async () => {
    const { loadSnapshot } = await load();
    const cacheFile = join(mkdtempSync(join(tmpdir(), "tt-snap-")), "snap.json");
    const first = await loadSnapshot({ apiUrl: "https://api.example", cacheFile, fetchImpl: ok(listing) });
    const down = async () => {
      throw new Error("down");
    };
    const second = await loadSnapshot({ apiUrl: "https://api.example", cacheFile, reuseCache: true, fetchImpl: down });
    expect(second).toEqual(first);
    expect(second).toHaveLength(1);
  });
});
