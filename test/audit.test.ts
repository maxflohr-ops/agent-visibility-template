import { describe, expect, it } from "vitest";
import { botAllowed, extractJsonLd, gradeFor, jsonLdTypes, meta, normalizeUrl, parseRobots, tag, visibleWordCount } from "../src/lib/audit";

describe("robots parsing", () => {
  const robots = `
User-agent: *
Allow: /
Sitemap: https://x.com/sitemap.xml

User-agent: GPTBot
User-agent: CCBot
Disallow: /

User-agent: PerplexityBot
Disallow: /private
Allow: /
`;
  const rules = parseRobots(robots);

  it("groups consecutive user-agents", () => {
    expect(rules.groups).toHaveLength(3);
    expect(rules.groups[1].agents).toEqual(["gptbot", "ccbot"]);
    expect(rules.sitemaps).toEqual(["https://x.com/sitemap.xml"]);
  });

  it("blocks bots with an explicit Disallow: /", () => {
    expect(botAllowed(rules, "GPTBot")).toEqual({ allowed: false, explicit: true });
    expect(botAllowed(rules, "CCBot")).toEqual({ allowed: false, explicit: true });
  });

  it("falls back to the wildcard group for unnamed bots", () => {
    expect(botAllowed(rules, "ClaudeBot")).toEqual({ allowed: true, explicit: false });
  });

  it("allows root when only a subpath is disallowed", () => {
    expect(botAllowed(rules, "PerplexityBot").allowed).toBe(true);
  });

  it("treats a wildcard Disallow: / as blocking everyone unnamed", () => {
    const r = parseRobots("User-agent: *\nDisallow: /\n\nUser-agent: Googlebot\nAllow: /");
    expect(botAllowed(r, "OAI-SearchBot").allowed).toBe(false);
    expect(botAllowed(r, "Googlebot").allowed).toBe(true);
  });

  it("allows everything when robots is empty", () => {
    expect(botAllowed(parseRobots(""), "GPTBot")).toEqual({ allowed: true, explicit: false });
  });
});

describe("html extraction", () => {
  const html = `<html><head><title>Acme Plumbing — Austin</title>
<meta name="description" content="24/7 emergency plumber in Austin, TX.">
<meta property="og:title" content="Acme">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"LocalBusiness","name":"Acme"},{"@type":"FAQPage"}]}</script>
</head><body><h1>Acme</h1><h2>Do you work weekends?</h2><p>Yes we do, every single day of the week, holidays included.</p><script>var x=1</script></body></html>`;

  it("reads title and meta", () => {
    expect(tag(html, "title")).toBe("Acme Plumbing — Austin");
    expect(meta(html, "description")).toBe("24/7 emergency plumber in Austin, TX.");
    expect(meta(html, "og:title")).toBe("Acme");
  });

  it("extracts JSON-LD from @graph", () => {
    const ld = extractJsonLd(html);
    expect(jsonLdTypes(ld)).toEqual(["LocalBusiness", "FAQPage"]);
  });

  it("ignores malformed JSON-LD", () => {
    expect(extractJsonLd('<script type="application/ld+json">{oops</script>')).toEqual([]);
  });

  it("counts visible words without script text", () => {
    const n = visibleWordCount(html);
    expect(n).toBeGreaterThan(10);
    expect(n).toBeLessThan(40);
  });
});

describe("url normalisation", () => {
  it("adds https and strips hash", () => {
    expect(normalizeUrl("example.com/#x").toString()).toBe("https://example.com/");
  });
  it("rejects private hosts", () => {
    expect(() => normalizeUrl("localhost")).toThrow();
    expect(() => normalizeUrl("http://192.168.1.1")).toThrow();
    expect(() => normalizeUrl("http://10.0.0.5/x")).toThrow();
    expect(() => normalizeUrl("ftp://example.com")).toThrow();
  });
});

describe("grading", () => {
  it("maps score bands", () => {
    expect(gradeFor(100)).toBe("A");
    expect(gradeFor(85)).toBe("A");
    expect(gradeFor(70)).toBe("B");
    expect(gradeFor(55)).toBe("C");
    expect(gradeFor(40)).toBe("D");
    expect(gradeFor(39)).toBe("F");
  });
});
