import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { analyze, parseRobots, botBlocked } from '../src/analyze.js';
import { buildFixes } from '../src/fixes.js';
import { normalizeTarget } from '../src/normalize.js';

const fx = (n) => readFileSync(new URL('./fixtures/' + n, import.meta.url), 'utf8');
const byId = (r, id) => r.checks.find(c => c.id === id);

test('poor restaurant: low score, detects kind, prices/hours in text only', () => {
  const r = analyze({ url: 'https://kabul.example/', status: 200, html: fx('poor-restaurant.html'), robots: null, llms: null, sitemap: false });
  assert.equal(r.kind, 'restaurant');
  assert.equal(r.grade, 'Not ready', 'score ' + r.score);
  assert.equal(byId(r, 'schema_business').status, 'fail');
  assert.equal(byId(r, 'hours').status, 'warn');
  assert.equal(byId(r, 'prices').status, 'warn');
  assert.equal(byId(r, 'contact').status, 'warn');
  const fixes = buildFixes(r);
  const ld = fixes.find(f => f.id === 'jsonld');
  assert.ok(ld.code.includes('"@type": "Restaurant"'));
  assert.ok(ld.code.includes('(510) 555-0142'));
  assert.ok(ld.code.includes('39200 Fremont Blvd'));
  assert.ok(ld.code.includes('Kabul Kabob House'));
  // never invent facts
  for (const bad of ['Afghan', 'Kabuli Palaw', '94538', '"addressLocality": "Fremont"', '510-000', '18.99']) {
    assert.ok(!ld.code.includes(bad), 'invented data leaked: ' + bad);
  }
  assert.ok(ld.code.includes('REPLACE_ME'));
  // generated JSON-LD must be valid JSON
  JSON.parse(ld.code.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, ''));
  assert.ok(fixes.find(f => f.id === 'llms'));
});

test('good store: high score, few fixes', () => {
  const r = analyze({ url: 'https://pamir.example/', status: 200, html: fx('good-store.html'), robots: 'User-agent: *\nAllow: /\nSitemap: https://pamir.example/sitemap.xml', llms: '# Pamir Market', sitemap: true });
  assert.equal(r.kind, 'store');
  assert.ok(r.score >= 90, 'score ' + r.score);
  assert.equal(byId(r, 'prices').status, 'pass');
  assert.equal(byId(r, 'hours').status, 'pass');
  assert.equal(buildFixes(r).length, 0);
});

test('SPA shell: flagged as not readable', () => {
  const r = analyze({ url: 'https://spa.example/', status: 200, html: fx('spa.html'), robots: null, llms: null, sitemap: false });
  assert.equal(byId(r, 'readable').status, 'fail');
  assert.ok(buildFixes(r).some(f => f.id === 'readable'));
});

test('unreachable site: no score, clear message', () => {
  const r = analyze({ url: 'https://down.example/', status: 0, html: '' });
  assert.equal(r.notFound, true);
  assert.equal(r.score, null);
  assert.match(r.error, /not found/i);
  assert.equal(buildFixes(r).length, 0);
});

test('chain restaurant with only image/website schema: no repeats, no Afghan defaults', () => {
  const img = '{"@type":"ImageObject","url":"x.jpg"}';
  const html = `<html><head><title>Sample Mexican Grill</title>
    <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"WebSite","name":"Sample Grill"},${Array(9).fill(img).join(',')}]}</script>
    </head><body>${'<span itemtype="https://schema.org/ImageObject"></span>'.repeat(9)}<p>Order burritos and bowls online. View our menu. ${'word '.repeat(120)}</p></body></html>`;
  const r = analyze({ url: 'https://samplegrill.example/', status: 200, html, robots: null, llms: null, sitemap: true });
  const detail = r.checks.find(c => c.id === 'schema_business').detail;
  assert.equal((detail.match(/ImageObject/g) || []).length, 1, detail);
  const code = buildFixes(r).map(f => f.code).join('\n');
  assert.ok(!/Afghan|Kabuli|Fremont|94538/.test(code), 'invented data leaked');
  assert.ok(code.includes('Sample'));
});

test('robots: blocking GPTBot is detected, others allowed', () => {
  const { groups } = parseRobots('User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nDisallow: /admin');
  assert.equal(botBlocked(groups, 'GPTBot'), true);
  assert.equal(botBlocked(groups, 'ClaudeBot'), false);
  const all = parseRobots('User-agent: *\nDisallow: /').groups;
  assert.equal(botBlocked(all, 'PerplexityBot'), true);
});

