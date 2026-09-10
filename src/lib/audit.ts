import type { AiBotVerdict, AuditCheck, AuditResult, CheckStatus } from "./audit-types";

/**
 * The free AI Visibility Audit.
 *
 * Pure functions (parseRobots, extractJsonLd, score...) are exported so they
 * can be unit-tested without a network. `runAudit` does the fetching.
 */

export const AI_BOTS: Array<{ bot: string; vendor: string; role: AiBotVerdict["role"] }> = [
  { bot: "OAI-SearchBot", vendor: "OpenAI (ChatGPT search)", role: "search" },
  { bot: "ChatGPT-User", vendor: "OpenAI (ChatGPT browsing)", role: "search" },
  { bot: "GPTBot", vendor: "OpenAI (training)", role: "training" },
  { bot: "ClaudeBot", vendor: "Anthropic", role: "both" },
  { bot: "Claude-SearchBot", vendor: "Anthropic (search)", role: "search" },
  { bot: "Claude-User", vendor: "Anthropic (user fetch)", role: "search" },
  { bot: "PerplexityBot", vendor: "Perplexity", role: "search" },
  { bot: "Perplexity-User", vendor: "Perplexity (user fetch)", role: "search" },
  { bot: "Google-Extended", vendor: "Google (Gemini)", role: "training" },
  { bot: "Googlebot", vendor: "Google (AI Overviews)", role: "search" },
  { bot: "Bingbot", vendor: "Microsoft (Copilot, ChatGPT index)", role: "search" },
  { bot: "Applebot-Extended", vendor: "Apple Intelligence", role: "training" },
];

const SEARCH_CRITICAL = new Set([
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "PerplexityBot",
  "Googlebot",
  "Bingbot",
]);

export interface RobotsRules {
  groups: Array<{ agents: string[]; disallow: string[]; allow: string[] }>;
  sitemaps: string[];
}

export function parseRobots(text: string): RobotsRules {
  const groups: RobotsRules["groups"] = [];
  const sitemaps: string[] = [];
  let current: RobotsRules["groups"][number] | null = null;
  let lastWasAgent = false;

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, "").trim();
    if (!line) continue;
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const value = line.slice(idx + 1).trim();

    if (key === "user-agent") {
      if (!current || !lastWasAgent) {
        current = { agents: [], disallow: [], allow: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
      continue;
    }
    lastWasAgent = false;
    if (key === "sitemap") {
      sitemaps.push(value);
      continue;
    }
    if (!current) continue;
    if (key === "disallow") current.disallow.push(value);
    if (key === "allow") current.allow.push(value);
  }
  return { groups, sitemaps };
}

/** Is `bot` allowed to fetch the site root? Follows the longest-match rule. */
export function botAllowed(rules: RobotsRules, bot: string): { allowed: boolean; explicit: boolean } {
  const name = bot.toLowerCase();
  const specific = rules.groups.filter((g) => g.agents.some((a) => a !== "*" && name.startsWith(a)));
  const wildcard = rules.groups.filter((g) => g.agents.includes("*"));
  const applicable = specific.length ? specific : wildcard;
  if (!applicable.length) return { allowed: true, explicit: false };

  // Evaluate against "/" : the root and, by extension, everything.
  let bestAllow = -1;
  let bestDisallow = -1;
  for (const g of applicable) {
    for (const a of g.allow) if ("/".startsWith(a) || a === "/") bestAllow = Math.max(bestAllow, a.length);
    for (const d of g.disallow) {
      if (d === "") continue; // "Disallow:" empty means allow all
      if ("/".startsWith(d) || d === "/") bestDisallow = Math.max(bestDisallow, d.length);
    }
  }
  const allowed = bestDisallow === -1 || bestAllow >= bestDisallow;
  return { allowed, explicit: specific.length > 0 };
}

export function extractJsonLd(html: string): Array<Record<string, unknown>> {
  const out: Array<Record<string, unknown>> = [];
  const re = /<script[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    try {
      const parsed = JSON.parse(m[1].trim());
      const items = Array.isArray(parsed) ? parsed : parsed["@graph"] ? parsed["@graph"] : [parsed];
      for (const it of items) if (it && typeof it === "object") out.push(it as Record<string, unknown>);
    } catch {
      /* malformed block: ignore, counted as absent */
    }
  }
  return out;
}

export function jsonLdTypes(items: Array<Record<string, unknown>>): string[] {
  const types: string[] = [];
  for (const it of items) {
    const t = it["@type"];
    if (typeof t === "string") types.push(t);
    else if (Array.isArray(t)) for (const x of t) if (typeof x === "string") types.push(x);
  }
  return types;
}

