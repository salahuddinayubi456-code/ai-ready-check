// Turns a report into copy-paste fixes.
// RULE: never invent business facts. Use only what we detected on the site;
// everything else is the literal marker REPLACE_ME so an owner can't paste wrong info by accident.
import { AI_BOTS } from './analyze.js';
import { fixText, pickLang } from './i18n.js';

export const R = 'REPLACE_ME';

function guessName(meta, biz, url) {
  if (biz && typeof biz.name === 'string' && biz.name.trim()) return biz.name.trim();
  if (meta.og && meta.og['og:site_name']) return meta.og['og:site_name'];
  if (meta.title) return meta.title.split(/\s[|\-–—:]\s/)[0].trim();
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return R; }
}

// Prefer a structured address already on the site; else the street line we spotted; else REPLACE_ME.
function buildAddress(biz, sig, country) {
  const a = biz && biz.address;
  if (a && typeof a === 'object' && !Array.isArray(a)) {
    return {
      '@type': 'PostalAddress',
      streetAddress: a.streetAddress || R,
      addressLocality: a.addressLocality || R,
      addressRegion: a.addressRegion || R,
      postalCode: a.postalCode || R,
      addressCountry: a.addressCountry || country || R,
    };
  }
  return {
    '@type': 'PostalAddress',
    streetAddress: (typeof a === 'string' && a) || sig.address || R,
    addressLocality: R,
    addressRegion: R,
    postalCode: R,
    addressCountry: country || R,
  };
}

