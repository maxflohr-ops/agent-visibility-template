import { Hono } from "hono";
import { cors } from "hono/cors";
import { env as runtimeEnv } from "hono/adapter";
import { ENV_DEFAULTS, type Env, type Lead, type SiteMeta } from "../lib/types";
import { brand, faqs, getResource, plans, resources } from "../lib/content";
import { enrichAll, enrichResource } from "../enrichment/index";
import {
  renderIndexJson,
  renderLlmsFullTxt,
  renderLlmsTxt,
  renderResourceJsonLd,
  renderResourceMd,
  renderRobotsTxt,
  renderSiteJsonLd,
  renderSitemapXml,
  type RenderCtx,
} from "../enrichment/surfaces";
import { normalizeUrl, runAudit } from "../lib/audit";
import { createStore, getAudit, listLeads, putAudit, putLead } from "../lib/store";
import type { Context } from "hono";

type Vars = { env: Env };
const app = new Hono<{ Variables: Vars }>();

/**
 * Same app, any runtime. On Cloudflare the bindings arrive on the request env; on Node
 * hosts (Vercel etc.) they come from process.env. Missing values fall back to
 * defaults, the store picks the best available backend, and AI is optional.
 */
function resolveEnv(c: Context): Env {
  const raw = runtimeEnv<Record<string, unknown>>(c) ?? {};
  const pick = (k: keyof typeof ENV_DEFAULTS) => (typeof raw[k] === "string" && (raw[k] as string) !== "" ? (raw[k] as string) : ENV_DEFAULTS[k]);
  return {
    AI: (raw.AI as Env["AI"]) ?? null,
    VISIBILITY_CACHE: createStore(raw),
    SITE_NAME: pick("SITE_NAME"),
    SITE_URL: pick("SITE_URL") || new URL(c.req.url).origin,
    SITE_DESCRIPTION: pick("SITE_DESCRIPTION"),
    AI_MODEL: pick("AI_MODEL"),
    ENRICHMENT_CACHE_TTL: pick("ENRICHMENT_CACHE_TTL"),
    AUDIT_CACHE_TTL: pick("AUDIT_CACHE_TTL"),
    CONTENT_SIGNAL: pick("CONTENT_SIGNAL"),
    ENABLE_WEB_BOT_AUTH: pick("ENABLE_WEB_BOT_AUTH"),
    LEAD_WEBHOOK_URL: (raw.LEAD_WEBHOOK_URL as string) || undefined,
    ADMIN_TOKEN: (raw.ADMIN_TOKEN as string) || undefined,
  };
}

function siteMeta(env: Env): SiteMeta {
  return {
    name: env.SITE_NAME || brand.name,
    url: env.SITE_URL.replace(/\/$/, "") + "/",
    description: env.SITE_DESCRIPTION,
    contentSignal: env.CONTENT_SIGNAL,
  };
}

async function ctx(env: Env): Promise<RenderCtx> {
  return { site: siteMeta(env), resources: await enrichAll(env, resources), faqs, plans };
}

/** Background work on Workers; awaited inline where there is no waitUntil. */
async function background(c: Context, p: Promise<unknown>) {
  try {
    c.executionCtx.waitUntil(p);
  } catch {
    await p;
  }
}

/** Resolve env once per request; every response carries the Content-Signal. */
app.use("*", async (c, next) => {
  c.set("env", resolveEnv(c));
  await next();
  c.res.headers.set("Content-Signal", c.get("env").CONTENT_SIGNAL);
  c.res.headers.set("X-Robots-Tag", "all");
});
app.use("/api/*", cors());
app.use("/llms*", cors());
app.use("/index.json", cors());
app.use("/jsonld", cors());
app.use("/*.jsonld", cors());
app.use("/*.md", cors());

const text = (body: string, type = "text/plain; charset=utf-8", ttl = 300) =>
  new Response(body, { headers: { "content-type": type, "cache-control": `public, max-age=${ttl}` } });

// ---- Machine surfaces -------------------------------------------------------

app.get("/llms.txt", async (c) => text(renderLlmsTxt(await ctx(c.get("env"))), "text/markdown; charset=utf-8"));
app.get("/llms-full.txt", async (c) => text(renderLlmsFullTxt(await ctx(c.get("env"))), "text/markdown; charset=utf-8"));
app.get("/robots.txt", (c) => text(renderRobotsTxt(siteMeta(c.get("env"))), "text/plain; charset=utf-8", 3600));
app.get("/sitemap.xml", async (c) => text(renderSitemapXml(await ctx(c.get("env"))), "application/xml; charset=utf-8", 3600));
app.get("/index.json", async (c) => c.json(renderIndexJson(await ctx(c.get("env")))));
app.get("/jsonld", async (c) => text(JSON.stringify(renderSiteJsonLd(await ctx(c.get("env"))), null, 2), "application/ld+json; charset=utf-8"));

