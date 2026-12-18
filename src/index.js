import { analyze } from './analyze.js';
import { buildFixes } from './fixes.js';
import PAGE from './page.html';
import { normalizeTarget } from './normalize.js';

const UA = 'Mozilla/5.0 (compatible; AI-Ready-Check/1.0; +https://github.com/salahuddinayubi456-code/ai-ready-check)';
const MAX_HTML = 2_000_000;
const TIMEOUT_MS = 10_000;

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*' },
});

const BROWSER_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

async function get(url, { maxBytes = 200_000, ua = UA } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      signal: ctrl.signal,
      headers: { 'user-agent': ua, accept: 'text/html,application/xhtml+xml,text/plain,*/*;q=0.8' },
    });
    const body = (await res.text()).slice(0, maxBytes);
    return { status: res.status, url: res.url || String(url), body, type: res.headers.get('content-type') || '' };
  } catch (e) {
    return { status: 0, url: String(url), body: '', type: '', timedOut: ctrl.signal.aborted };
  } finally {
    clearTimeout(t);
  }
}

function isParked(page) {
  const b = page.body.slice(0, 20000);
  return /\/lander(\b|$)/.test(page.url) ||
    /LANDER_SYSTEM|_trfd|ap:\s*["']?parking|["']\/lander["']|parkingcrew|sedoparking|bodis\.com|afternic|dan\.com\/buy|hugedomains|domain is for sale|buy this domain|this domain may be for sale|parked free|domain parking|godaddy\.com\/(domains|forsale)|img1\.wsimg\.com\/parking/i.test(b);
}

// Some servers answer 200 with their HTML home page for any path; don't count that as a real file.
const looksLikeHtml = (r) => /text\/html/i.test(r.type) || /^\s*<(!doctype|html)/i.test(r.body);

