import type { ReactNode } from "react";
import snapshot from "virtual:strategy-snapshot";
import { useStrategies } from "@/lib/useStrategies";
import { APP_LOGIN_URL, APP_SIGNUP_URL } from "@/lib/brand";
import {
  formatPct,
  formatRupees,
  formatSignedRupees,
  type StrategyRow,
} from "@/lib/strategies";

/* ══════════════ STRATEGIES ══════════════
   Every strategy we run, in one table, read live from the app — the same
   public listing as app.turbotrade.ai/marketplace. A visitor can look but not
   switch anything on: each row, and the CTA under the table, hands off to
   sign-up.

   Shown, as on the Marketplace: name, position type and index, required margin
   and the 12-month net return. The 12-month equity curve is locked: it is a
   fixed, blurred placeholder, the same for every strategy, and the real curve
   is never read (see lib/strategies.ts). Never add another metric here.

   Below 900px each row becomes a card; the .st-k labels only show there. */

/* One mark per strategy, keyed by brand name. A strategy the app adds before
   this map is updated falls back to the generic line icon. */
const ICONS: Record<string, ReactNode> = {
  Venguard: (
    <>
      <path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6z" />
      <path d="m8.5 12.5 3.5-3.5 3.5 3.5" />
      <path d="m8.5 16 3.5-3.5 3.5 3.5" />
    </>
  ),
  Vector: (
    <>
      <path d="M5.5 18.5 18 6" />
      <path d="M11 6h7v7" />
      <circle cx="5.5" cy="18.5" r="1.8" />
    </>
  ),
  Apex: (
    <>
      <path d="M2.5 19.5 9 8.5l3.4 5.4L15 10l6.5 9.5z" />
      <path d="M15 10V4.2l3.6 1.3L15 6.8" />
    </>
  ),
  Nexus: (
    <>
      <circle cx="12" cy="12" r="2.4" />
      <circle cx="5" cy="6" r="1.8" />
      <circle cx="19" cy="6" r="1.8" />
      <circle cx="5" cy="18" r="1.8" />
      <circle cx="19" cy="18" r="1.8" />
      <path d="M6.4 7.2 10.2 10.5M17.6 7.2l-3.8 3.3M6.4 16.8l3.8-3.3M17.6 16.8l-3.8-3.3" />
    </>
  ),
  Velocity: (
    <>
      <path d="M3.5 17a8.5 8.5 0 0 1 17 0" />
      <path d="m12 17 4.8-5.6" />
      <circle cx="12" cy="17" r="1.4" fill="currentColor" stroke="none" />
      <path d="M6.2 11.2l1.1 1.1M12 8.3v1.5M17.8 11.2l-1.1 1.1" />
    </>
  ),
  Cadence: (
    <>
      <path d="M8 20.5h8L13.8 5h-3.6z" />
      <path d="m12 16.5 4.6-9.5" />
      <path d="M14.8 10.4h2.4" />
      <path d="M6.5 20.5h11" />
    </>
  ),
  Horizon: (
    <>
      <path d="M2.5 16.5h19" />
      <path d="M6.5 16.5a5.5 5.5 0 0 1 11 0" />
      <path d="M12 5.5v2.2M5.3 8.6l1.5 1.5M18.7 8.6l-1.5 1.5" />
      <path d="M6 20h12" />
    </>
  ),
  Gravity: (
    <>
      <circle cx="12" cy="12" r="4.2" />
      <ellipse cx="12" cy="12" rx="10" ry="3.6" transform="rotate(-24 12 12)" />
      <circle cx="19.6" cy="7.4" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  Inertia: (
    <>
      <path d="M3 4.5h18" />
      <path d="M9 4.5V14M13 4.5V14M17 4.5V14" />
      <circle cx="9" cy="16" r="2" />
      <circle cx="13" cy="16" r="2" />
      <circle cx="17" cy="16" r="2" />
    </>
  ),
};
const FALLBACK_ICON = <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />;

const Lock = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
    <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
  </svg>
);

const Arrow = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/* A fixed, blurred stand-in for the 12-month equity curve: one shape for every
   strategy, built from no data, so nothing can be read off the blur. */
function LockedCurve() {
  return (
    <span className="st-lockc">
      <svg className="st-lockc-g" viewBox="0 0 120 32" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,32 L0,26 C14,24 20,27 32,21 S52,17 64,14 S86,16 98,8 S112,5 120,3 L120,32 Z" className="a" />
        <path d="M0,26 C14,24 20,27 32,21 S52,17 64,14 S86,16 98,8 S112,5 120,3" className="l" />
      </svg>
      <span className="st-lockc-b" aria-hidden="true">
        <Lock />
      </span>
      <span className="sr-only">12 month equity curve available after sign-up</span>
    </span>
  );
}