app.get("/:slug{[a-z0-9-]+\\.md}", async (c) => {
  const slug = c.req.param("slug").replace(/\.md$/, "");
  const r = getResource(slug);
  if (!r) return c.notFound();
  return text(renderResourceMd(siteMeta(c.get("env")), await enrichResource(c.get("env"), r)), "text/markdown; charset=utf-8");
});

app.get("/:slug{[a-z0-9-]+\\.jsonld}", async (c) => {
  const slug = c.req.param("slug").replace(/\.jsonld$/, "");
  const r = getResource(slug);
  if (!r) return c.notFound();
  return text(JSON.stringify(renderResourceJsonLd(siteMeta(c.get("env")), await enrichResource(c.get("env"), r)), null, 2), "application/ld+json; charset=utf-8");
});

// ---- JSON API ---------------------------------------------------------------

app.get("/api/site", async (c) => {
  const site = siteMeta(c.get("env"));
  return c.json({
    site,
    brand,
    surfaces: [
      { path: "/llms.txt", label: "llms.txt", what: "Curated map of the site for AI systems" },
      { path: "/llms-full.txt", label: "llms-full.txt", what: "Every page as one Markdown document" },
      { path: "/jsonld", label: "JSON-LD", what: "Organization, Service, OfferCatalog, FAQPage entities" },
      { path: "/index.json", label: "index.json", what: "Structured index with key points and tags" },
      { path: "/robots.txt", label: "robots.txt", what: "Search crawlers welcomed, training crawlers declined" },
      { path: "/sitemap.xml", label: "sitemap.xml", what: "Every page and its last update" },
      { path: "/services.md", label: "services.md", what: "This page, as Markdown, for any agent" },
    ],
    contentSignal: site.contentSignal,
  });
});

app.post("/api/audit", async (c) => {
  let body: { url?: string; nocache?: boolean } = {};
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Send JSON: {\"url\": \"https://example.com\"}" }, 400);
  }
  if (!body.url || typeof body.url !== "string") return c.json({ error: "url is required" }, 400);

  let normalized: string;
  try {
    normalized = normalizeUrl(body.url).toString();
  } catch (e) {
    return c.json({ error: (e as Error).message }, 400);
  }

  const ttl = Number(c.get("env").AUDIT_CACHE_TTL) || 1800;
  if (!body.nocache) {
    try {
      const cached = await getAudit(c.get("env").VISIBILITY_CACHE, normalized);
      if (cached) return c.json({ ...cached, cached: true });
    } catch {
      /* no KV locally */
    }
  }

  const result = await runAudit(normalized);
  try {
    await putAudit(c.get("env").VISIBILITY_CACHE, normalized, result, ttl);
  } catch {
    /* best-effort */
  }
  return c.json(result);
});

app.post("/api/lead", async (c) => {
  let body: Partial<Lead> = {};
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Send JSON" }, 400);
  }
  const email = (body.email ?? "").trim().toLowerCase();
  const name = (body.name ?? "").trim();
  if (!name || name.length > 120) return c.json({ error: "name is required" }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return c.json({ error: "a valid email is required" }, 400);

  const lead: Lead = {
    id: crypto.randomUUID(),
    name,
    email,
    website: (body.website ?? "").toString().trim().slice(0, 300) || undefined,
    message: (body.message ?? "").toString().trim().slice(0, 2000) || undefined,
    auditScore: typeof body.auditScore === "number" ? body.auditScore : undefined,
    createdAt: new Date().toISOString(),
    userAgent: c.req.header("user-agent")?.slice(0, 200),
  };

  try {
    await putLead(c.get("env").VISIBILITY_CACHE, lead);
  } catch (e) {
    console.error("lead store failed", e);
  }

  const webhook = c.get("env").LEAD_WEBHOOK_URL;
  if (webhook) {
    await background(
      c,
      fetch(webhook, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ source: "cited", ...lead }),
      }).catch((e) => console.error("lead webhook failed", e)),
    );
  }

  return c.json({ ok: true, id: lead.id });
});

app.get("/api/leads", async (c) => {
  const token = c.req.header("authorization")?.replace(/^Bearer\s+/i, "");
  if (!c.get("env").ADMIN_TOKEN || token !== c.get("env").ADMIN_TOKEN) return c.json({ error: "unauthorized" }, 401);
  return c.json({ leads: await listLeads(c.get("env").VISIBILITY_CACHE) });
});

app.get("/api/health", (c) => c.json({ ok: true, site: c.get("env").SITE_NAME, at: new Date().toISOString() }));

export default app;
