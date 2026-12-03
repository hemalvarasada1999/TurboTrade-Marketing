import { describe, expect, it } from "vitest";

import { FAQ_ITEMS } from "@/content/faq";
import { ROUTE_META } from "./routeMeta";
import { ORGANIZATION_ID, WEBSITE_ID, APP_ID, pageStructuredData, serializeJsonLd, structuredDataScript } from "./structuredData";

type Node = Record<string, unknown> & { "@type": string; "@id"?: string };
const graph = (path: string) => (pageStructuredData(path)["@graph"] as Node[]);

describe("structured data", () => {
  it("shares the app's @ids so both domains describe one organization and one application", () => {
    expect(ORGANIZATION_ID).toBe("https://www.turbotrade.ai/#organization");
    expect(WEBSITE_ID).toBe("https://www.turbotrade.ai/#website");
    expect(APP_ID).toMatch(/^https:\/\/.+\/#app$/);
  });

  it("gives every page the organization and website, and only the home page the rest", () => {
    for (const { path } of ROUTE_META) {
      const types = graph(path).map((n) => n["@type"]);
      expect(types.slice(0, 2)).toEqual(["Organization", "WebSite"]);
      expect(types.includes("FAQPage")).toBe(path === "/");
      expect(types.includes("SoftwareApplication")).toBe(path === "/");
    }
  });

  it("makes every reference resolve inside the graph or to a shared id", () => {
    const ids = new Set(graph("/").map((n) => n["@id"]));
    const refs = JSON.stringify(graph("/")).match(/"@id":"[^"]+"/g) ?? [];
    for (const ref of refs) expect(ids.has(ref.slice(7, -1)) || ref.includes("#app")).toBe(true);
  });

  it("repeats the visible FAQ exactly, one Question per item", () => {
    const faq = graph("/").find((n) => n["@type"] === "FAQPage")!;
    const main = faq.mainEntity as { name: string; acceptedAnswer: { text: string } }[];
    expect(main.map((m) => [m.name, m.acceptedAnswer.text])).toEqual(FAQ_ITEMS.map((i) => [i.q, i.a]));
  });

  it("states no rating, review, price, registration number or customer count", () => {
    const json = JSON.stringify(pageStructuredData("/"));
    for (const banned of ["aggregateRating", "review", "offers", "price", "taxID", "vatID", "iso6523Code", "numberOfEmployees"]) {
      expect(json).not.toContain(`"${banned}"`);
    }
  });

  it("uses only https profile URLs in sameAs", () => {
    const org = graph("/")[0];
    for (const url of org.sameAs as string[]) expect(url).toMatch(/^https:\/\//);
  });

  it("cannot be broken out of its <script> tag", () => {
    const out = serializeJsonLd({ a: "</script><script>alert(1)</script> " });
    expect(out).not.toContain("<");
    expect(out).not.toContain(" ");
    expect(JSON.parse(out).a).toBe("</script><script>alert(1)</script> ");
    expect(structuredDataScript("/").match(/<script/g)).toHaveLength(1);
  });
});
