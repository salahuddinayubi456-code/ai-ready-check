# AI-Ready Check

Can AI shopping agents (ChatGPT, Claude, Perplexity, Google AI) read your shop or restaurant website?
Enter a URL → get a score out of 100, a plain-language list of what agents can and can't see, and copy-paste fixes prefilled with the site's own data.

Built for **Merry Shipmas 2026**. Runs on Cloudflare Workers, no dependencies at runtime.

## What it checks (100 points)
| Check | Points |
|---|---|
| Site loads over HTTPS | 10 |
| AI bots (GPTBot, ClaudeBot, PerplexityBot, Google-Extended…) allowed in robots.txt | 10 |
| Content readable without JavaScript | 12 |
| schema.org business data (JSON-LD) | 15 |
| Opening hours machine-readable | 10 |
| Address + phone machine-readable | 8 |
| Menu / products with prices | 12 |
| /llms.txt | 8 |
| Sitemap | 5 |
| Title + description | 5 |
| Open Graph tags | 5 |

Fixes generated: schema.org JSON-LD (Restaurant / Store / LocalBusiness), llms.txt, robots.txt rules, meta + Open Graph tags, plain-HTML info block, sitemap.xml.

## Run locally
```bash
npm install
npm test          # unit tests
echo ALLOW_LOCAL=1 > .dev.vars   # optional: lets you check http://localhost sites
npm run dev       # http://localhost:8787
```

## Deploy
```bash
npx wrangler login
npm run deploy    # → https://ai-ready-check.<your-subdomain>.workers.dev
```
Optional: save every check and feedback message to KV
```bash
npx wrangler kv namespace create DATA   # paste the id into wrangler.toml and uncomment
```
Without KV, feedback still shows in `npx wrangler tail` and the Cloudflare dashboard logs.

## API
`GET /api/check?url=example.com&kind=auto|restaurant|store` → JSON report
`POST /api/feedback` `{ site, helpful, message, contact }`

## Files
- `src/index.js` – Worker routes, fetching, URL safety
- `src/analyze.js` – scoring (pure, tested in Node)
- `src/fixes.js` – fix generator
- `src/page.html` – the web page
