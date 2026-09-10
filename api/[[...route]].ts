import { Hono } from "hono";
import { handle } from "hono/vercel";
import app from "../src/worker/index";

/**
 * Vercel entry. The same Hono app that runs on Cloudflare, mounted twice:
 *  - /api/s/*  receives the machine surfaces rewritten by vercel.json
 *              (/llms.txt -> /api/s/llms.txt), so the app sees its own paths
 *  - /*        receives the real JSON API (/api/audit, /api/lead, ...)
 */
const vercel = new Hono();
vercel.route("/api/s", app);
vercel.route("/", app);

export default handle(vercel);