test('URL normalizing and private-address blocking', () => {
  assert.equal(normalizeTarget('kabul.example').href, 'https://kabul.example/');
  assert.throws(() => normalizeTarget('localhost:8787'));
  assert.throws(() => normalizeTarget('http://192.168.1.1'));
  assert.throws(() => normalizeTarget('http://169.254.169.254/latest'));
  assert.throws(() => normalizeTarget(''));
});

test('solar installer: detected as service, no price penalty, service fixes', () => {
  const r = analyze({ url: 'https://baysun.example/', status: 200, html: fx('solar.html'), robots: null, llms: null, sitemap: false });
  assert.equal(r.kind, 'service');
  assert.ok(!r.checks.some(c => c.id === 'prices'), 'prices check should not apply');
  assert.equal(r.checks.find(c => c.id === 'services').status, 'warn');
  assert.equal(r.checks.find(c => c.id === 'service_area').status, 'warn');
  const total = r.checks.reduce((s, c) => s + c.weight, 0);
  assert.equal(total, 100);
  const fixes = buildFixes(r);
  const ld = fixes.find(f => f.id === 'jsonld').code;
  assert.ok(ld.includes('"@type": "HomeAndConstructionBusiness"'));
  assert.ok(ld.includes('areaServed') && ld.includes('makesOffer'));
  assert.ok(ld.includes('(209) 555-0188'));
  assert.ok(!/Afghan|Kabuli|Fremont|Restaurant|priceRange/.test(ld));
  JSON.parse(ld.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, ''));
  assert.ok(fixes.find(f => f.id === 'llms').code.includes('## Services'));
});

test('restaurant and store keep 100-point total', () => {
  for (const f of ['poor-restaurant.html', 'good-store.html']) {
    const r = analyze({ url: 'https://x.example/', status: 200, html: fx(f), robots: null, llms: null, sitemap: false });
    assert.equal(r.checks.reduce((s, c) => s + c.weight, 0), 100, f);
  }
});

test('locksmith with street-only address: service, address + formatted phone found', () => {
  const html = `<html><head><title>Chida locksmith</title></head><body><p>Fremont Blvd #18, Fremont, CA</p><a href="tel:5104906036">Call</a>
    <p>Locksmith services. Locked out? 24/7 emergency lockout. Office lock rekeying. Make appointment.</p><p>${'word '.repeat(120)}</p></body></html>`;
  const r = analyze({ url: 'https://lock.example/', status: 200, html, robots: null, llms: null, sitemap: false });
  assert.equal(r.kind, 'service');
  assert.ok(!r.checks.some(c => c.id === 'prices'));
  const contact = r.checks.find(c => c.id === 'contact').detail;
  assert.ok(contact.includes('(510) 490-6036') && contact.includes('Fremont Blvd #18, Fremont, CA'), contact);
});

test('llms.txt is prefilled from the site\'s own schema (hours, address, menu)', () => {
  const ld = { '@context': 'https://schema.org', '@type': 'Restaurant', name: 'Sample Cafe', telephone: '+1-555-010-0199',
    address: { '@type': 'PostalAddress', streetAddress: '39941 Balentine Dr', addressLocality: 'Newark', addressRegion: 'CA', postalCode: '94560' },
    openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'], opens: '11:00', closes: '22:00' }],
    hasMenu: { '@type': 'Menu', url: 'https://samplecafe.example/menu', hasMenuSection: [{ '@type': 'MenuSection', hasMenuItem: [{ '@type': 'MenuItem', name: 'Bolani', offers: { '@type': 'Offer', price: '15.99' } }] }] },
    potentialAction: { '@type': 'OrderAction', target: { '@type': 'EntryPoint', urlTemplate: 'https://order.example/samplecafe' } } };
  const html = `<html><head><title>Sample Cafe</title><script type="application/ld+json">${JSON.stringify(ld)}</script></head><body><p>menu kabob restaurant lunch dinner ${'word '.repeat(120)}</p></body></html>`;
  const r = analyze({ url: 'https://samplecafe.example/', status: 200, html, robots: null, llms: null, sitemap: true });
  const llms = buildFixes(r).find(f => f.id === 'llms').code;
  assert.ok(llms.includes('Daily 11:00–22:00'), llms);
  assert.ok(llms.includes('39941 Balentine Dr, Newark, CA 94560'));
  assert.ok(llms.includes('https://samplecafe.example/menu'));
  assert.ok(llms.includes('https://order.example/samplecafe'));
});

