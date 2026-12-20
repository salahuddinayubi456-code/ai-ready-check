// Pure analysis logic — no network, no Workers APIs, so it runs in Node tests too.
import { normalizeDigits, findPrices, findPhone, findAddress, hasHours, KIND_WORDS, detectCountry } from './intl.js';
import { LABEL, WHY, DETAIL, GRADE, WARN, pickLang } from './i18n.js';

export const AI_BOTS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User',
  'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
  'PerplexityBot', 'Google-Extended', 'Applebot-Extended',
];

export const SERVICE_TYPES = [
  'HomeAndConstructionBusiness', 'Electrician', 'Plumber', 'RoofingContractor', 'GeneralContractor',
  'HVACBusiness', 'HousePainter', 'Locksmith', 'MovingCompany', 'AutoRepair', 'AutomotiveBusiness',
  'ProfessionalService', 'EmergencyService', 'Service',
];
const BUSINESS_TYPES = [
  'LocalBusiness', 'Restaurant', 'FoodEstablishment', 'CafeOrCoffeeShop', 'Bakery',
  'FastFoodRestaurant', 'Store', 'GroceryStore', 'ClothingStore', 'ConvenienceStore',
  'ElectronicsStore', 'FurnitureStore', 'HardwareStore', 'JewelryStore', 'AutoRepair',
  'BeautySalon', 'HairSalon', 'AutomotiveBusiness', 'HealthAndBeautyBusiness',
  'ProfessionalService', 'HomeAndConstructionBusiness', 'Organization', 'OnlineStore',
  ...SERVICE_TYPES.filter(t => t !== 'Service'),
];