// Turn schema.org opening hours into "Mon–Sun 11:00–22:00" style text.
const DAY = { Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun' };
function hoursText(biz) {
  if (!biz) return '';
  if (typeof biz.openingHours === 'string') return biz.openingHours;
  if (Array.isArray(biz.openingHours)) return biz.openingHours.join('; ');
  const spec = [].concat(biz.openingHoursSpecification || []).filter(x => x && x.opens && x.closes);
  return spec.map(x => {
    const days = [].concat(x.dayOfWeek || []).map(d => DAY[String(d).replace(/^https?:\/\/schema\.org\//, '')] || d);
    const d = days.length === 7 ? 'Daily' : days.length > 2 ? `${days[0]}–${days[days.length - 1]}` : days.join(', ');
    return `${d} ${x.opens}–${x.closes}`;
  }).join('; ');
}
function addrText(biz) {
  const a = biz && biz.address;
  if (!a) return '';
  if (typeof a === 'string') return a;
  return [a.streetAddress, a.addressLocality, [a.addressRegion, a.postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', ');
}
const urlOf = (v) => typeof v === 'string' ? v : v && (v.url || v['@id'] || (v.target && urlOf(v.target)) || (v.urlTemplate)) || '';

export function buildFixes(report) {
  const { url, checks, kind, context } = report;
  if (!context || report.notFound) return [];
  const meta = context.meta || {};
  const sig = context.signals || {};
  const biz = context.biz || null;
  const lang = pickLang(report.lang);
  const country = context.country || '';
  const failing = new Set(checks.filter(c => c.status !== 'pass').map(c => c.id));

  const name = guessName(meta, biz, url);
  let origin = url;
  try { origin = new URL(url).origin; } catch {}
  const phone = (biz && typeof biz.telephone === 'string' && biz.telephone) || sig.phone || R;
  const fixes = [];

  // 1. JSON-LD
  if (['schema_business', 'hours', 'contact', 'prices', 'services', 'service_area'].some(id => failing.has(id))) {
    const existingType = biz && [].concat(biz['@type'] || [])[0];
    const type = kind === 'restaurant' ? 'Restaurant' : kind === 'store' ? 'Store' :
      kind === 'service' ? (existingType && existingType !== 'Organization' ? existingType : 'HomeAndConstructionBusiness') : 'LocalBusiness';
    const ld = {
      '@context': 'https://schema.org',
      '@type': type,
      name,
      url: origin + '/',
      description: meta.description || R,
      telephone: phone,
      address: buildAddress(biz, sig, context.country),
      openingHoursSpecification: [
        { '@type': 'OpeningHoursSpecification', dayOfWeek: [R], opens: R, closes: R },
      ],
      priceRange: (biz && biz.priceRange) || R,
    };
    if (meta.og && meta.og['og:image']) ld.image = meta.og['og:image'];
    if (kind === 'service') {
      delete ld.priceRange;
      ld.areaServed = (biz && biz.areaServed) || [R + ' (city 1)', R + ' (city 2)'];
      ld.makesOffer = [
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: R + ' (service 1, e.g. installation)', description: R } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: R + ' (service 2)', description: R } },
      ];
    }
    if (kind === 'restaurant') {
      ld.servesCuisine = (biz && biz.servesCuisine) || R;
      ld.hasMenu = (biz && typeof biz.hasMenu === 'string' && biz.hasMenu) || R;
    }
    fixes.push({
      id: 'jsonld',
      title: fixText(lang, 'jsonld_title'),
      where: fixText(lang, 'jsonld_where', { kind }),
      lang: 'html',
      code: `<script type="application/ld+json">\n${JSON.stringify(ld, null, 2)}\n</script>`,
    });
  }

  // 2. llms.txt
  if (failing.has('llms_txt')) {
    const menuUrl = biz ? urlOf(biz.hasMenu) || urlOf(biz.menu) : '';
    const order = biz && [].concat(biz.potentialAction || []).find(a => a && /Order/i.test([].concat(a['@type']).join('')));
    const orderUrl = order ? urlOf(order.target) : '';
    fixes.push({
      id: 'llms',
      title: fixText(lang, 'llms_title'),
      where: fixText(lang, 'llms_where', { origin }),
      lang: 'markdown',
      code: [
        `# ${name}`,
        '',
        `> ${meta.description || `${R} (one-sentence summary of the business)`}`,
        '',
        '## Basics',
        `- Type: ${kind === 'restaurant' ? 'Restaurant' : kind === 'store' ? 'Store' : R}`,
        `- Address: ${addrText(biz) || sig.address || R}`,
        `- Phone: ${phone}`,
        `- Hours: ${hoursText(biz) || R}`,
        ...(kind === 'service' ? [
          `- Service area: ${R} (cities you work in)`,
          `- License: ${R} (license number, if you have one)`,
          `- How to get a quote: ${R}`,
          '',
          '## Services',
          `- ${R} (service 1): ${R} (one-line description)`,
          `- ${R} (service 2): ${R}`,
        ] : [
          `- Ordering / delivery: ${orderUrl || R}`,
          '',
          `## ${kind === 'restaurant' ? 'Menu' : 'Products'}`,
          menuUrl ? `- [${kind === 'restaurant' ? 'Menu with prices' : 'Products with prices'}](${menuUrl})` : `- ${R} (link to your ${kind === 'restaurant' ? 'menu' : 'products'} page with prices)`,
        ]),
        '',
        '## Contact',
        `- ${R} (link to your contact or directions page)`,
      ].join('\n'),
    });
  }

  // 3. robots.txt
  if (failing.has('ai_bots')) {
    fixes.push({
      id: 'robots',
      title: fixText(lang, 'robots_title'),
      where: fixText(lang, 'robots_where', { origin }),
      lang: 'text',
      code: AI_BOTS.map(b => `User-agent: ${b}\nAllow: /`).join('\n\n'),
    });
  }

  // 4. meta
  if (failing.has('meta') || failing.has('open_graph')) {
    const desc = meta.description || R;
    fixes.push({
      id: 'meta',
      title: fixText(lang, 'meta_title'),
      where: fixText(lang, 'meta_where'),
      lang: 'html',
      code: [
        meta.title ? null : `<title>${name} | ${R}</title>`,
        meta.description ? null : `<meta name="description" content="${R}">`,
        `<meta property="og:site_name" content="${name}">`,
        `<meta property="og:title" content="${meta.title || name}">`,
        `<meta property="og:description" content="${desc}">`,
        `<meta property="og:url" content="${origin}/">`,
        `<meta property="og:type" content="website">`,
        `<meta property="og:image" content="${(meta.og && meta.og['og:image']) || R}">`,
      ].filter(Boolean).join('\n'),
    });
  }

  // 5. readable
  if (failing.has('readable')) {
    fixes.push({
      id: 'readable',
      title: fixText(lang, 'readable_title'),
      where: fixText(lang, 'readable_where'),
      lang: 'html',
      code: `<section id="business-info">\n  <h2>${name}</h2>\n  <p>${sig.address || R} · <a href="tel:${phone === R ? '' : phone}">${phone}</a></p>\n  <p>Hours: ${R}</p>\n  <p><a href="${R}">${kind === 'restaurant' ? 'Menu & prices' : kind === 'service' ? 'Our services & service area' : 'Products & prices'}</a></p>\n</section>`,
    });
  }

  // 6. sitemap
  if (failing.has('sitemap')) {
    fixes.push({
      id: 'sitemap',
      title: fixText(lang, 'sitemap_title'),
      where: fixText(lang, 'sitemap_where', { origin }),
      lang: 'xml',
      code: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${origin}/</loc></url>\n  <url><loc>${R}</loc></url>\n</urlset>`,
    });
  }

  return fixes;
}
