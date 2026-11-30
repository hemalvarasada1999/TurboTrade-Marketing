/* ══════════════ STRATEGY LIST ══════════════
   The public strategy table on the home page shows the same listing as the
   app's signed-out Marketplace (app.turbotrade.ai/marketplace): the open
   `fe/v2` Explore API, no login, no cookies. The marketing site can only show a
   strategy, never switch one on — every row hands off to the app instead.

   What leaves this file mirrors the Marketplace's public allowlist: name,
   position type, index, required margin and the 12-month net return (rupees and
   % of margin). The 12-month P&L curve is NOT read at all — the response's
   `pnlCurve12m` is dropped on receipt, and the column draws a fixed, blurred
   placeholder that is identical for every strategy, so nothing can be read off
   it. Nothing else from the API (ratios, drawdowns, daily points) reaches the
   DOM.

   CORS: the API allows https://www.turbotrade.ai and https://app.turbotrade.ai
   and rejects localhost, so the dev server goes through the /appapi proxy in
   vite.config.ts. */

const API_ORIGIN = import.meta.env.DEV
  ? "/appapi"
  : (import.meta.env.VITE_API_URL || "https://appapi.turbotrade.ai").replace(/\/+$/, "");

const LISTING_URL = "fe/v2/explore-strategies/listing/returns-matrix";

/* ─── the wire format, only as much of it as we read ─── */

type NetReturnDTO = {
  netPnl?: number | null;
  pctOfMargin?: number | null;
};

type MatrixRowDTO = {
  strategyInstrumentId: number;
  slug?: string;
  name: string;
  /* "Intraday" | "Positional" … */
  strategyType?: string | null;
  /* "NIFTY", "BANKNIFTY" … */
  underlying?: string | null;
  available?: boolean;
  requiredMargin?: number | null;
  marginPending?: boolean;
  netReturns?: Record<string, NetReturnDTO | null> | null;
};

type MatrixResponse = {
  success: boolean;
  message?: string;
  data?: { asOf?: string; strategies?: MatrixRowDTO[] } | null;
};

/* ─── what the table renders ─── */

export type StrategyRow = {
  id: number;
  name: string;
  /* the index it trades, e.g. NIFTY */
  index: string;
  /* "Intraday" | "Positional"; empty when the app has not said */
  type: string;
  /* null while the margin is pending */
  margin: number | null;
  /* 12-month net return: rupees, and % of required margin (null while pending) */
  pnl: number | null;
  pct: number | null;
};

export type StrategyList = { rows: StrategyRow[]; asOf: string | null };

export async function fetchStrategies(signal?: AbortSignal): Promise<StrategyList> {
  const res = await fetch(`${API_ORIGIN}/${LISTING_URL}`, {
    headers: { Accept: "application/json" },
    signal,
  });
  if (!res.ok) throw new Error(`Strategy list request failed (${res.status})`);

  const json = (await res.json()) as MatrixResponse;
  if (!json.success) throw new Error(json.message || "Strategy list request failed");

  const rows = (json.data?.strategies ?? [])
    .filter((s) => s.available !== false)
    .map(toRow);

  /* Keep the API's order: the Marketplace's own default (best 12-month result first). */
  return { rows, asOf: json.data?.asOf ?? null };
}

const num = (v: number | null | undefined) => (typeof v === "number" && Number.isFinite(v) ? v : null);

function toRow(d: MatrixRowDTO): StrategyRow {
  const twelve = d.netReturns?.["12M"] ?? d.netReturns?.["1Y"] ?? null;
  return {
    id: d.strategyInstrumentId,
    name: d.name,
    index: d.underlying ?? "",
    type: d.strategyType ?? "",
    margin: d.marginPending ? null : num(d.requiredMargin),
    pnl: num(twelve?.netPnl),
    pct: num(twelve?.pctOfMargin),
  };
}

/* ─── formatting ─── */

/* ₹3,50,000 — whole rupees, Indian digit grouping. */
export function formatRupees(n: number): string {
  return `₹${Math.abs(Math.round(n)).toLocaleString("en-IN")}`;
}

/* +₹44,742 · −₹1,200. A true minus sign, not a hyphen: the figures are set in
   tabular numerals and a hyphen sits visibly shorter and lower. */
export function formatSignedRupees(n: number): string {
  const r = Math.round(n);
  return `${r > 0 ? "+" : r < 0 ? "−" : ""}${formatRupees(r)}`;
}

/* +62.13% · −9.98% */
export function formatPct(n: number): string {
  const body = `${Math.abs(n).toFixed(2)}%`;
  if (n < 0) return `−${body}`;
  return n > 0 ? `+${body}` : body;
}
