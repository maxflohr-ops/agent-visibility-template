import type { EnrichedResource, Enrichment, Env, Resource } from "../lib/types";
import { getEnrichment, hashText, putEnrichment } from "../lib/store";

/**
 * Workers AI enrichment. Derives a cleaner title, a tighter summary, key
 * points and tags from the authored body. Cached in KV keyed by content
 * hash, so a copy change re-enriches and an unchanged page never does.
 *
 * Enrichment must never hard-fail. Any model or parse error falls back to
 * the authored copy, which is already good, so every surface still renders.
 */

export function fallbackEnrichment(r: Resource): Enrichment {
  return {
    title: r.title,
    summary: r.summary,
    keyPoints: r.keyPoints,
    tags: r.tags,
    source: "fallback",
    generatedAt: new Date().toISOString(),
  };
}

const PROMPT = `You write for machines that write for humans. Given a page from a business website, return strict JSON with keys:
"title" (plain, under 80 chars, names the business and the topic),
"summary" (one paragraph, under 60 words, factual, quotable, no hype),
"keyPoints" (3 to 5 short factual bullets a search engine could cite),
"tags" (4 to 8 lowercase topic tags).
Never invent facts, prices, or claims not in the text. Return JSON only.`;

function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("no json");
  return JSON.parse(text.slice(start, end + 1));
}

function valid(x: unknown): x is Omit<Enrichment, "source" | "generatedAt"> {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.title === "string" && o.title.length > 3 &&
    typeof o.summary === "string" && o.summary.length > 20 &&
    Array.isArray(o.keyPoints) && o.keyPoints.length >= 2 && o.keyPoints.every((k) => typeof k === "string") &&
    Array.isArray(o.tags) && o.tags.length >= 2 && o.tags.every((t) => typeof t === "string")
  );
}

export async function enrichResource(env: Env, r: Resource): Promise<EnrichedResource> {
  const hash = await hashText(`${env.AI_MODEL}|${r.title}|${r.body}`);
  try {
    const cached = await getEnrichment(env.VISIBILITY_CACHE, r.slug, hash);
    if (cached) return { ...r, enrichment: cached };
  } catch {
    /* KV unavailable locally: fall through */
  }

  let enrichment: Enrichment;
  try {
    if (!env.AI) throw new Error("no ai binding");
    const out = (await env.AI.run(env.AI_MODEL, {
      messages: [
        { role: "system", content: PROMPT },
        { role: "user", content: `Title: ${r.title}\n\n${r.body}` },
      ],
      max_tokens: 600,
    })) as { response?: string } | string;
    const text = typeof out === "string" ? out : out?.response ?? "";
    const parsed = extractJson(text);
    if (!valid(parsed)) throw new Error("invalid shape");
    enrichment = {
      title: parsed.title.trim(),
      summary: parsed.summary.trim(),
      keyPoints: parsed.keyPoints.map((k) => k.trim()).slice(0, 5),
      tags: parsed.tags.map((t) => t.toLowerCase().trim()).slice(0, 8),
      source: "ai",
      model: env.AI_MODEL,
      generatedAt: new Date().toISOString(),
    };
  } catch {
    enrichment = fallbackEnrichment(r);
  }

  try {
    await putEnrichment(env.VISIBILITY_CACHE, r.slug, hash, enrichment, Number(env.ENRICHMENT_CACHE_TTL) || 3600);
  } catch {
    /* cache write is best-effort */
  }
  return { ...r, enrichment };
}

export async function enrichAll(env: Env, resources: Resource[]): Promise<EnrichedResource[]> {
  return Promise.all(resources.map((r) => enrichResource(env, r)));
}
