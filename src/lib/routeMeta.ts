import { LEGAL_NAV } from "@/content/legal/meta";

/* The <title>, description and canonical path of every prerendered page.
   scripts/prerender.mjs writes these into each page's static HTML, so a crawler
   that never runs JavaScript still gets a distinct title and description per
   URL. (LegalDoc sets the same title again in the browser.) */

export interface RouteMeta {
  path: string;
  title: string;
  description: string;
  /* Pages that should not be indexed (the 404). */
  noindex?: boolean;
  /* Source file of the route's lazy page. The prerender preloads its chunk from
     this route's HTML, so the browser does not wait for the entry script to run
     before it discovers the chunk it must hydrate with. */
  chunk?: string;
}

const LEGAL_CHUNK = "src/pages/LegalDoc.tsx";

const HOME_TITLE = "TurboTrade.ai · Trading that runs without you";
const HOME_DESCRIPTION =
  "Ready-made trading strategies on auto-pilot in your own broker account — your money never leaves your broker. SEBI registered. No profit share.";

/* Search-result descriptions for the legal pages. The short `summary` in
   LEGAL_NAV is written for the on-page list and llms.txt; a search snippet has
   room for 110-160 characters, so each page gets a fuller one here that names
   the brand and the subject. Every legal slug needs an entry (the test checks). */
const LEGAL_DESCRIPTIONS: Record<string, string> = {
  legal:
    "All TurboTrade.ai legal and compliance documents in one place: terms, privacy, refund policy, risk disclosure, SEBI disclosures and grievance redressal.",
  terms:
    "TurboTrade.ai terms and conditions: the rules for using the platform, plan details and fees, and the SEBI Most Important Terms and Conditions (MITC).",
  privacy:
    "How TurboTrade.ai handles your data: what we collect and why, who can see it, and the rights you have over your personal information.",
  "cancellation-refund":
    "TurboTrade.ai cancellation and refund policy: when subscription fees are refundable, when they are not, and exactly how any refund is calculated.",
  disclaimer:
    "Risk disclosure for TurboTrade.ai: the risks of automated algorithmic trading, backtested results, broker API use, and our SEBI regulatory status.",
  "grievance-redressal":
    "How to raise a complaint with TurboTrade.ai: where to write, response timelines, and escalation to SEBI SCORES and the Smart ODR portal.",
  "investor-charter":
    "The SEBI Investor Charter for Research Analysts as followed by TurboTrade.ai: services offered, your rights as an investor, and your do's and don'ts.",
  disclosures:
    "TurboTrade.ai regulatory disclosures: company regulatory details, key officers, the escalation matrix and mandatory SEBI disclosures for Research Analysts.",
  "complaint-board":
    "TurboTrade.ai complaint board: the monthly complaint data that SEBI requires registered Research Analysts to disclose, published each month.",
  "accessibility-statement":
    "TurboTrade.ai accessibility statement: our commitment to WCAG 2.2 AA, the accessibility features available, and how to report an accessibility barrier.",
};

export const ROUTE_META: RouteMeta[] = [
  { path: "/", title: HOME_TITLE, description: HOME_DESCRIPTION },
  {
    path: "/broker-partner-program",
    chunk: "src/pages/BrokerPartnerProgram.tsx",
    title: "Broker Partner Program · TurboTrade.ai",
    description:
      "Partner with TurboTrade.ai: connect your brokerage with ready-made, rule-based algorithmic strategies and offer them to your clients inside their own accounts.",
  },
  {
    path: "/contact",
    title: "Contact · TurboTrade.ai",
    description:
      "Contact the TurboTrade.ai team for product support, broker and business partnerships, and legal or compliance queries.",
  },
  {
    path: "/upcoming",
    chunk: "src/pages/Upcoming.tsx",
    title: "Coming Soon · TurboTrade.ai",
    description:
      "TurboTrade.ai is finalizing its platform and broker connections. The trading dashboard and strategy marketplace will be active shortly.",
  },
  ...LEGAL_NAV.map(({ slug, label, summary }) => ({
    path: `/${slug}`,
    chunk: LEGAL_CHUNK,
    title: `${label} · TurboTrade.ai`,
    description: LEGAL_DESCRIPTIONS[slug] ?? summary,
  })),
];

export const NOT_FOUND_META: RouteMeta = {
  path: "/404",
  title: "Page not found · TurboTrade.ai",
  description: "This page does not exist.",
  noindex: true,
};
