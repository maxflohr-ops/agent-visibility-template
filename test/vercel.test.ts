import { afterEach, describe, expect, it } from "vitest";
import handler from "../api/[[...route]]";

// Tests compile under the worker tsconfig (no Node globals); this is the one
// Node global they need.
declare const process: { env: Record<string, string | undefined> };

/**
 * Exercises the Vercel entry the way Vercel calls it: a web-standard Request
 * in, a Response out. Surfaces arrive rewritten under /api/s, the JSON API at
 * its real path. No SITE_URL is set, so the request origin must be used.
 */
const call = (path: string, init?: RequestInit) => handler(new Request(`https://cited.test${path}`, init));

afterEach(() => {
  delete process.env.ADMIN_TOKEN;
});

describe("vercel entry", () => {
  it("serves llms.txt under /api/s with the policy header", async () => {
    const r = await call("/api/s/llms.txt");
    expect(r.status).toBe(200);
    expect(r.headers.get("content-signal")).toContain("ai-train=no");
    const body = await r.text();
    expect(body.startsWith("# Cited")).toBe(true);
    expect(body).toContain("https://cited.test/services.md");
  });

  it("serves per-page markdown with checkout links", async () => {
    const r = await call("/api/s/pricing.md");
    expect(r.status).toBe(200);
    expect(await r.text()).toContain("Buy now: https://buy.stripe.com/");
  });

  it("serves the JSON API at its real path", async () => {
    const r = await call("/api/health");
    expect(r.status).toBe(200);
    expect(((await r.json()) as { ok: boolean }).ok).toBe(true);
  });

  it("rejects private hosts in the audit", async () => {
    const r = await call("/api/audit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url: "localhost" }) });
    expect(r.status).toBe(400);
  });

  it("stores a lead in the memory store and lists it for the admin", async () => {
    process.env.ADMIN_TOKEN = "test-token";
    const post = await call("/api/lead", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "Max", email: "max@example.com", website: "florra.net" }) });
    expect(post.status).toBe(200);
    const denied = await call("/api/leads");
    expect(denied.status).toBe(401);
    const ok = await call("/api/leads", { headers: { authorization: "Bearer test-token" } });
    const data = (await ok.json()) as { leads: Array<{ email: string }> };
    expect(data.leads.some((l) => l.email === "max@example.com")).toBe(true);
  });

  it("404s an unknown page", async () => {
    expect((await call("/api/s/nope.md")).status).toBe(404);
  });
});
