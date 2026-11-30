import { FAQ_ITEMS } from "@/content/faq";
import { LEGAL_NAV } from "@/content/legal/meta";
import { APP_ORIGIN } from "@/lib/brand";
import { COMPANY } from "@/lib/company";
import { ROUTE_META } from "@/lib/routeMeta";
import { SITE_ORIGIN } from "@/lib/structuredData";

/* ══════════════ llms.txt and llms-full.txt ══════════════
   Plain-text indexes for AI assistants, written to dist/ by scripts/prerender.mjs.
   They are generated from the same sources as the pages (the route list, the
   legal list, the FAQ), so they cannot drift from the site or name a page that
   does not exist. This is the knowledge index for both domains; the app's own
   /llms.txt points here.

   Contains nothing that is not already public on this site, and no
   regulatory-status, return or price claims: those live in the visible legal
   and product copy, where they carry their context and their disclosures.
   Not a replacement for the HTML, robots.txt or the sitemap. */

const NAME = "TurboTrade.ai";
const SUMMARY =
  "TurboTrade runs ready-made, rule-based algorithmic trading strategies on auto-pilot inside your own broker account, so your money stays with your broker.";

const url = (path: string) => (path === "/" ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`);
const legalPaths = new Set(LEGAL_NAV.map(({ slug }) => `/${slug}`));

/* The home page's own description carries price and registration claims, so it is
   described here instead. Every other page uses its meta description. */
const HOME_LINE = "What TurboTrade is, how it works, plans and frequently asked questions.";

const entry = ({ path, title, description }: (typeof ROUTE_META)[number]) =>
  `- [${title.replace(/ · TurboTrade\.ai$/, "")}](${url(path)}): ${path === "/" ? HOME_LINE : description}`;

const pages = () => ROUTE_META.filter((r) => !r.noindex && !legalPaths.has(r.path)).map(entry);
const legal = () => ROUTE_META.filter((r) => !r.noindex && legalPaths.has(r.path)).map(entry);

const product = () => [
  `- [Strategy marketplace](${APP_ORIGIN}/marketplace): the public catalogue of strategies on the TurboTrade app.`,
  `- [Create an account](${APP_ORIGIN}/auth/signup): sign up and connect a broker.`,
  `- [App index](${APP_ORIGIN}/llms.txt): the app's own llms.txt, which points back to this one.`,
];

export function buildLlmsTxt(): string {
  return [
    `# ${NAME}`,
    "",
    `> ${SUMMARY}`,
    "",
    "## Pages",
    "",
    ...pages(),
    "",
    "## Legal and compliance",
    "",
    ...legal(),
    "",
    "## Product",
    "",
    ...product(),
    "",
    "## Optional",
    "",
    `- [Full text](${SITE_ORIGIN}/llms-full.txt): the same index with the frequently asked questions in full.`,
    "",
  ].join("\n");
}

export function buildLlmsFullTxt(): string {
  return [
    `# ${NAME}`,
    "",
    `> ${SUMMARY}`,
    "",
    `${NAME} is operated by ${COMPANY.entity}. Support: ${COMPANY.email}.`,
    "",
    "## Frequently asked questions",
    "",
    ...FAQ_ITEMS.flatMap(({ q, a }) => [`### ${q}`, "", a, ""]),
    "## Pages",
    "",
    ...pages(),
    "",
    "## Legal and compliance",
    "",
    ...legal(),
    "",
    "## Product",
    "",
    ...product(),
    "",
  ].join("\n");
}

/* A non-production build (staging, preview) must not advertise itself to AI
   crawlers any more than to search engines: it gets a notice and no links. */
export const NON_PRODUCTION_LLMS_TXT = `# ${NAME}\n\n> This is a non-production deployment and is not meant to be indexed or cited. See ${SITE_ORIGIN}/llms.txt.\n`;
