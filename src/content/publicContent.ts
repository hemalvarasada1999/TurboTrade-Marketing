/* ══════════════ PUBLIC LEARNING CONTENT: ALLOWLIST ══════════════
   The foundation for a public educational hub on this site. The authenticated Help
   Center in the app (turbotrade-ui data/help) stays where it is; an article there
   being approved for signed-in users is NOT approval to publish it here.

   Nothing is public until it is listed in PUBLIC_CONTENT, with who approved it and
   when. Routes, the sitemap, JSON-LD and llms.txt must all be generated from this
   list (and the legal list), never from the Help Center, so the one place to
   audit what is exposed is this file.

   Do not copy an article's text into both repositories. Move it here and have the
   app link to it, or leave it in the app. Product and compliance approval is
   required first: see "Public-content publication inventory" in the audit report.

   Empty on purpose today: nothing has been approved. The tests in
   publicContent.test.ts fail if an entry lacks an approval or leaks into the
   sitemap, llms.txt or structured data before its route exists. */

export type PublicContentKind = "article" | "glossary-term" | "broker-guide";

export interface PublicContentEntry {
  /* URL-safe, unique; the page lives at /learn/<slug> once a route exists. */
  slug: string;
  kind: PublicContentKind;
  title: string;
  description: string;
  /* Who approved this for public use, and when (ISO date). Required. */
  approvedBy: string;
  approvedOn: string;
}

export const PUBLIC_CONTENT: readonly PublicContentEntry[] = [];