// ---------- robots.txt ----------
export function parseRobots(txt = '') {
  const groups = [];
  const sitemaps = [];
  let cur = null;
  let lastWasAgent = false;
  for (let raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    if (!line) continue;
    const m = line.match(/^([A-Za-z-]+)\s*:\s*(.*)$/);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const val = m[2].trim();
    if (key === 'user-agent') {
      if (!cur || !lastWasAgent) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(val.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (key === 'sitemap') sitemaps.push(val);
      else if (cur && (key === 'allow' || key === 'disallow')) cur.rules.push({ type: key, path: val });
    }
  }
  return { groups, sitemaps };
}

export function botBlocked(groups, bot) {
  const b = bot.toLowerCase();
  let matched = groups.filter(g => g.agents.includes(b));
  if (!matched.length) matched = groups.filter(g => g.agents.includes('*'));
  const rules = matched.flatMap(g => g.rules);
  const blocksRoot = rules.some(r => r.type === 'disallow' && (r.path === '/' || r.path === '/*'));
  const allowsRoot = rules.some(r => r.type === 'allow' && (r.path === '/' || r.path === '/*' || r.path === ''));
  return blocksRoot && !allowsRoot;
}

// ---------- HTML helpers ----------
function decodeEntities(s) {
  return s
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
}

function parseAttrs(tag) {
  const attrs = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let m;
  const inner = tag.replace(/^<\s*[a-zA-Z]+/, '').replace(/\/?>$/, '');
  while ((m = re.exec(inner))) attrs[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  return attrs;
}

export function extractMeta(html) {
  const meta = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const a = parseAttrs(tag);
    const k = (a.property || a.name || '').toLowerCase();
    if (k && a.content != null && !(k in meta)) meta[k] = a.content.trim();
  }
  const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const htmlTag = html.match(/<html\b[^>]*>/i);
  const canon = (html.match(/<link\b[^>]*rel=["']?canonical["']?[^>]*>/i) || [])[0];
  return {
    title: t ? decodeEntities(t[1]).replace(/\s+/g, ' ').trim() : '',
    description: meta['description'] || '',
    og: Object.fromEntries(Object.entries(meta).filter(([k]) => k.startsWith('og:'))),
    lang: htmlTag ? parseAttrs(htmlTag[0]).lang || '' : '',
    canonical: canon ? parseAttrs(canon).href || '' : '',
  };
}

export function extractText(html) {
  return decodeEntities(
    html
      .replace(/<(script|style|noscript|svg|template|head)\b[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<br\s*\/?>|<\/(p|div|li|h\d|tr|section|article)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
  ).replace(/[ \t\f\v]+/g, ' ').replace(/\n\s*/g, '\n').trim();
}

// ---------- schema.org ----------
export function extractJsonLd(html) {
  const nodes = [];
  const errors = [];
  const re = /<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  const walk = (v) => {
    if (Array.isArray(v)) return v.forEach(walk);
    if (v && typeof v === 'object') {
      if (v['@type']) nodes.push(v);
      for (const [k, child] of Object.entries(v)) if (k !== '@context') walk(child);
    }
  };
  while ((m = re.exec(html))) {
    try { walk(JSON.parse(m[1].trim())); }
    catch { errors.push('A JSON-LD block has invalid JSON'); }
  }
  const microdata = [...html.matchAll(/itemtype=["']https?:\/\/schema\.org\/([A-Za-z]+)/gi)].map(x => x[1]);
  return { nodes, errors, microdata: [...new Set(microdata)] };
}

const typesOf = (n) => [].concat(n['@type'] || []).map(String);
const hasType = (nodes, list) => nodes.some(n => typesOf(n).some(t => list.includes(t)));

// ---------- text signals ----------
export function detectSignals(html, rawText) {
  const text = normalizeDigits(rawText);
  const phone = findPhone(html, text);
  const address = findAddress(text);
  const words = rawText.split(/\s+/).filter(Boolean).length;
  const lower = text.toLowerCase();
  // Need at least 3 different signs before guessing a type, so one stray word doesn't decide it.
  const hits = (list) => new Set(list.filter(w => lower.includes(w))).size;
  const scores = { restaurant: hits(KIND_WORDS.restaurant), service: hits(KIND_WORDS.service), store: hits(KIND_WORDS.store) };
  let kind = 'business', best = 2;
  for (const k of ['restaurant', 'service', 'store']) if (scores[k] > best) { kind = k; best = scores[k]; }
  return { prices: findPrices(text), phone, address, hasHours: hasHours(text), words, kind };
}

// ---------- main ----------
/**
 * @param {object} input
 * @param {string} input.url        final URL of the page
 * @param {number} input.status     HTTP status of the page (0 = unreachable)
 * @param {string} input.html
 * @param {string|null} input.robots     robots.txt body or null
 * @param {string|null} input.llms       llms.txt body or null
 * @param {boolean} input.sitemap        sitemap.xml reachable
 * @param {string} [input.kindHint]      'restaurant' | 'store' | 'service' | 'auto'
 * @param {string} [input.lang]          'en' | 'fa' (Dari) — language of the report text
 */
export function analyze(input) {
  const { url, status, html = '', robots, llms, sitemap, kindHint } = input;
  const lang = pickLang(input.lang);
  const L = LABEL[lang], W = WHY[lang], D = DETAIL[lang];
  const checks = [];
  const add = (id, labelKey, weight, score, detailKey, params = {}, whyKey = id) =>
    checks.push({ id, label: L[labelKey], weight, earned: Math.round(weight * score), status: score >= 1 ? 'pass' : score > 0 ? 'warn' : 'fail',
      detail: D[detailKey](params) + (params.extra || ''), why: W[whyKey] });

  if (!status || status >= 400 || !html) {
    return { url, notFound: true, score: null, grade: null, kind: 'business', checks: [],
      error: status ? `The site answered with an error (HTTP ${status}). Check the address.` : 'Site not found. Check the address and try again.',
      context: null };
  }

  const meta = extractMeta(html);
  const rawText = extractText(html);
  const text = normalizeDigits(rawText);
  const signals = detectSignals(html, rawText);
  const schema = extractJsonLd(html);
  const nodes = schema.nodes;
  const kind = kindHint && kindHint !== 'auto' ? kindHint :
    hasType(nodes, ['Restaurant', 'FoodEstablishment', 'CafeOrCoffeeShop', 'Bakery', 'FastFoodRestaurant']) ? 'restaurant' :
    hasType(nodes, SERVICE_TYPES) ? 'service' :
    hasType(nodes, ['Store', 'GroceryStore', 'OnlineStore', 'Product']) ? 'store' : signals.kind;

  const https = url.startsWith('https://');
  add('reachable', 'reachable', 10, https ? 1 : 0.5, https ? 'https_ok' : 'https_no');

  // robots
  const { groups, sitemaps } = parseRobots(robots || '');
  const blocked = AI_BOTS.filter(b => botBlocked(groups, b));
  add('ai_bots', 'ai_bots', 10, blocked.length === 0 ? 1 : blocked.length < AI_BOTS.length ? 0.5 : 0,
    blocked.length ? 'bots_blocked' : robots ? 'bots_ok' : 'bots_none', { bots: blocked.join(', ') });

  // readable without JS
  const words = signals.words;
  add('readable', 'readable', 12, words >= 100 ? 1 : words >= 30 ? 0.5 : 0, 'words', { n: words });

  // schema business
  const allTypes = [...new Set(nodes.flatMap(typesOf))];
  const bizMicro = schema.microdata.filter(t => BUSINESS_TYPES.includes(t));
  const bizNodes = nodes.filter(n => typesOf(n).some(t => BUSINESS_TYPES.includes(t)));
  const bizNode = bizNodes.find(n => !typesOf(n).every(t => t === 'Organization')) || bizNodes[0];
  const onlyOrg = !!bizNode && typesOf(bizNode).every(t => t === 'Organization');
  const locations = bizNodes.filter(n => n.address && !typesOf(n).every(t => t === 'Organization')).length;
  const badJson = schema.errors.length ? D.bad_json() : '';
  if (bizNode) add('schema_business', 'schema_business', 15, onlyOrg ? 0.5 : 1, onlyOrg ? 'biz_org' : 'biz_found',
    { kind, types: [...new Set(typesOf(bizNode))].join('/'), locations });
  else if (bizMicro.length) add('schema_business', 'schema_business', 15, 0.5, 'biz_micro', { types: bizMicro.join(', ') });
  else if (allTypes.length || schema.microdata.length) add('schema_business', 'schema_business', 15, 0, 'biz_other',
    { types: [...new Set([...allTypes, ...schema.microdata])].slice(0, 6).join(', '), extra: badJson });
  else add('schema_business', 'schema_business', 15, 0, 'biz_none', { extra: badJson });

  // hours
  const hoursInSchema = nodes.some(n => n.openingHours || n.openingHoursSpecification);
  add('hours', 'hours', 10, hoursInSchema ? 1 : signals.hasHours ? 0.5 : 0,
    hoursInSchema ? 'hours_schema' : signals.hasHours ? 'hours_text' : 'hours_none');

  // contact
  const sAddr = nodes.some(n => n.address);
  const sTel = nodes.some(n => n.telephone);
  const anyText = signals.phone || signals.address;
  add('contact', 'contact', 8, (sAddr && sTel) ? 1 : (sAddr || sTel || anyText) ? 0.5 : 0,
    sAddr && sTel ? 'contact_schema' : anyText ? 'contact_text' : (sAddr || sTel) ? 'contact_partial' : 'contact_none',
    { phone: signals.phone, address: signals.address, has: sAddr ? 'address' : 'phone' });

  if (kind === 'service') {
    // Service businesses (solar, plumbing, repair…) usually quote instead of listing prices.
    const svcInSchema = nodes.some(n => n.makesOffer || n.hasOfferCatalog || typesOf(n).some(t => ['Service', 'OfferCatalog'].includes(t)));
    const svcInText = /\b(our services|services|we offer|installation|repair|maintenance|consultation|leistungen|dienstleistungen|prestations|servicios|servizi|diensten|tjänster)\b|خدمات|نصب|ترمیم/i.test(text);
    add('services', 'services', 7, svcInSchema ? 1 : svcInText ? 0.5 : 0, svcInSchema ? 'svc_schema' : svcInText ? 'svc_text' : 'svc_none');
    const areaInSchema = nodes.some(n => n.areaServed || n.serviceArea);
    const areaInText = /\b(serving|we serve|service area|areas we serve|proudly serving|einzugsgebiet|wir sind (?:in|für)|zone d'intervention|nous intervenons|zona de servicio|zona di servizio|werkgebied)\b|در شهرهای|منطقهٔ کار|ساحهٔ کار/i.test(text);
    add('service_area', 'service_area', 5, areaInSchema ? 1 : areaInText ? 0.5 : 0, areaInSchema ? 'area_schema' : areaInText ? 'area_text' : 'area_none');
  } else {
    // prices / products / menu
    const offerNode = nodes.some(n => typesOf(n).some(t => ['Offer', 'AggregateOffer', 'Menu', 'MenuItem', 'MenuSection'].includes(t)) || n.offers || n.hasMenu || n.menu);
    const priceInSchema = nodes.some(n => n.price != null || n.lowPrice != null);
    const menuLink = /href=["'][^"']*\b(menu|products|shop|speisekarte|carte|carta|menukaart|meny)\b/i.test(html);
    const pScore = priceInSchema ? 1 : (offerNode || signals.prices.length || menuLink) ? 0.5 : 0;
    add('prices', kind === 'restaurant' ? 'prices_restaurant' : 'prices', 12, pScore,
      pScore === 1 ? 'price_schema' : signals.prices.length ? 'price_text' : offerNode ? 'price_noprice' : menuLink ? 'price_menulink' : 'price_none',
      { prices: signals.prices.slice(0, 3).join(', '), kind }, 'prices');
  }

  add('llms_txt', 'llms_txt', 8, llms ? 1 : 0, llms ? 'llms_ok' : 'llms_none', { n: llms ? llms.length : 0 });

  const hasSitemap = sitemap || sitemaps.length > 0;
  add('sitemap', 'sitemap', 5, hasSitemap ? 1 : 0, hasSitemap ? 'sitemap_ok' : 'sitemap_none');

  add('meta', 'meta', 5, (meta.title ? 0.5 : 0) + (meta.description ? 0.5 : 0), 'meta',
    { title: meta.title ? meta.title.slice(0, 70) : '', desc: !!meta.description });

  const ogKeys = Object.keys(meta.og);
  const ogFull = meta.og['og:title'] && meta.og['og:image'];
  add('open_graph', 'open_graph', 5, ogFull ? 1 : ogKeys.length ? 0.5 : 0, ogKeys.length ? 'og' : 'og_none',
    { keys: ogKeys.join(', '), image: !!meta.og['og:image'] });

  // Not scored: things a person would notice that make the page look abandoned or wrong to an AI.
  const WR = WARN[lang];
  const warnings = [];
  const lorem = (text.match(/lorem ipsum/gi) || []).length;
  if (lorem) warnings.push(WR.lorem({ n: lorem }));
  if (/\b(covid|coronavirus|face coverings?|masks? (are )?(still )?required|social distancing|indoor dining (is )?(now )?(re)?open|100% capacity|maskenpflicht|masque obligatoire|mascarilla obligatoria|mascherina obbligatoria)\b|کرونا|کووید/i.test(text))
    warnings.push(WR.covid());
  const yr = text.match(/(?:©|copyright)\s*(?:©\s*)?(20\d\d)(?!\s*[-–]\s*20)/i);
  if (yr && +yr[1] <= new Date().getUTCFullYear() - 3) warnings.push(WR.copyright({ year: yr[1] }));

  const country = detectCountry({ url, lang: meta.lang, phone: signals.phone, address: signals.address });
  const res = finish(url, checks, { kind, meta, signals, schema: { nodes }, biz: bizNode || null, country });
  res.warnings = warnings;
  res.country = country;
  res.lang = lang;
  res.gradeText = GRADE[lang][res.grade];
  return res;
}

function finish(url, checks, ctx) {
  const total = checks.reduce((s, c) => s + c.weight, 0);
  const earned = checks.reduce((s, c) => s + c.earned, 0);
  const score = Math.round((earned / total) * 100);
  const grade = score >= 85 ? 'Ready' : score >= 55 ? 'Partly ready' : 'Not ready';
  return { url, score, grade, kind: ctx.kind, checks, context: ctx };
}
