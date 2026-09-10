import type { Enrichment, KvLike, Lead } from "./types";
import type { AuditResult } from "./audit-types";

/**
 * Thin KV wrapper. Everything cached or persisted goes through here so the
 * key scheme lives in one place.
 */

const ENRICH_PREFIX = "enriched:";
const AUDIT_PREFIX = "audit:";
const LEAD_PREFIX = "lead:";

export async function hashText(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .slice(0, 8)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function getEnrichment(kv: KvLike, slug: string, hash: string) {
  return kv.get<Enrichment>(`${ENRICH_PREFIX}${slug}:${hash}`, "json");
}

export async function putEnrichment(
  kv: KvLike,
  slug: string,
  hash: string,
  value: Enrichment,
  ttl: number,
) {
  await kv.put(`${ENRICH_PREFIX}${slug}:${hash}`, JSON.stringify(value), {
    expirationTtl: Math.max(60, ttl),
  });
}

export async function getAudit(kv: KvLike, url: string) {
  return kv.get<AuditResult>(`${AUDIT_PREFIX}${url}`, "json");
}

export async function putAudit(kv: KvLike, url: string, value: AuditResult, ttl: number) {
  await kv.put(`${AUDIT_PREFIX}${url}`, JSON.stringify(value), {
    expirationTtl: Math.max(60, ttl),
  });
}

export async function putLead(kv: KvLike, lead: Lead) {
  await kv.put(`${LEAD_PREFIX}${lead.createdAt}:${lead.id}`, JSON.stringify(lead));
}

export async function listLeads(kv: KvLike, limit = 100): Promise<Lead[]> {
  const { keys } = await kv.list({ prefix: LEAD_PREFIX, limit });
  const leads = await Promise.all(keys.map((k) => kv.get<Lead>(k.name, "json")));
  return leads.filter((l): l is Lead => l !== null).reverse();
}