test('"$$" and rating-only Product do not count as prices; multi-location; og:image needed', () => {
  const graph = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Organization', name: 'Kabob Co' },
    { '@type': 'Product', name: 'site', aggregateRating: { '@type': 'AggregateRating', ratingValue: 4.6 } },
    { '@type': 'Restaurant', name: 'Kabob - A', telephone: '1', address: { '@type': 'PostalAddress', streetAddress: '1 A St' }, priceRange: '$$', openingHoursSpecification: [{ opens: '11:00', closes: '21:00', dayOfWeek: 'Monday' }] },
    { '@type': 'Restaurant', name: 'Kabob - B', telephone: '2', address: { '@type': 'PostalAddress', streetAddress: '2 B St' }, priceRange: '$$' } ] };
  const html = `<html><head><title>Kabob</title><meta property="og:title" content="K"><meta property="og:type" content="website"><meta property="og:url" content="x">
    <script type="application/ld+json">${JSON.stringify(graph)}</script></head><body><a href="/menu/">Menu</a><p>restaurant kabob lunch dinner ${'w '.repeat(120)}</p></body></html>`;
  const r = analyze({ url: 'https://k.example/', status: 200, html, robots: null, llms: 'x', sitemap: true });
  const get = id => r.checks.find(c => c.id === id);
  assert.equal(get('prices').status, 'warn', get('prices').detail);
  assert.match(get('schema_business').detail, /Restaurant data for 2 locations/);
  assert.equal(get('open_graph').status, 'warn');
  assert.ok(r.score < 100);
});

test('warnings: lorem ipsum, COVID notice and stale copyright are flagged', () => {
  const html = `<html><head><title>X</title></head><body><p>menu kabob restaurant lunch dinner</p><p>Lorem ipsum dolor sit amet. Lorem ipsum again.</p>
    <p>WE'RE BACK 100% open for indoor dining! Masks are still required until seated.</p><p>Copyright 2021 © X</p><p>${'w '.repeat(120)}</p></body></html>`;
  const r = analyze({ url: 'https://x.example/', status: 200, html, robots: null, llms: null, sitemap: false });
  assert.equal(r.warnings.length, 3, JSON.stringify(r.warnings));
  const clean = analyze({ url: 'https://p.example/', status: 200, html: fx('good-store.html'), robots: null, llms: null, sitemap: false });
  assert.equal(clean.warnings.length, 0);
});

// ---------- international ----------
const run = (html, url, extra = {}) => analyze({ url, status: 200, html, robots: null, llms: null, sitemap: false, ...extra });
const pad = 'wort '.repeat(120);

test('German restaurant: +49 phone, Straße address, € prices, German hours, country DE', () => {
  const html = `<html lang="de"><head><title>Kabul Grill Berlin</title></head><body><h1>Kabul Grill</h1>
    <p>Afghanisches Restaurant. Speisekarte, Mittagstisch und Lieferservice.</p>
    <p>Hauptstraße 12, 10115 Berlin · Tel: +49 30 1234567</p>
    <p>Öffnungszeiten: Montag–Samstag 11:00–22:00 Uhr</p><p>Qabuli Palau 14,90 € · Mantu 9,50 €</p><p>${pad}</p></body></html>`;
  const r = run(html, 'https://kabulgrill.de/');
  const get = id => r.checks.find(c => c.id === id);
  assert.equal(r.kind, 'restaurant');
  assert.equal(r.country, 'DE');
  assert.equal(get('hours').status, 'warn', get('hours').detail);
  assert.match(get('contact').detail, /\+49 30 1234567/);
  assert.match(get('contact').detail, /Hauptstraße 12/);
  assert.match(get('prices').detail, /14,90 €/);
  const ld = buildFixes(r).find(f => f.id === 'jsonld').code;
  assert.ok(ld.includes('"addressCountry": "DE"'), ld);
  assert.ok(!ld.includes('"addressCountry": "US"'));
});

test('French and UK sites: rue address, £ price, country from TLD', () => {
  const fr = run(`<html lang="fr"><body><p>Restaurant afghan. Carte, déjeuner, dîner, à emporter.</p><p>12 rue de la Paix, 75002 Paris</p><p>Tél : +33 1 42 68 53 00</p><p>Ouvert du lundi au samedi de 12h à 23h</p><p>Kabuli 16 €</p><p>${pad}</p></body></html>`, 'https://kaboul.fr/');
  assert.equal(fr.country, 'FR');
  assert.match(fr.checks.find(c => c.id === 'contact').detail, /12 rue de la Paix/);
  assert.equal(fr.checks.find(c => c.id === 'hours').status, 'warn');
  const uk = run(`<html><body><p>Afghan restaurant menu, takeaway, lunch and dinner.</p><p>10 Green Lanes, London N16 9AA</p><p>Kabuli Pulao £12.50</p><p>${pad}</p></body></html>`, 'https://kabul.co.uk/');
  assert.equal(uk.country, 'GB');
  assert.match(uk.checks.find(c => c.id === 'prices').detail, /£12\.50/);
});

