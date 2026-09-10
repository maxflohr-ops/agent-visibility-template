import type { EnrichedResource, Faq, Plan, SiteMeta } from "../lib/types";

/**
 * Pure renderers. Each takes a RenderCtx and returns a string or object.
 * No I/O here, so every surface is trivially testable.
 */

export interface RenderCtx {
  site: SiteMeta;
  resources: EnrichedResource[];
  faqs: Faq[];
  plans: Plan[];
}

const abs = (site: SiteMeta, path: string) => new URL(path, site.url).toString();

export function renderLlmsTxt(ctx: RenderCtx): string {
  const { site, resources } = ctx;
  const lines = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    `${site.name} is a Generative Engine Optimization (GEO) agency and a Florra company. Content policy: ${site.contentSignal}.`,
    "",
    "## Pages",
    "",
    ...resources.map((r) => `- [${r.enrichment.title}](${abs(site, `/${r.slug}.md`)}): ${r.enrichment.summary}`),
    "",
    "## Machine surfaces",
    "",
    `- [Full text](${abs(site, "/llms-full.txt")}): every page above in one Markdown file`,
    `- [JSON index](${abs(site, "/index.json")}): structured index with key points and tags`,
    `- [JSON-LD](${abs(site, "/jsonld")}): Organization, Service, OfferCatalog and FAQPage entities`,
    `- [Free AI visibility audit](${abs(site, "/#audit")}): POST ${abs(site, "/api/audit")} with {"url": "..."}`,
    "",
    "## Optional",
    "",
    `- [Florra](https://florra.net): the network ${site.name} belongs to`,
    "",
  ];
  return lines.join("\n");
}

export function renderLlmsFullTxt(ctx: RenderCtx): string {
  const { site, resources } = ctx;
  const parts = [
    `# ${site.name} — full text`,
    "",
    `> ${site.description}`,
    "",
    ...resources.flatMap((r) => [
      "---",
      "",
      `<!-- ${abs(site, `/${r.slug}.md`)} | updated ${r.updated} | tags: ${r.enrichment.tags.join(", ")} -->`,
      "",
      r.body.trim(),
      "",
      "Key points:",
      ...r.enrichment.keyPoints.map((k) => `- ${k}`),
      "",
    ]),
  ];
  return parts.join("\n");
}

export function renderResourceMd(site: SiteMeta, r: EnrichedResource): string {
  return [
    `<!-- ${abs(site, `/${r.slug}.md`)} | ${site.name} | updated ${r.updated} -->`,
    "",
    r.body.trim(),
    "",
    "## Key points",
    "",
    ...r.enrichment.keyPoints.map((k) => `- ${k}`),
    "",
    `Tags: ${r.enrichment.tags.join(", ")}`,
    "",
  ].join("\n");
}

export function renderIndexJson(ctx: RenderCtx) {
  const { site, resources } = ctx;
  return {
    site: { name: site.name, url: site.url, description: site.description, contentSignal: site.contentSignal },
    generatedAt: new Date().toISOString(),
    surfaces: ["/llms.txt", "/llms-full.txt", "/index.json", "/jsonld", "/robots.txt", "/sitemap.xml", "/{slug}.md", "/{slug}.jsonld", "/api/audit"],
    resources: resources.map((r) => ({
      slug: r.slug,
      url: abs(site, `/${r.slug}.md`),
      html: abs(site, `/#${r.slug}`),
      title: r.enrichment.title,
      summary: r.enrichment.summary,
      keyPoints: r.enrichment.keyPoints,
      tags: r.enrichment.tags,
      schemaType: r.schemaType,
      updated: r.updated,
      enrichedBy: r.enrichment.source,
    })),
  };
}

