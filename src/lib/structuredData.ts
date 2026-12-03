import { FAQ_ITEMS } from "@/content/faq";
import { APP_ORIGIN } from "@/lib/brand";
import { COMPANY } from "@/lib/company";
import { SOCIAL_LINKS } from "@/lib/social";

/* ══════════════ STRUCTURED DATA (schema.org JSON-LD) ══════════════
   One definition, used by scripts/prerender.mjs for every prerendered page.

   Only facts the site already publishes: the brand, the company's legal name,
   the public support contact in the footer, the footer's social profiles and
   the product category. Deliberately NOT here: registration numbers and
   approvals (claims belong in the visible legal copy, not in markup), ratings,
   reviews, customer counts, partners and prices. Add one only once a source of
   record exists.

   The @ids are shared with the app (turbotrade-ui lib/seoSchema.ts), so both
   domains describe the same Organization and the same application. If you
   change an id or a name here, change it there. */

export const SITE_ORIGIN = "https://www.turbotrade.ai";

export const ORGANIZATION_ID = `${SITE_ORIGIN}/#organization`;
export const WEBSITE_ID = `${SITE_ORIGIN}/#website`;
export const APP_ID = `${APP_ORIGIN}/#app`;

type JsonLd = Record<string, unknown>;

const isProfileUrl = (href: string) => /^https:\/\//.test(href);

const organization = (): JsonLd => ({
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: "TurboTrade",
  alternateName: "TurboTrade.ai",
  legalName: COMPANY.entity,
  url: `${SITE_ORIGIN}/`,
  logo: `${SITE_ORIGIN}/android-chrome-192x192.png`,
  sameAs: SOCIAL_LINKS.map((l) => l.href).filter(isProfileUrl),
  contactPoint: [
    {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: COMPANY.email,
      telephone: COMPANY.phone,
      areaServed: "IN",
    },
  ],
});

const website = (): JsonLd => ({
  "@type": "WebSite",
  "@id": WEBSITE_ID,
  name: "TurboTrade.ai",
  url: `${SITE_ORIGIN}/`,
  inLanguage: "en-IN",
  publisher: { "@id": ORGANIZATION_ID },
});

const softwareApplication = (): JsonLd => ({
  "@type": "SoftwareApplication",
  "@id": APP_ID,
  name: "TurboTrade.ai",
  url: APP_ORIGIN,
  applicationCategory: "FinanceApplication",
  operatingSystem: "Web",
  description:
    "Automated algorithmic trading for Indian retail traders: rule-based NIFTY and Bank NIFTY options strategies that run on your own broker account.",
  publisher: { "@id": ORGANIZATION_ID },
});

/* The visible FAQ, verbatim (src/content/faq.ts). */
const faqPage = (): JsonLd => ({
  "@type": "FAQPage",
  "@id": `${SITE_ORIGIN}/#faq`,
  isPartOf: { "@id": WEBSITE_ID },
  mainEntity: FAQ_ITEMS.map(({ q, a }) => ({
    "@type": "Question",
    name: q,
    acceptedAnswer: { "@type": "Answer", text: a },
  })),
});

/* The @graph for one route. Every page identifies the Organization and the
   website; only the home page, which shows the product and the FAQ, also
   carries the application and the FAQPage. */
export function pageStructuredData(path: string): JsonLd {
  const graph = [organization(), website()];
  if (path === "/") graph.push(softwareApplication(), faqPage());
  return { "@context": "https://schema.org", "@graph": graph };
}

/* Safe inside a <script> element: "<" cannot open a closing tag or a comment,
   and U+2028/2029 are legal in JSON but not in every JavaScript parser. */
export const serializeJsonLd = (data: unknown): string =>
  JSON.stringify(data).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

export const structuredDataScript = (path: string): string =>
  `<script type="application/ld+json">${serializeJsonLd(pageStructuredData(path))}</script>`;