test('Dari site in Kabul: Persian digits, +93 phone, Afghani prices, Dari hours and type', () => {
  const html = `<html lang="fa"><body dir="rtl"><h1>رستورانت بامیان</h1><p>منو: قابلی پلو، منتو، بولانی و کباب. غذا و چای تازه.</p>
    <p>آدرس: سرک دارالامان، ناحیهٔ ششم، کابل</p><p>تلفن: +۹۳ ۷۰۰ ۱۲۳ ۴۵۶</p>
    <p>ساعت کار: هر روز ۱۰ صبح تا ۱۰ شب</p><p>قابلی پلو ۳۵۰ افغانی · منتو ۲۰۰ افغانی</p><p>${'کلمه '.repeat(120)}</p></body></html>`;
  const r = run(html, 'https://bamyanrestaurant.af/', { lang: 'fa' });
  const get = id => r.checks.find(c => c.id === id);
  assert.equal(r.kind, 'restaurant');
  assert.equal(r.country, 'AF');
  assert.equal(get('hours').status, 'warn', get('hours').detail);
  assert.match(get('contact').detail, /\+93 700 123 456/);
  assert.match(get('contact').detail, /سرک دارالامان/);
  assert.match(get('prices').detail, /350 افغانی/);
  // report text in Dari
  assert.equal(get('hours').label, 'ساعت کار برای ماشین خواناست');
  assert.ok(/[\u0600-\u06FF]/.test(get('prices').detail));
  assert.ok(['آماده', 'نیمه آماده', 'آماده نیست'].includes(r.gradeText));
  const fx2 = buildFixes(r);
  assert.equal(fx2.find(f => f.id === 'jsonld').title, 'اطلاعات schema.org کسب‌وکار را اضافه کنید');
  assert.ok(fx2.find(f => f.id === 'jsonld').code.includes('"addressCountry": "AF"'));
});

test('US sites unchanged: US phone format, $ prices, US country', () => {
  const r = run(fx('poor-restaurant.html'), 'https://kabul.example/');
  assert.equal(r.country, 'US');
  assert.match(r.checks.find(c => c.id === 'contact').detail, /\(510\) 555-0142/);
  assert.match(r.checks.find(c => c.id === 'prices').detail, /\$18\.99/);
});

test('Canada and Australia: address, country, prices', () => {
  const ca = run(`<html><body><p>Afghan restaurant menu, lunch, dinner, takeout.</p><p>123 Dundas St W, Toronto, ON M5T 1G4</p><p>(416) 555-0199</p><p>Kabuli Palaw CA$18.99</p><p>${pad}</p></body></html>`, 'https://kabultoronto.com/');
  assert.equal(ca.country, 'CA');
  assert.match(ca.checks.find(c => c.id === 'contact').detail, /ON M5T 1G4/);
  assert.match(ca.checks.find(c => c.id === 'prices').detail, /CA\$18\.99/);
  const au = run(`<html><body><p>Afghan restaurant menu, lunch, dinner, takeaway.</p><p>45 Station St, Parramatta NSW 2150</p><p>Phone (02) 9876 5432</p><p>Mantu A$16</p><p>${pad}</p></body></html>`, 'https://kabulsydney.com/');
  assert.equal(au.country, 'AU');
  assert.match(au.checks.find(c => c.id === 'contact').detail, /\(02\) 9876 5432/);
  assert.match(au.checks.find(c => c.id === 'contact').detail, /NSW 2150/);
  assert.ok(buildFixes(au).find(f => f.id === 'jsonld').code.includes('"addressCountry": "AU"'));
});

test('a year is not a postcode; schema-only phone gets a clear message', () => {
  const r = run(`<html><body><p>Fried chicken restaurant menu lunch dinner.</p><p>Copyright 2026 Mary Brown's Inc.</p><p>2027 Planning update</p><p>${pad}</p></body></html>`, 'https://chicken.example/');
  assert.doesNotMatch(r.checks.find(c => c.id === 'contact').detail, /2026|2027/);
  const ld = { '@context': 'https://schema.org', '@type': 'Restaurant', name: 'X', telephone: '+61 2 9876 5432' };
  const r2 = run(`<html><head><script type="application/ld+json">${JSON.stringify(ld)}</script></head><body><p>menu restaurant lunch dinner ${pad}</p></body></html>`, 'https://x.example/');
  assert.match(r2.checks.find(c => c.id === 'contact').detail, /address is missing/);
});
