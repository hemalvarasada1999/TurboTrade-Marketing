import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchStrategies, formatPct, formatRupees, formatSignedRupees } from "@/lib/strategies";

const matrix = {
  success: true,
  data: {
    asOf: "2026-11-28",
    strategies: [
      {
        strategyInstrumentId: 7,
        slug: "apex-nifty",
        name: "Apex",
        strategyType: "Intraday",
        underlying: "NIFTY",
        available: true,
        requiredMargin: 350000,
        marginPending: false,
        netReturns: { "12M": { netPnl: 195760.4, pctOfMargin: 55.93 } },
        /* must never reach the page */
        pnlCurve12m: { from: "2025-11-28", to: "2026-11-28", points: [{ date: "2026-01-01", amount: 1 }] },
        sharpe: 2.1,
      },
      { strategyInstrumentId: 8, name: "Gone", available: false },
      {
        strategyInstrumentId: 9,
        name: "Pending",
        underlying: "BANKNIFTY",
        marginPending: true,
        requiredMargin: null,
        netReturns: { "12M": { netPnl: -1200, pctOfMargin: null } },
      },
    ],
  },
};

afterEach(() => vi.unstubAllGlobals());

describe("strategy list", () => {
  it("reads the public v2 listing and keeps only the allowed fields", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => matrix });
    vi.stubGlobal("fetch", fetchMock);

    const { rows, asOf } = await fetchStrategies();

    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/fe\/v2\/explore-strategies\/listing\/returns-matrix$/);
    expect(asOf).toBe("2026-11-28");
    expect(rows).toEqual([
      { id: 7, name: "Apex", index: "NIFTY", type: "Intraday", margin: 350000, pnl: 195760.4, pct: 55.93 },
      { id: 9, name: "Pending", index: "BANKNIFTY", type: "", margin: null, pnl: -1200, pct: null },
    ]);
    expect(JSON.stringify(rows)).not.toMatch(/curve|points|sharpe/i);
  });

  it("fails on a non-ok response or an unsuccessful envelope", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    await expect(fetchStrategies()).rejects.toThrow("500");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: false, message: "no" }) }));
    await expect(fetchStrategies()).rejects.toThrow("no");
  });

  it("formats rupees with Indian grouping and a true minus sign", () => {
    expect(formatRupees(350000)).toBe("₹3,50,000");
    expect(formatSignedRupees(44741.6)).toBe("+₹44,742");
    expect(formatSignedRupees(-1200)).toBe("−₹1,200");
    expect(formatPct(55.93)).toBe("+55.93%");
    expect(formatPct(-9.98)).toBe("−9.98%");
  });
});
