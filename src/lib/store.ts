import type { Enrichment, KvLike, Lead } from "./types";
import type { AuditResult } from "./audit-types";

/**
 * Thin storage layer. The key scheme lives here, and so do the backends:
 *  - Cloudflare KV binding (passed straight through, it already matches KvLike)
 *  - Upstash Redis over REST (any Node host, e.g. Vercel) when UPSTASH_* is set
 *  - In-memory fallback so the app always runs, even with nothing configured
 */

const ENRICH_PREFIX = "enriched:";
const AUDIT_PREFIX = "audit:";
const LEAD_PREFIX = "lead:";

export class MemoryKv implements KvLike {
  private map = new Map<string, { value: string; expires: number }>();
  async get<T = unknown>(key: string, _type: "json"): Promise<T | null> {
    const hit = this.map.get(key);
    if (!hit) return null;
    if (hit.expires && hit.expires < Date.now()) {
      this.map.delete(key);
      return null;
    }
    return JSON.parse(hit.value) as T;
  }
  async put(key: string, value: string, options?: { expirationTtl?: number }) {
    this.map.set(key, { value, expires: options?.expirationTtl ? Date.now() + options.expirationTtl * 1000 : 0 });
  }
  async list(options?: { prefix?: string; limit?: number }) {
    const prefix = options?.prefix ?? "";
    const keys = [...this.map.keys()].filter((k) => k.startsWith(prefix)).sort().slice(0, options?.limit ?? 1000);
    return { keys: keys.map((name) => ({ name })) };
  }
}

export class UpstashKv implements KvLike {
  constructor(private url: string, private token: string) {}
  private async cmd<T>(...args: (string | number)[]): Promise<T> {
    const res = await fetch(this.url, {
      method: "POST",
      headers: { authorization: `Bearer ${this.token}`, "content-type": "application/json" },
      body: JSON.stringify(args),
    });
    if (!res.ok) throw new Error(`upstash ${res.status}`);
    const data = (await res.json()) as { result: T; error?: string };
    if (data.error) throw new Error(data.error);
    return data.result;
  }
  async get<T = unknown>(key: string, _type: "json"): Promise<T | null> {
    const raw = await this.cmd<string | null>("GET", key);
    return raw === null ? null : (JSON.parse(raw) as T);
  }
  async put(key: string, value: string, options?: { expirationTtl?: number }) {
    if (options?.expirationTtl) await this.cmd("SET", key, value, "EX", options.expirationTtl);
    else await this.cmd("SET", key, value);
  }
  async list(options?: { prefix?: string; limit?: number }) {
    const limit = options?.limit ?? 1000;
    const names: string[] = [];
    let cursor = "0";
    do {
      const [next, batch] = await this.cmd<[string, string[]]>("SCAN", cursor, "MATCH", `${options?.prefix ?? ""}*`, "COUNT", 200);
      names.push(...batch);
      cursor = next;
    } while (cursor !== "0" && names.length < limit);
    return { keys: names.sort().slice(0, limit).map((name) => ({ name })) };
  }
}

const memory = new MemoryKv();

/** Pick a backend from whatever the runtime provides. */
export function createStore(raw: Record<string, unknown>): KvLike {
  const binding = raw.VISIBILITY_CACHE as KvLike | undefined;
  if (binding && typeof binding.get === "function") return binding;
  const url = raw.UPSTASH_REDIS_REST_URL as string | undefined;
  const token = raw.UPSTASH_REDIS_REST_TOKEN as string | undefined;
  if (url && token) return new UpstashKv(url, token);
  return memory;
}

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

export async function putEnrichment(kv: KvLike, slug: string, hash: string, value: Enrichment, ttl: number) {
  await kv.put(`${ENRICH_PREFIX}${slug}:${hash}`, JSON.stringify(value), { expirationTtl: Math.max(60, ttl) });
}

export async function getAudit(kv: KvLike, url: string) {
  return kv.get<AuditResult>(`${AUDIT_PREFIX}${url}`, "json");
}

export async function putAudit(kv: KvLike, url: string, value: AuditResult, ttl: number) {
  await kv.put(`${AUDIT_PREFIX}${url}`, JSON.stringify(value), { expirationTtl: Math.max(60, ttl) });
}

export async function putLead(kv: KvLike, lead: Lead) {
  await kv.put(`${LEAD_PREFIX}${lead.createdAt}:${lead.id}`, JSON.stringify(lead));
}

export async function listLeads(kv: KvLike, limit = 100): Promise<Lead[]> {
  const { keys } = await kv.list({ prefix: LEAD_PREFIX, limit });
  const leads = await Promise.all(keys.map((k) => kv.get<Lead>(k.name, "json")));
  return leads.filter((l): l is Lead => l !== null).reverse();
}
