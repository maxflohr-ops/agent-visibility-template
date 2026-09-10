import { describe, expect, it } from "vitest";
import { faqs, plans, resources } from "../src/lib/content";
import { fallbackEnrichment } from "../src/enrichment/index";
import { renderIndexJson, renderLlmsFullTxt, renderLlmsTxt, renderRobotsTxt, renderSiteJsonLd, renderSitemapXml, type RenderCtx } from "../src/enrichment/surfaces";
import { botAllowed, parseRobots } from "../src/lib/audit";

const site = { name: "Cited", url: "https://cited.test/", description: "desc", contentSignal: "ai-input=yes, search=yes, ai-train=no" };
const ctx: RenderCtx = {
  site,
  resources: resources.map((r) => ({ ...r, enrichment: fallbackEnrichment(r) })),
  faqs,
  plans,
};

describe("llms.txt", () => {
  const out = renderLlmsTxt(ctx);
  it("starts with an H1 and a blockquote summary", () => {
    expect(out.startsWith("# Cited\n\n> desc")).toBe(true);
  });
  it("links every resource as markdown", () => {
    for (const r of resources) expect(out).toContain(`https://cited.test/${r.slug}.md`);
  });
});

describe("llms-full.txt", () => {
  it("contains every body", () => {
    const out = renderLlmsFullTxt(ctx);
    for (const r of resources) expect(out).toContain(r.body.trim().split("\n")[0]);
  });
});

describe("robots.txt", () => {
  const rules = parseRobots(renderRobotsTxt(site));
  it("welcomes search crawlers and declines training crawlers", () => {
    for (const b of ["OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Googlebot", "Bingbot"]) expect(botAllowed(rules, b).allowed).toBe(true);
    for (const b of ["GPTBot", "Google-Extended", "CCBot"]) expect(botAllowed(rules, b).allowed).toBe(false);
  });
  it("declares the sitemap", () => {
    expect(rules.sitemaps).toEqual(["https://cited.test/sitemap.xml"]);
  });
});

describe("sitemap.xml", () => {
  it("lists home and every resource", () => {
    const out = renderSitemapXml(ctx);
    expect(out).toContain("<loc>https://cited.test/</loc>");
    for (const r of resources) expect(out).toContain(`<loc>https://cited.test/${r.slug}.md</loc>`);
  });
});

describe("index.json", () => {
  it("has one entry per resource with fallback enrichment", () => {
    const out = renderIndexJson(ctx);
    expect(out.resources).toHaveLength(resources.length);
    expect(out.resources.every((r) => r.enrichedBy === "fallback")).toBe(true);
  });
});

describe("site JSON-LD", () => {
  const ld = renderSiteJsonLd(ctx) as { "@graph": Array<Record<string, unknown>> };
  it("carries Organization, WebSite, Service and FAQPage", () => {
    const types = ld["@graph"].map((n) => n["@type"]).flat();
    expect(types).toEqual(expect.arrayContaining(["Organization", "WebSite", "Service", "FAQPage"]));
  });
  it("has one FAQ question per faq", () => {
    const faq = ld["@graph"].find((n) => n["@type"] === "FAQPage") as { mainEntity: unknown[] };
    expect(faq.mainEntity).toHaveLength(faqs.length);
  });
  it("has one offer per plan", () => {
    const svc = ld["@graph"].find((n) => n["@type"] === "Service") as { hasOfferCatalog: { itemListElement: unknown[] } };
    expect(svc.hasOfferCatalog.itemListElement).toHaveLength(plans.length);
  });
});