const ENTITY_TYPES = ["Organization", "LocalBusiness", "Corporation", "ProfessionalService", "Store", "Restaurant", "MedicalBusiness", "LegalService", "HomeAndConstructionBusiness", "Dentist", "Physician", "Attorney", "Person", "Brand"];

export function meta(html: string, name: string): string | undefined {
  const re = new RegExp(`<meta[^>]+(?:name|property)\\s*=\\s*["']${name}["'][^>]*>`, "i");
  const tag = html.match(re)?.[0];
  if (!tag) return undefined;
  return tag.match(/content\s*=\s*["']([^"']*)["']/i)?.[1]?.trim();
}

export function tag(html: string, name: string): string | undefined {
  return html.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, "i"))?.[1]?.replace(/<[^>]+>/g, "").trim();
}

export function countTags(html: string, name: string): number {
  return (html.match(new RegExp(`<${name}[\\s>]`, "gi")) ?? []).length;
}

export function visibleWordCount(html: string): number {
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z]+;/gi, " ");
  return text.split(/\s+/).filter((w) => w.length > 1).length;
}

export function gradeFor(score: number): AuditResult["grade"] {
  if (score >= 85) return "A";
  if (score >= 70) return "B";
  if (score >= 55) return "C";
  if (score >= 40) return "D";
  return "F";
}

export function headlineFor(grade: AuditResult["grade"]): string {
  switch (grade) {
    case "A":
      return "Machine-ready. Now make sure the content is worth quoting.";
    case "B":
      return "Readable, mostly. A few fixes away from citation-ready.";
    case "C":
      return "The engines can see you, but they have little reason to name you.";
    case "D":
      return "Most AI engines are guessing about your business right now.";
    default:
      return "Invisible to the machines. This is fixable, and quickly.";
  }
}

function check(id: string, label: string, weight: number, status: CheckStatus, detail: string, fix?: string): AuditCheck {
  const earned = status === "pass" ? weight : status === "warn" ? Math.round(weight / 2) : 0;
  return { id, label, status, weight, earned, detail, fix };
}

export function normalizeUrl(input: string): URL {
  let s = input.trim();
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  const u = new URL(s);
  if (!["http:", "https:"].includes(u.protocol)) throw new Error("Only http(s) URLs are supported");
  const host = u.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) ||
    host === "[::1]" ||
    !host.includes(".")
  ) {
    throw new Error("That host is not reachable from the public web");
  }
  u.hash = "";
  return u;
}

async function fetchText(url: string, ms = 8000, maxBytes = 1_500_000): Promise<{ ok: boolean; status: number; text: string; headers: Headers; finalUrl: string; ms: number }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  const started = Date.now();
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: "follow",
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; CitedAudit/1.0; +https://cited.florra.net/about.md)",
        accept: "text/html,text/plain,application/xhtml+xml,*/*;q=0.8",
      },
    });
    const elapsed = Date.now() - started;
    const buf = await res.arrayBuffer();
    const text = new TextDecoder().decode(buf.slice(0, maxBytes));
    return { ok: res.ok, status: res.status, text, headers: res.headers, finalUrl: res.url || url, ms: elapsed };
  } catch (e) {
    return { ok: false, status: 0, text: "", headers: new Headers(), finalUrl: url, ms: Date.now() - started };
  } finally {
    clearTimeout(timer);
  }
}

