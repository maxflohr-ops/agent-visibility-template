# Cited — notes for agents working in this repo

## Layout

```
src/
  worker/index.ts          Hono routes: machine surfaces + JSON API
  enrichment/index.ts      Workers AI enrichment, KV cached, always falls back
  enrichment/surfaces.ts   Pure renderers, no I/O. One function per surface
  lib/content.ts           ALL site copy. Edit here, every surface follows
  lib/audit.ts             AI visibility audit. Pure helpers + runAudit (network)
  lib/audit-types.ts       Audit types shared with the client
  lib/store.ts             KV key scheme
  lib/types.ts             Shared types + Env bindings
  react-app/               Landing site (React 19, plain CSS)
test/                      Vitest, node environment, no bindings needed
```

## Rules

- Surfaces stay pure. A renderer takes `RenderCtx` and returns a string or object. No fetch, no KV.
- Enrichment never hard-fails. Any model or parse error returns `fallbackEnrichment`.
- Copy lives in `src/lib/content.ts` only. Do not hardcode prose in components or renderers.
- Audit checks are honest. A check reports what it observed. Never inflate a score.
- The client imports only `lib/content.ts`, `lib/types.ts` and `lib/audit-types.ts`. Keep worker-only code out of those files.

## Adding a surface

1. Write a pure renderer in `surfaces.ts`.
2. Route it in `worker/index.ts`. Add `cors()` if agents will fetch it cross-origin.
3. Add it to the `/api/site` surfaces list so the site's live demo shows it.
4. Add `run_worker_first` in `wrangler.jsonc` if the path could collide with a static asset.
5. Test it in `test/surfaces.test.ts`.

## Adding an audit check

1. Add it inside `runAudit` with `check(id, label, weight, status, detail, fix)`.
2. Keep total weight sensible; score is earned / total.
3. If it needs parsing, write a pure helper and test it in `test/audit.test.ts`.

## Validate

```bash
npm test
npm run check
```