function Row({ s }: { s: StrategyRow }) {
  const meta = [s.type, s.index].filter(Boolean).join(" · ");
  return (
    <a className="st-row" role="row" data-cta="strategy-row" href={APP_SIGNUP_URL} target="_blank" rel="noopener noreferrer">
      <span className="st-name" role="cell">
        <span className="st-ic" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            {ICONS[s.name] ?? FALLBACK_ICON}
          </svg>
        </span>
        <span>
          <b>{s.name}</b>
          {meta && <span className="st-sub">{meta}</span>}
        </span>
      </span>
      <span className="st-c st-chart" role="cell">
        <span className="st-k">12M equity curve</span>
        <LockedCurve />
      </span>
      <span className="st-c st-num" role="cell">
        <span className="st-k">Required margin</span>
        {s.margin === null ? <span className="st-dash">Pending</span> : formatRupees(s.margin)}
      </span>
      <span className="st-c st-num st-ret" role="cell">
        <span className="st-k">12M return</span>
        {s.pnl === null ? (
          <span className="st-dash">—</span>
        ) : (
          <>
            <span className={s.pnl > 0 ? "up" : s.pnl < 0 ? "dn" : undefined}>{formatSignedRupees(s.pnl)}</span>
            {s.pct !== null && <span className="st-pct">{formatPct(s.pct)}</span>}
          </>
        )}
      </span>
    </a>
  );
}

/* While the live list loads, a strategy known at build time shows its name,
   type and index (so the prerendered page and a slow first paint are not an
   empty table) with only the numbers still loading. No margin or return is ever
   taken from the build — see scripts/strategySnapshot.mjs. */
function PendingRow({ s }: { s: { name: string; index: string; type: string } }) {
  const meta = [s.type, s.index].filter(Boolean).join(" · ");
  return (
    <div className="st-row st-skel" role="row">
      <span className="st-name" role="cell">
        <span className="st-ic" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            {ICONS[s.name] ?? FALLBACK_ICON}
          </svg>
        </span>
        <span>
          <b>{s.name}</b>
          {meta && <span className="st-sub">{meta}</span>}
        </span>
      </span>
      <span className="st-c st-chart" role="cell">
        <span className="st-k">12M equity curve</span>
        <LockedCurve />
      </span>
      <span className="st-c st-num" role="cell">
        <span className="st-k">Required margin</span>
        <span className="st-bone st-skel-c" style={{ width: 80 }} aria-label="Loading" />
      </span>
      <span className="st-c st-num st-ret" role="cell">
        <span className="st-k">12M return</span>
        <span className="st-bone st-skel-c" style={{ width: 90 }} aria-label="Loading" />
      </span>
    </div>
  );
}

/* Placeholder rows hold the table's height while the list loads, so the page
   below does not jump when it arrives. */
function SkeletonRow() {
  return (
    <div className="st-row st-skel" role="row" aria-hidden="true">
      <span className="st-name">
        <span className="st-ic" />
        <span className="st-bone" style={{ width: 110 }} />
      </span>
      <span className="st-bone st-bone-chart" />
      <span className="st-bone st-skel-c" style={{ width: 80, justifySelf: "end" }} />
      <span className="st-bone st-skel-c" style={{ width: 90, justifySelf: "end" }} />
    </div>
  );
}

/* The month the listing was last refreshed, for the fine print. */
function asOfLabel(asOf: string | null): string | null {
  if (!asOf) return null;
  const d = new Date(asOf.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

export default function Strategies() {
  const { data, isPending, isError, refetch, isFetching } = useStrategies();

  const rows = data?.rows ?? [];
  const listed = asOfLabel(data?.asOf ?? null);

  return (
    <section id="strategies" className="defer-paint">
      <div className="wrap">
        <div className="w-head st-headrow">
          <div>
            <span className="eyebrow">The strategies</span>
            <h2>
              Mix your styles. <span className="hl">Run them side by side.</span>
            </h2>
          </div>
          <p className="lede">
            Switch on as many as your slots and capital allow. Each runs at its own size, on its own rules.
          </p>
        </div>

        <div className="st-table" role="table" aria-label="TurboTrade strategies" aria-busy={isPending}>
          <div className="st-head" role="row">
            <span role="columnheader">Strategy</span>
            <span role="columnheader" className="st-lockh">
              <Lock />
              12M equity curve
            </span>
            <span role="columnheader" className="r">
              Required margin
            </span>
            <span role="columnheader" className="r">
              12M return
            </span>
          </div>

          {isPending &&
            (snapshot.length > 0
              ? snapshot.map((s) => <PendingRow key={s.id} s={s} />)
              : Array.from({ length: 6 }, (_, i) => <SkeletonRow key={i} />))}

          {isError && (
            <div className="st-msg" role="row">
              <span role="cell">
                We couldn&rsquo;t load the strategies just now.{" "}
                <button type="button" onClick={() => refetch()} disabled={isFetching}>
                  {isFetching ? "Trying again…" : "Try again"}
                </button>
              </span>
            </div>
          )}

          {!isPending && !isError && rows.length === 0 && (
            <div className="st-msg" role="row">
              <span role="cell">No strategies are listed right now. Check back soon.</span>
            </div>
          )}

          {rows.map((s) => (
            <Row key={s.id} s={s} />
          ))}
        </div>

        <div className="st-cta">
          <a className="btn btn-d" data-cta="strategies" href={APP_SIGNUP_URL} target="_blank" rel="noopener noreferrer">
            Sign up to see every record
            <Arrow />
          </a>
          <span className="st-login">
            Already have an account?{" "}
            <a data-cta="strategies" href={APP_LOGIN_URL} target="_blank" rel="noopener noreferrer">
              Log in
            </a>
          </span>
        </div>

        <p className="st-fine">
          12-month returns are net of taxes and statutory charges, before brokerage and slippage, on 1 lot.
          Past performance does not indicate future results. Required margin is for 1 lot.
          {listed && <> Strategies listed as of {listed}.</>}
        </p>
      </div>
    </section>
  );
}