export async function runAudit(rawUrl: string): Promise<AuditResult> {
  const url = normalizeUrl(rawUrl);
  const origin = url.origin;

  const [page, robots, llms] = await Promise.all([
    fetchText(url.toString()),
    fetchText(`${origin}/robots.txt`, 6000, 200_000),
    fetchText(`${origin}/llms.txt`, 6000, 200_000),
  ]);

  const checks: AuditCheck[] = [];
  const html = page.text;

  // 0. Reachability
  if (!page.ok) {
    checks.push(check("reachable", "Site reachable", 10, "fail", page.status ? `Responded with HTTP ${page.status}.` : "Did not respond within 8 seconds.", "Make sure the site loads over HTTPS without a login, redirect loop, or bot wall."));
  } else {
    checks.push(check("reachable", "Site reachable", 10, "pass", `HTTP ${page.status} in ${page.ms} ms.`));
  }

  // 1. HTTPS
  const finalUrl = new URL(page.finalUrl);
  checks.push(
    finalUrl.protocol === "https:"
      ? check("https", "Served over HTTPS", 4, "pass", "Secure connection confirmed.")
      : check("https", "Served over HTTPS", 4, "fail", "Final URL is not HTTPS.", "Engines and their crawlers deprioritise insecure sites. Install a certificate and redirect http to https."),
  );

  // 2. AI bot access
  const bots: AiBotVerdict[] = [];
  let robotsRules: RobotsRules = { groups: [], sitemaps: [] };
  if (robots.ok && robots.text.trim()) {
    robotsRules = parseRobots(robots.text);
    for (const b of AI_BOTS) {
      const v = botAllowed(robotsRules, b.bot);
      bots.push({ bot: b.bot, vendor: b.vendor, role: b.role, allowed: v.allowed, explicit: v.explicit });
    }
    const blockedCritical = bots.filter((b) => !b.allowed && SEARCH_CRITICAL.has(b.bot));
    const blockedAny = bots.filter((b) => !b.allowed);
    if (blockedCritical.length) {
      checks.push(check("bots", "AI search crawlers allowed", 20, "fail", `robots.txt blocks ${blockedCritical.map((b) => b.bot).join(", ")}. Those are the crawlers that feed AI answers.`, "Allow OAI-SearchBot, ChatGPT-User, ClaudeBot, PerplexityBot, Googlebot and Bingbot. Block training-only bots separately if you want to."));
    } else if (blockedAny.length) {
      checks.push(check("bots", "AI search crawlers allowed", 20, "pass", `Search crawlers allowed. Training-only bots blocked: ${blockedAny.map((b) => b.bot).join(", ")}. That is a deliberate, sound policy.`));
    } else {
      checks.push(check("bots", "AI search crawlers allowed", 20, "pass", "All 12 AI crawlers can read the site."));
    }
  } else {
    for (const b of AI_BOTS) bots.push({ bot: b.bot, vendor: b.vendor, role: b.role, allowed: true, explicit: false });
    checks.push(check("bots", "AI search crawlers allowed", 20, "warn", "No robots.txt found. Crawlers default to allowed, but you have stated no policy.", "Publish a robots.txt that explicitly allows search crawlers and lists your sitemap."));
  }

  // 3. llms.txt
  const llmsLooksReal = llms.ok && /^#\s*\S/m.test(llms.text) && !/<html/i.test(llms.text);
  checks.push(
    llmsLooksReal
      ? check("llms", "llms.txt present", 15, "pass", `Found at /llms.txt (${llms.text.length} chars).`)
      : llms.ok && llms.text.trim()
        ? check("llms", "llms.txt present", 15, "warn", "/llms.txt returned content that does not look like a valid llms.txt (should be Markdown starting with an H1).", "Follow the llms.txt spec: an H1 with your name, a blockquote summary, then sections of links with one-line descriptions.")
        : check("llms", "llms.txt present", 15, "fail", "No /llms.txt. AI systems have no curated map of what matters on your site.", "Publish /llms.txt: name, one-paragraph summary, and links to your key pages with one-line descriptions."),
  );

  // 4. Structured data
  const ld = extractJsonLd(html);
  const types = jsonLdTypes(ld);
  const hasEntity = types.some((t) => ENTITY_TYPES.includes(t));
  const hasFaq = types.includes("FAQPage");
  if (hasEntity) {
    checks.push(check("jsonld", "Entity structured data (JSON-LD)", 15, "pass", `Found ${types.join(", ")}.`));
  } else if (ld.length) {
    checks.push(check("jsonld", "Entity structured data (JSON-LD)", 15, "warn", `JSON-LD present (${types.join(", ") || "untyped"}) but no Organization or LocalBusiness entity.`, "Add an Organization or LocalBusiness block with name, url, address, phone, sameAs links and services."));
  } else {
    checks.push(check("jsonld", "Entity structured data (JSON-LD)", 15, "fail", "No JSON-LD on the page. Engines have to guess who you are.", "Add Organization or LocalBusiness JSON-LD, plus Service and FAQPage where relevant."));
  }

  // 5. Content-Signal
  const cs = page.headers.get("content-signal");
  checks.push(
    cs
      ? check("signal", "Content-Signal header", 4, "pass", `Policy declared: ${cs}`)
      : check("signal", "Content-Signal header", 4, "warn", "No Content-Signal header. You have not told AI systems how they may use your content.", "Send Content-Signal: ai-input=yes, search=yes, ai-train=no (or your preferred policy)."),
  );

  // 6. Title / description
  const title = tag(html, "title") ?? "";
  const desc = meta(html, "description") ?? "";
  checks.push(
    title.length >= 15 && title.length <= 70
      ? check("title", "Title tag", 5, "pass", `“${title}”`)
      : title
        ? check("title", "Title tag", 5, "warn", `Title is ${title.length} characters: “${title.slice(0, 80)}”`, "Aim for 15 to 70 characters that name the business and what it does.")
        : check("title", "Title tag", 5, "fail", "No title tag.", "Add a title that names the business and its primary service and location."),
  );
  checks.push(
    desc.length >= 50 && desc.length <= 170
      ? check("description", "Meta description", 4, "pass", `“${desc}”`)
      : desc
        ? check("description", "Meta description", 4, "warn", `Description is ${desc.length} characters.`, "Write 50 to 170 characters that answer, in one sentence, what you do and for whom.")
        : check("description", "Meta description", 4, "fail", "No meta description.", "Add a one-sentence description an engine could quote verbatim."),
  );

  // 7. Headings
  const h1s = countTags(html, "h1");
  const h2s = countTags(html, "h2");
  checks.push(
    h1s === 1 && h2s >= 2
      ? check("headings", "Heading structure", 5, "pass", `1 H1, ${h2s} H2s.`)
      : h1s >= 1
        ? check("headings", "Heading structure", 5, "warn", `${h1s} H1, ${h2s} H2s.`, "Use exactly one H1 and break the page into H2 sections that each answer one question.")
        : check("headings", "Heading structure", 5, "fail", "No H1 found.", "Give the page one clear H1 that states what the business is."),
  );

  // 8. Answer-readiness
  const words = visibleWordCount(html);
  const questionHeadings = (html.match(/<h[23][^>]*>[^<]*\?/gi) ?? []).length;
  if (hasFaq || (words >= 300 && questionHeadings >= 2)) {
    checks.push(check("answers", "Answer-ready content", 8, "pass", hasFaq ? `FAQPage schema found, ${words} words on page.` : `${words} words, ${questionHeadings} question headings.`));
  } else if (words >= 300) {
    checks.push(check("answers", "Answer-ready content", 8, "warn", `${words} words but no FAQ schema or question-shaped headings.`, "Add a section that asks the questions customers ask and answers each in two or three plain sentences. Mark it up as FAQPage."));
  } else {
    checks.push(check("answers", "Answer-ready content", 8, "fail", `Only ${words} visible words. Engines quote sources that actually say things.`, "Write direct, factual answers about what you do, where, for whom, and at what price."));
  }

  // 9. Canonical + Open Graph
  const canonical = /<link[^>]+rel\s*=\s*["']canonical["']/i.test(html);
  const og = !!meta(html, "og:title");
  checks.push(
    canonical && og
      ? check("meta", "Canonical and Open Graph", 3, "pass", "Both present.")
      : canonical || og
        ? check("meta", "Canonical and Open Graph", 3, "warn", `${canonical ? "Canonical present" : "No canonical"}, ${og ? "Open Graph present" : "no Open Graph"}.`, "Add the missing one so every engine and share card resolves to the same identity.")
        : check("meta", "Canonical and Open Graph", 3, "fail", "Neither canonical link nor Open Graph tags.", "Add a canonical link and og:title, og:description, og:url."),
  );

  // 10. Sitemap
  let sitemapOk = robotsRules.sitemaps.length > 0;
  if (!sitemapOk && page.ok) {
    const sm = await fetchText(`${origin}/sitemap.xml`, 5000, 50_000);
    sitemapOk = sm.ok && /<(urlset|sitemapindex)/i.test(sm.text);
  }
  checks.push(
    sitemapOk
      ? check("sitemap", "Sitemap", 3, "pass", robotsRules.sitemaps[0] ? `Declared in robots.txt: ${robotsRules.sitemaps[0]}` : "Found at /sitemap.xml.")
      : check("sitemap", "Sitemap", 3, "fail", "No sitemap declared or found.", "Publish /sitemap.xml and reference it from robots.txt."),
  );

  // 11. Speed
  checks.push(
    page.ms <= 1500
      ? check("speed", "Response time", 4, "pass", `${page.ms} ms.`)
      : page.ms <= 4000
        ? check("speed", "Response time", 4, "warn", `${page.ms} ms. Crawlers budget their time.`, "Cache the HTML at the edge. Under 1.5 seconds is the target.")
        : check("speed", "Response time", 4, "fail", `${page.ms} ms.`, "Put the site behind a CDN and cache the HTML."),
  );

  const total = checks.reduce((s, c) => s + c.weight, 0);
  const earned = checks.reduce((s, c) => s + c.earned, 0);
  const score = page.ok ? Math.round((earned / total) * 100) : Math.min(10, Math.round((earned / total) * 100));
  const grade = gradeFor(score);

  return {
    url: url.toString(),
    finalUrl: page.finalUrl,
    fetchedAt: new Date().toISOString(),
    ms: page.ms,
    score,
    grade,
    headline: headlineFor(grade),
    checks,
    bots,
  };
}
