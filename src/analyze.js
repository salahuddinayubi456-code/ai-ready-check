// Pure analysis logic — no network, no Workers APIs, so it runs in Node tests too.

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
const PRICE_RE = /(?:\$|USD\s?)\s?\d{1,5}(?:[.,]\d{2})?/g;
const TIME_RE = /\b\d{1,2}(?::\d{2})?\s?(?:am|pm|a\.m\.|p\.m\.)/i;
const DAY_RE = /\b(mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)(day|sday|nesday|rsday|urday)?\b/i;
const PHONE_RE = /\(?\b\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/;
const STREET = '(?:St|Street|Ave|Avenue|Blvd|Boulevard|Rd|Road|Dr|Drive|Way|Ln|Lane|Ct|Court|Pkwy|Parkway|Hwy|Highway|Pl|Place|Plaza)';
const CITY_ADDRESS_RE = new RegExp('\\b(?:\\d{1,6}\\s+)?[A-Z][A-Za-z.\'-]*(?:\\s[A-Z][A-Za-z.\'-]*){0,3}\\s' + STREET + '\\b\\.?(?:\\s*(?:#|Ste\\.?|Suite|Unit)\\s*\\w+)?,\\s*[A-Z][A-Za-z ]+,\\s*[A-Z]{2}\\b(?:\\s+\\d{5})?');
const ADDRESS_RE = /\b\d{1,6}\s+(?:[A-Za-z0-9.'-]+\s){0,5}(?:St|Street|Ave|Avenue|Blvd|Boulevard|Rd|Road|Dr|Drive|Way|Ln|Lane|Ct|Court|Pkwy|Parkway|Hwy|Highway|Pl|Place|Plaza)\b\.?/i;

export function detectSignals(html, text) {
  const prices = text.match(PRICE_RE) || [];
  const telLink = html.match(/href=["']tel:([^"']+)["']/i);
  let phone = (text.match(PHONE_RE) || [''])[0] || (telLink ? decodeURIComponent(telLink[1]) : '');
  const digits = phone.replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
  if (digits.length === 10 && !/[()\-.\s]/.test(phone)) phone = `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  const address = (text.match(CITY_ADDRESS_RE) || text.match(ADDRESS_RE) || [''])[0];
  const hasHours = DAY_RE.test(text) && TIME_RE.test(text) || /open\s*24\s*hours/i.test(text);
  const words = text.split(/\s+/).filter(Boolean).length;
  const lower = text.toLowerCase();
  // Need at least 3 different signs before guessing a type, so one stray word doesn't decide it.
  const hits = (words) => new Set(words.filter(w => lower.includes(w))).size;
  const scores = {
    restaurant: hits(['menu', 'restaurant', 'kabob', 'kebab', 'dine-in', 'dine in', 'takeout', 'take-out', 'catering', 'cuisine', 'appetizer', 'entree', 'order online', 'burrito', 'pizza', 'lunch', 'dinner', 'breakfast', 'coffee', 'cafe', 'café', 'espresso', 'latte', 'bakery', 'drinks', 'beverages', 'food']),
    service: hits(['solar', 'installation', 'installer', 'contractor', 'licensed', 'free quote', 'free estimate', 'get a quote', 'plumbing', 'plumber', 'electrician', 'roofing', 'hvac', 'remodel', 'repair services', 'service area', 'we serve', 'proudly serving', 'serving ', 'locksmith', 'lockout', 'rekey', 'key replacement', '24/7', 'emergency service', 'mobile service', 'towing', 'auto repair', 'cleaning service', 'pest control', 'landscaping', 'make appointment', 'book an appointment']),
    store: hits(['add to cart', 'shop now', 'in stock', 'our products', 'buy now', 'grocery', 'our store', 'store hours', 'free shipping', 'checkout']),
  };
  let kind = 'business', best = 2;
  for (const k of ['restaurant', 'service', 'store']) if (scores[k] > best) { kind = k; best = scores[k]; }
  return { prices: [...new Set(prices.map(p => p.replace(/\s+/g, "")))].slice(0, 10), phone: phone.trim(), address: address.replace(/\s+/g, ' ').trim(), hasHours, words, kind };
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
 * @param {string} [input.kindHint]      'restaurant' | 'store' | 'auto'
 */
export function analyze(input) {
  const { url, status, html = '', robots, llms, sitemap, kindHint } = input;
  const checks = [];
  const add = (id, label, weight, score, detail, why) =>
    checks.push({ id, label, weight, earned: Math.round(weight * score), status: score >= 1 ? 'pass' : score > 0 ? 'warn' : 'fail', detail, why });

  if (!status || status >= 400 || !html) {
    return { url, notFound: true, score: null, grade: null, kind: 'business', checks: [],
      error: status ? `The site answered with an error (HTTP ${status}). Check the address.` : 'Site not found. Check the address and try again.',
      context: null };
  }

  const meta = extractMeta(html);
  const text = extractText(html);
  const signals = detectSignals(html, text);
  const schema = extractJsonLd(html);
  const nodes = schema.nodes;
  const kind = kindHint && kindHint !== 'auto' ? kindHint :
    hasType(nodes, ['Restaurant', 'FoodEstablishment', 'CafeOrCoffeeShop', 'Bakery', 'FastFoodRestaurant']) ? 'restaurant' :
    hasType(nodes, SERVICE_TYPES) ? 'service' :
    hasType(nodes, ['Store', 'GroceryStore', 'OnlineStore', 'Product']) ? 'store' : signals.kind;

  add('reachable', 'Site loads over HTTPS', 10, url.startsWith('https://') ? 1 : 0.5,
    url.startsWith('https://') ? 'The page loads and uses HTTPS.' : 'The page loads, but not over HTTPS.',
    'Agents skip or distrust sites that fail to load or are not secure.');

  // robots
  const { groups, sitemaps } = parseRobots(robots || '');
  const blocked = AI_BOTS.filter(b => botBlocked(groups, b));
  add('ai_bots', 'AI agents are allowed in', 10, blocked.length === 0 ? 1 : blocked.length < AI_BOTS.length ? 0.5 : 0,
    blocked.length ? `robots.txt blocks: ${blocked.join(', ')}.` : robots ? 'robots.txt lets AI agents read the site.' : 'No robots.txt — agents are allowed by default.',
    'robots.txt tells bots like ChatGPT, Claude and Perplexity whether they may read your site.');

  // readable without JS
  const words = signals.words;
  add('readable', 'Content readable without JavaScript', 12, words >= 100 ? 1 : words >= 30 ? 0.5 : 0,
    `About ${words} words of text are in the page HTML.` + (words < 30 ? ' The site likely builds its content with JavaScript, which many agents do not run.' : ''),
    'Many AI agents read only the raw HTML. If your menu or products appear only after JavaScript runs, they see an empty page.');

  // schema business
  const allTypes = [...new Set(nodes.flatMap(typesOf))];
  const bizMicro = schema.microdata.filter(t => BUSINESS_TYPES.includes(t));
  const bizNodes = nodes.filter(n => typesOf(n).some(t => BUSINESS_TYPES.includes(t)));
  const bizNode = bizNodes.find(n => !typesOf(n).every(t => t === 'Organization')) || bizNodes[0];
  const onlyOrg = !!bizNode && typesOf(bizNode).every(t => t === 'Organization');
  const locations = bizNodes.filter(n => n.address && !typesOf(n).every(t => t === 'Organization')).length;
  add('schema_business', 'Business described with schema.org', 15,
    bizNode ? (onlyOrg ? 0.5 : 1) : bizMicro.length ? 0.5 : 0,
    bizNode ? (onlyOrg ? `Only a generic "Organization" is described — it doesn't say this is a ${kind === 'restaurant' ? 'Restaurant' : kind === 'store' ? 'Store' : 'local business'}, or give its address and hours.` :
      `Found ${[...new Set(typesOf(bizNode))].join('/')} data${locations > 1 ? ` for ${locations} locations` : ''}.`) :
      bizMicro.length ? `Only microdata found (${bizMicro.join(', ')}). JSON-LD is preferred.` :
        ((allTypes.length || schema.microdata.length) ? `Found schema.org data (${[...new Set([...allTypes, ...schema.microdata])].slice(0, 6).join(', ')}), but nothing that says what kind of business this is.` : 'No schema.org business data found.') +
        (schema.errors.length ? ' ' + schema.errors[0] + '.' : ''),
    'schema.org JSON-LD is the standard "label" that tells machines exactly what your business is, where it is, and what it sells.');

  // hours
  const hoursInSchema = nodes.some(n => n.openingHours || n.openingHoursSpecification);
  add('hours', 'Opening hours are machine-readable', 10, hoursInSchema ? 1 : signals.hasHours ? 0.5 : 0,
    hoursInSchema ? 'Opening hours are in structured data.' : signals.hasHours ? 'Hours appear as text, but not in structured data.' : 'No opening hours found.',
    'When someone asks an AI "is it open now?", the agent needs hours it can parse.');

  // contact
  const sAddr = nodes.some(n => n.address);
  const sTel = nodes.some(n => n.telephone);
  const contactScore = (sAddr && sTel) ? 1 : (sAddr || sTel || signals.phone || signals.address) ? 0.5 : 0;
  add('contact', 'Address and phone are machine-readable', 8, contactScore,
    sAddr && sTel ? 'Address and phone are in structured data.' :
      [signals.phone && `phone ${signals.phone}`, signals.address && `address "${signals.address}"`].filter(Boolean).join(' and ')
        ? `Found ${[signals.phone && `phone ${signals.phone}`, signals.address && `address "${signals.address}"`].filter(Boolean).join(' and ')} in text, but not fully in structured data.`
        : 'No address or phone number found.',
    'Agents booking, ordering or giving directions need your exact address and phone.');

  if (kind === 'service') {
    // Service businesses (solar, plumbing, repair…) usually quote instead of listing prices.
    const svcInSchema = nodes.some(n => n.makesOffer || n.hasOfferCatalog || typesOf(n).some(t => ['Service', 'OfferCatalog'].includes(t)));
    const svcInText = /\b(our services|services|we offer|installation|repair|maintenance|consultation)\b/i.test(text);
    add('services', 'Services are listed', 7, svcInSchema ? 1 : svcInText ? 0.5 : 0,
      svcInSchema ? 'Services are in structured data.' : svcInText ? 'Services are described in text, but not in structured data.' : 'No list of services found.',
      'When someone asks an AI "who installs solar panels near me?", it needs to see exactly which services you offer.');
    const areaInSchema = nodes.some(n => n.areaServed || n.serviceArea);
    const areaInText = /\b(serving|we serve|service area|areas we serve|proudly serving)\b/i.test(text);
    add('service_area', 'Service area is clear', 5, areaInSchema ? 1 : areaInText ? 0.5 : 0,
      areaInSchema ? 'Service area is in structured data.' : areaInText ? 'Service area is mentioned in text, but not in structured data.' : 'No service area (cities you work in) found.',
      'AI agents match businesses to the customer\'s city. If your cities are not listed, you will not be recommended there.');
  } else {
  // prices / products / menu
  const offerNode = nodes.some(n => typesOf(n).some(t => ['Offer', 'AggregateOffer', 'Menu', 'MenuItem', 'MenuSection'].includes(t)) || n.offers || n.hasMenu || n.menu);
  const priceInSchema = nodes.some(n => n.price != null || n.lowPrice != null);
  const menuLink = /href=["'][^"']*\b(menu|products|shop)\b/i.test(html);
  const pScore = priceInSchema ? 1 : (offerNode || signals.prices.length || menuLink) ? 0.5 : 0;
  add('prices', kind === 'restaurant' ? 'Menu and prices are readable' : 'Products and prices are readable', 12, pScore,
    pScore === 1 ? 'Products/menu with prices are in structured data.' :
      signals.prices.length ? `Prices appear in text (${signals.prices.slice(0, 3).join(', ')}), but not in structured data.` :
        offerNode ? 'Products/menu found in structured data, but no prices.' :
        menuLink ? `There is a ${kind === 'restaurant' ? 'menu' : 'products'} page, but no prices in this page or its structured data ("$$" is not a price).` : 'No prices found in the page HTML.',
    'Shopping agents compare prices. If they cannot find yours, they recommend a competitor.');
  }

  add('llms_txt', 'llms.txt file', 8, llms ? 1 : 0,
    llms ? `llms.txt found (${llms.length} characters).` : 'No /llms.txt file.',
    'llms.txt is a short plain-text summary of your business written for AI models — a new, growing standard.');

  const hasSitemap = sitemap || sitemaps.length > 0;
  add('sitemap', 'Sitemap', 5, hasSitemap ? 1 : 0,
    hasSitemap ? 'A sitemap was found.' : 'No sitemap.xml found.',
    'A sitemap lists every page so agents do not miss your menu or product pages.');

  const metaScore = (meta.title ? 0.5 : 0) + (meta.description ? 0.5 : 0);
  add('meta', 'Title and description', 5, metaScore,
    `Title: ${meta.title ? `"${meta.title.slice(0, 70)}"` : 'missing'}. Description: ${meta.description ? 'present' : 'missing'}.`,
    'The title and description are the first summary any agent reads.');

  const ogKeys = Object.keys(meta.og);
  const ogFull = meta.og['og:title'] && meta.og['og:image'];
  add('open_graph', 'Open Graph tags', 5, ogFull ? 1 : ogKeys.length ? 0.5 : 0,
    ogKeys.length ? `Found ${ogKeys.join(', ')}.` + (meta.og['og:image'] ? '' : ' Missing og:image (the photo shown when your link is shared).') : 'No Open Graph tags.',
    'Open Graph tags give a clean name, image and summary when your link is shared or previewed.');

  // Not scored: things a person would notice that make the page look abandoned or wrong to an AI.
  const warnings = [];
  const lorem = (text.match(/lorem ipsum/gi) || []).length;
  if (lorem) warnings.push(`Leftover template text: "Lorem ipsum" appears ${lorem} time${lorem > 1 ? 's' : ''}. Replace it with real content — AI agents may repeat it or treat the site as unfinished.`);
  if (/\b(covid|coronavirus|face coverings?|masks? (are )?(still )?required|social distancing|indoor dining (is )?(now )?(re)?open|100% capacity)\b/i.test(text))
    warnings.push('Outdated notice: the page still mentions COVID rules (masks, capacity, indoor dining). AI agents may tell customers this is current — remove it.');
  const yr = text.match(/(?:©|copyright)\s*(?:©\s*)?(20\d\d)(?!\s*[-–]\s*20)/i);
  if (yr && +yr[1] <= new Date().getUTCFullYear() - 3) warnings.push(`The copyright year is ${yr[1]}, which makes the site look unmaintained. Update it.`);
  const res = finish(url, checks, { kind, meta, signals, schema: { nodes }, biz: bizNode || null });
  res.warnings = warnings;
  return res;
}

function finish(url, checks, ctx) {
  const total = checks.reduce((s, c) => s + c.weight, 0);
  const earned = checks.reduce((s, c) => s + c.earned, 0);
  const score = Math.round((earned / total) * 100);
  const grade = score >= 85 ? 'Ready' : score >= 55 ? 'Partly ready' : 'Not ready';
  return { url, score, grade, kind: ctx.kind, checks, context: ctx };
}
