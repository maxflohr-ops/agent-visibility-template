# ScrapperTools (scrappertools.com)

Free browser-side web scraping utilities, monetized with display ads, affiliate links, and an email list.

- `build.py` generates the static site into `public/` (no dependencies).
- `public/assets/site.js` holds `ST_CONFIG`: AdSense client id, affiliate links, Klaviyo list. Edit that one file to change monetization.
- Deploys to Cloudflare Workers (static assets) via `.github/workflows/deploy.yml`. Requires repo secret `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit, plus Zone: Workers Routes: Edit for the custom domain).
- Also deployable to Vercel as a static site (`vercel.json`).

Add a tool: append an entry to `TOOLS` in `build.py`, run `python3 build.py`, commit.