export async function runCheck(target, kindHint) {
  let page = await get(target, { maxBytes: MAX_HTML });
  // Some sites block unknown bots; try once as a normal browser to see the real page.
  if (page.status === 403 || page.status === 429 || (page.status >= 520 && page.status <= 529 && page.status !== 530)) {
    const again = await get(target, { maxBytes: MAX_HTML, ua: BROWSER_UA });
    if (again.status && again.status < 400) page = again;
  }
  if (page.timedOut) {
    return { notFound: true, error: 'The site took too long to answer (over 10 seconds). Try again — and if it keeps happening, AI agents are probably giving up on it too.' };
  }
  // 530 / 52x = Cloudflare could not reach any server for that name.
  if (!page.status || page.status === 530 || page.status === 523 || page.status === 522) {
    return { notFound: true, error: `Site not found. Check the address "${target.hostname}" and try again.` };
  }
  if (page.status === 429) {
    return { notFound: true, error: 'This website\'s host refused our automated check right now (error 429, "too many requests"). Some restaurant-website platforms limit automated visitors, which can also slow down AI agents. Try again in a minute; if it keeps happening, ask your website provider whether AI bots (GPTBot, ClaudeBot, PerplexityBot) are allowed.' };
  }
  if (page.status === 403) {
    return { notFound: true, error: 'This website blocked our check (error 403). Sites that block automated visitors often block AI shopping agents too — ask whoever runs the site to allow AI bots (GPTBot, ClaudeBot, PerplexityBot) in their bot protection settings.' };
  }
  // Parked / for-sale domains (GoDaddy lander, Sedo, ParkingCrew, Bodis…) are not a real business site.
  if (page.status < 400 && isParked(page)) {
    return { notFound: true, parked: true, error: `"${target.hostname}" is a parked domain — it shows a placeholder or "for sale" page, not a business website. AI agents will find nothing here. If this is your domain, renew it or point it to your real site.` };
  }
  if (page.status >= 520 && page.status <= 529) {
    return { notFound: true, error: `The website's server returned an error to our check (HTTP ${page.status}). It may still open in your browser, but automated visitors — including AI agents — got an error. Try again in a minute; if it repeats, ask your web host to check their firewall / bot settings.` };
  }
  if (page.status >= 400) {
    return { notFound: true, error: page.status === 404
      ? 'That page does not exist (error 404). Check the address and try again.'
      : `The site answered with an error (HTTP ${page.status}). Check the address, or try again later.` };
  }
  let origin = target.origin;
  try { origin = new URL(page.url).origin; } catch {}
  const [robots, llms, sitemap] = await Promise.all([
    get(origin + '/robots.txt'),
    get(origin + '/llms.txt'),
    get(origin + '/sitemap.xml', { maxBytes: 5000 }),
  ]);
  const report = analyze({
    url: page.url,
    status: page.status,
    html: page.status && page.status < 400 ? page.body : '',
    robots: robots.status === 200 && !looksLikeHtml(robots) ? robots.body : null,
    llms: llms.status === 200 && !looksLikeHtml(llms) && llms.body.trim() && !/^\s*(user-agent|disallow|allow|sitemap)\s*:/im.test(llms.body.trim().split('\n')[0]) ? llms.body : null,
    sitemap: sitemap.status === 200 && /<(urlset|sitemapindex)/i.test(sitemap.body),
    kindHint,
  });
  report.fixes = buildFixes(report);
  delete report.context; // internal only
  report.checkedAt = new Date().toISOString();
  return report;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const allowLocal = env && env.ALLOW_LOCAL === '1';

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST', 'access-control-allow-headers': 'content-type' } });
    }

    if (url.pathname === '/' && request.method === 'GET') {
      return new Response(PAGE, { headers: { 'content-type': 'text/html; charset=utf-8' } });
    }

    if (url.pathname === '/api/check' && request.method === 'GET') {
      let target;
      try { target = normalizeTarget(url.searchParams.get('url'), allowLocal); }
      catch (e) { return json({ error: e.message }, 400); }
      const kind = ['restaurant', 'store', 'service'].includes(url.searchParams.get('kind')) ? url.searchParams.get('kind') : 'auto';
      const report = await runCheck(target, kind);
      if (report.notFound) {
        console.log(JSON.stringify({ event: 'not_found', host: target.hostname }));
        return json({ error: report.error, notFound: true }, 422);
      }
      console.log(JSON.stringify({ event: 'check', host: target.hostname, score: report.score }));
      if (env && env.DATA) {
        const key = `check:${report.checkedAt}:${target.hostname}`;
        ctx.waitUntil(env.DATA.put(key, JSON.stringify({ url: report.url, score: report.score, grade: report.grade })));
      }
      return json(report);
    }

    if (url.pathname === '/api/config') {
      return json({ teamContactUrl: (env && env.TEAM_CONTACT_URL) || '' });
    }

    if (url.pathname === '/api/feedback' && request.method === 'POST') {
      let body;
      try { body = await request.json(); } catch { return json({ error: 'Bad JSON' }, 400); }
      const entry = {
        at: new Date().toISOString(),
        site: String(body.site || '').slice(0, 300),
        helpful: body.helpful === true ? true : body.helpful === false ? false : null,
        message: String(body.message || '').slice(0, 2000),
        contact: String(body.contact || '').slice(0, 200),
        kind: body.kind === 'lead' ? 'lead' : 'feedback',
      };
      console.log(JSON.stringify({ event: entry.kind, ...entry }));
      if (env && env.DATA) ctx.waitUntil(env.DATA.put(`${entry.kind}:${entry.at}`, JSON.stringify(entry)));
      return json({ ok: true });
    }

    // Practice what we preach.
    if (url.pathname === '/llms.txt') {
      return new Response(`# AI-Ready Check\n\n> Free tool that checks whether AI shopping agents (ChatGPT, Claude, Perplexity, Google) can read a small business website — prices, hours, products, schema.org, llms.txt — and gives copy-paste fixes.\n\n## Use\n- [Check a site](${url.origin}/)\n- API: GET ${url.origin}/api/check?url=example.com\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
    if (url.pathname === '/robots.txt') {
      return new Response(`User-agent: *\nAllow: /\n`, { headers: { 'content-type': 'text/plain' } });
    }

    return new Response('Not found', { status: 404 });
  },
};