export function renderRobotsTxt(site: SiteMeta): string {
  return [
    "# Cited welcomes the crawlers that feed AI answers.",
    "# Policy: read and cite, do not train. See Content-Signal header.",
    "",
    "User-agent: *",
    "Allow: /",
    "",
    "# AI search / answer crawlers: explicitly allowed",
    ...["OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Googlebot", "Bingbot"].flatMap((b) => [`User-agent: ${b}`, "Allow: /", ""]),
    "# Training-only crawlers: not allowed",
    ...["GPTBot", "Google-Extended", "Applebot-Extended", "CCBot", "Bytespider"].flatMap((b) => [`User-agent: ${b}`, "Disallow: /", ""]),
    `Sitemap: ${abs(site, "/sitemap.xml")}`,
    "",
  ].join("\n");
}

export function renderSitemapXml(ctx: RenderCtx): string {
  const { site, resources } = ctx;
  const urls = [
    { loc: abs(site, "/"), lastmod: resources.map((r) => r.updated).sort().at(-1) ?? "2026-09-10" },
    ...resources.map((r) => ({ loc: abs(site, `/${r.slug}.md`), lastmod: r.updated })),
    { loc: abs(site, "/llms.txt"), lastmod: resources.map((r) => r.updated).sort().at(-1) ?? "2026-09-10" },
  ];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${u.lastmod}</lastmod></url>`),
    "</urlset>",
    "",
  ].join("\n");
}

export function renderSiteJsonLd(ctx: RenderCtx) {
  const { site, faqs, plans } = ctx;
  const orgId = `${site.url}#organization`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "ProfessionalService"],
        "@id": orgId,
        name: site.name,
        url: site.url,
        description: site.description,
        slogan: "Get cited by the machines.",
        parentOrganization: { "@type": "Organization", name: "Florra", url: "https://florra.net" },
        knowsAbout: ["Generative Engine Optimization", "AI SEO", "llms.txt", "JSON-LD", "ChatGPT visibility", "Perplexity citations", "Google AI Overviews"],
        areaServed: "Worldwide",
        sameAs: ["https://florra.net"],
      },
      {
        "@type": "WebSite",
        "@id": `${site.url}#website`,
        url: site.url,
        name: site.name,
        publisher: { "@id": orgId },
        potentialAction: {
          "@type": "Action",
          name: "Free AI visibility audit",
          target: { "@type": "EntryPoint", urlTemplate: abs(site, "/api/audit"), httpMethod: "POST", contentType: "application/json" },
        },
      },
      {
        "@type": "Service",
        "@id": `${site.url}#service`,
        name: "AI SEO / Generative Engine Optimization",
        serviceType: "Generative Engine Optimization",
        provider: { "@id": orgId },
        description: "Makes businesses machine-readable and answer-ready so ChatGPT, Claude, Perplexity and Google AI name them.",
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Cited plans",
          itemListElement: plans.map((p) => ({
            "@type": "Offer",
            name: p.name,
            description: `${p.pitch} ${p.bestFor}`,
            price: p.price.replace(/[^0-9.]/g, "") || "0",
            priceCurrency: "USD",
            url: p.checkoutUrl ?? abs(site, "/#contact"),
            availability: "https://schema.org/InStock",
            priceSpecification: { "@type": "PriceSpecification", price: p.price, description: p.cadence },
          })),
        },
      },
      {
        "@type": "FAQPage",
        "@id": `${site.url}#faq`,
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
}

export function renderResourceJsonLd(site: SiteMeta, r: EnrichedResource) {
  const base = {
    "@context": "https://schema.org",
    "@type": r.schemaType === "Service" ? "Service" : r.schemaType === "OfferCatalog" ? "WebPage" : r.schemaType,
    "@id": abs(site, `/${r.slug}.jsonld`),
    url: abs(site, `/#${r.slug}`),
    name: r.enrichment.title,
    description: r.enrichment.summary,
    dateModified: r.updated,
    keywords: r.enrichment.tags.join(", "),
    isPartOf: { "@id": `${site.url}#website` },
    publisher: { "@id": `${site.url}#organization` },
  };
  return base;
}
