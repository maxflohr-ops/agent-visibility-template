# Cited — get cited by the machines

The AI SEO (Generative Engine Optimization) agency site for the Florra network.
When someone asks ChatGPT, Claude, Perplexity or Google who to call, the client
should be the answer.

**The rule:** don't be different to be different. Be different to be better.
So this site serves every surface it sells. Open `/llms.txt`, `/jsonld` or
`/robots.txt` on the live site and you are reading the product.

## What is here

| Piece | Path | What it does |
|-------|------|--------------|
| Landing site | `src/react-app/` | Hero, problem, audit tool, process, live surfaces demo, pricing, FAQ, lead form |
| Worker | `src/worker/index.ts` | Hono routes for every machine surface and the JSON API |
| Site content | `src/lib/content.ts` | Every word the site says, once. All surfaces read from it |
| AI visibility audit | `src/lib/audit.ts` | The free lead magnet. Checks crawler access, llms.txt, JSON-LD, Content-Signal, answer-readiness. Score, grade, fix list |
| Surfaces | `src/enrichment/surfaces.ts` | Pure renderers: `llms.txt`, `llms-full.txt`, `index.json`, `jsonld`, `robots.txt`, `sitemap.xml`, `/{slug}.md`, `/{slug}.jsonld` |
| Enrichment | `src/enrichment/index.ts` | Workers AI tightens titles, summaries, key points, tags. Cached in KV. Falls back to authored copy, never hard-fails |
| Store | `src/lib/store.ts` | KV: enrichment cache, audit cache, leads |
| Tests | `test/` | Offline unit tests for the audit parser, scoring, and every surface |

## Routes

```
GET  /                  the site
GET  /llms.txt          curated map for AI systems
GET  /llms-full.txt     every page as one Markdown file
GET  /index.json        structured index
GET  /jsonld            Organization + WebSite + Service/OfferCatalog + FAQPage
GET  /robots.txt        search crawlers allowed, training crawlers declined
GET  /sitemap.xml
GET  /services.md       (also pricing.md, faq.md, about.md, and *.jsonld)
GET  /api/site          surfaces list + content signal
POST /api/audit         {"url": "example.com"}  ->  AuditResult
POST /api/lead          {"name","email","website","message","auditScore"}
GET  /api/leads         Authorization: Bearer <ADMIN_TOKEN>
GET  /api/health
```

Every response carries `Content-Signal: ai-input=yes, search=yes, ai-train=no`.

## Run it

```bash
npm install
npm run dev        # Vite + the Worker, local
npm test           # offline unit tests
npm run check      # typecheck + build + wrangler dry run
npm run deploy     # build + wrangler deploy
```

Before the first deploy:

1. `wrangler kv namespace create VISIBILITY_CACHE` and paste the id into `wrangler.jsonc`.
2. Set `SITE_URL` in `wrangler.jsonc` to the real domain.
3. Optional secrets: `wrangler secret put LEAD_WEBHOOK_URL` (Zapier, Make, Notion or Airtable endpoint; every lead is POSTed there) and `wrangler secret put ADMIN_TOKEN` (unlocks `GET /api/leads`). Locally, copy `.dev.vars.example` to `.dev.vars`.

## Where it plugs into Florra OS

- Leads can flow to the Notion desk or the master Airtable base through `LEAD_WEBHOOK_URL`.
- The audit endpoint is a plain JSON API, so the NeuroForge agents can call it in an outreach pipeline: audit a prospect, attach the score, send the pitch.
- Copy lives in one file. Point the optimizer at `src/lib/content.ts` when the numbers say a section is not converting.

## Non-negotiables

- Honest AI labeling on everything agents touch.
- No fake citations, no invented reviews, no overclaiming. The audit reports what it finds.
- Human review before anything ships. Agents run around the clock; a human makes the calls.
