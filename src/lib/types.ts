/** Shared types for the worker, enrichment, and the surfaces. */

export interface Resource {
  slug: string;
  title: string;
  /** One-paragraph, agent-friendly summary. Authored by a human. */
  summary: string;
  /** Markdown body. */
  body: string;
  keyPoints: string[];
  tags: string[];
  /** schema.org type used when this resource is rendered as JSON-LD. */
  schemaType: "Service" | "Article" | "FAQPage" | "AboutPage" | "OfferCatalog";
  updated: string; // ISO date
}

export interface Enrichment {
  title: string;
  summary: string;
  keyPoints: string[];
  tags: string[];
  /** "ai" when Workers AI produced it, "fallback" when we used the authored copy. */
  source: "ai" | "fallback";
  model?: string;
  generatedAt: string;
}

export interface EnrichedResource extends Resource {
  enrichment: Enrichment;
}

export interface SiteMeta {
  name: string;
  url: string;
  description: string;
  contentSignal: string;
}

export interface Faq {
  q: string;
  a: string;
}

export interface Plan {
  id: string;
  name: string;
  price: string;
  cadence: string;
  pitch: string;
  includes: string[];
  bestFor: string;
  highlight?: boolean;
  /** Stripe Payment Link. Absent means "talk to a human". */
  checkoutUrl?: string;
  cta: string;
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  website?: string;
  message?: string;
  auditScore?: number;
  createdAt: string;
  userAgent?: string;
}

/**
 * The slice of a KV namespace this app uses. Declared locally so this file
 * compiles for both the worker and the browser bundle.
 */
export interface KvLike {
  get<T = unknown>(key: string, type: "json"): Promise<T | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  list(options?: { prefix?: string; limit?: number }): Promise<{ keys: Array<{ name: string }> }>;
}

/** Worker bindings. Kept by hand so we do not depend on generated types. */
export interface Env {
  /** Workers AI binding on Cloudflare; null anywhere else (enrichment falls back). */
  AI: { run: (model: string, input: unknown) => Promise<unknown> } | null;
  VISIBILITY_CACHE: KvLike;
  SITE_NAME: string;
  SITE_URL: string;
  SITE_DESCRIPTION: string;
  AI_MODEL: string;
  ENRICHMENT_CACHE_TTL: string;
  AUDIT_CACHE_TTL: string;
  CONTENT_SIGNAL: string;
  ENABLE_WEB_BOT_AUTH: string;
  LEAD_WEBHOOK_URL?: string;
  ADMIN_TOKEN?: string;
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
}

export const ENV_DEFAULTS = {
  SITE_NAME: "Cited",
  SITE_URL: "",
  SITE_DESCRIPTION:
    "Cited is the AI SEO agency that gets businesses named in ChatGPT, Claude, Perplexity and Google AI answers. Generative Engine Optimization, run by agents, called by humans.",
  AI_MODEL: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  ENRICHMENT_CACHE_TTL: "3600",
  AUDIT_CACHE_TTL: "1800",
  CONTENT_SIGNAL: "ai-input=yes, search=yes, ai-train=no",
  ENABLE_WEB_BOT_AUTH: "false",
};
