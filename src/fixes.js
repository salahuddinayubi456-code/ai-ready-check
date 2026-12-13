// Turns a report into copy-paste fixes, prefilled with what we detected.
import { AI_BOTS } from './analyze.js';

function guessName(meta, url) {
  if (meta.og && meta.og['og:site_name']) return meta.og['og:site_name'];
  if (meta.title) return meta.title.split(/\s[|\-–—:]\s/)[0].trim();
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'Your Business'; }
}

export function buildFixes(report) {
  const { url, checks, kind, context } = report;
  const meta = context.meta || {};
  const sig = context.signals || {};
  const failing = new Set(checks.filter(c => c.status !== 'pass').map(c => c.id));
  if (failing.has('reachable') && checks.length === 1) return [];

  const name = guessName(meta, url);
  let origin = url;
  try { origin = new URL(url).origin; } catch {}
  const fixes = [];

  // 1. JSON-LD
  if (['schema_business', 'hours', 'contact', 'prices'].some(id => failing.has(id))) {
    const type = kind === 'restaurant' ? 'Restaurant' : kind === 'store' ? 'Store' : 'LocalBusiness';
    const ld = {
      '@context': 'https://schema.org',
      '@type': type,
      name,
      url: origin + '/',
      description: meta.description || `REPLACE: one sentence about ${name}`,
      telephone: sig.phone || '+1-510-000-0000',
      address: {
        '@type': 'PostalAddress',
        streetAddress: sig.address || 'REPLACE: 123 Main St',
        addressLocality: 'Fremont',
        addressRegion: 'CA',
        postalCode: '94538',
        addressCountry: 'US',
      },
      openingHoursSpecification: [
        { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '11:00', closes: '21:00' },
        { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Saturday', 'Sunday'], opens: '10:00', closes: '22:00' },
      ],
      priceRange: '$$',
    };
    if (meta.og && meta.og['og:image']) ld.image = meta.og['og:image'];
    if (kind === 'restaurant') {
      ld.servesCuisine = ['Afghan'];
      ld.hasMenu = {
        '@type': 'Menu',
        hasMenuSection: [{
          '@type': 'MenuSection', name: 'Main dishes',
          hasMenuItem: [
            { '@type': 'MenuItem', name: 'Kabuli Palaw', offers: { '@type': 'Offer', price: '18.99', priceCurrency: 'USD' } },
            { '@type': 'MenuItem', name: 'Chicken Kabob', offers: { '@type': 'Offer', price: '16.99', priceCurrency: 'USD' } },
          ],
        }],
      };
    } else {
      ld.makesOffer = [
        { '@type': 'Offer', price: '9.99', priceCurrency: 'USD', availability: 'https://schema.org/InStock', itemOffered: { '@type': 'Product', name: 'REPLACE: product name' } },
      ];
    }
    fixes.push({
      id: 'jsonld',
      title: 'Add schema.org business data',
      where: 'Paste inside <head> of your home page (WordPress: a "header scripts" plugin; Wix/Squarespace: Settings → Custom code → Head). Replace example values with your real ones.',
      lang: 'html',
      code: `<script type="application/ld+json">\n${JSON.stringify(ld, null, 2)}\n</script>`,
    });
  }

  // 2. llms.txt
  if (failing.has('llms_txt')) {
    fixes.push({
      id: 'llms',
      title: 'Create /llms.txt',
      where: `Save as a plain text file reachable at ${origin}/llms.txt`,
      lang: 'markdown',
      code: [
        `# ${name}`,
        '',
        `> ${meta.description || `REPLACE: one-sentence summary of ${name}.`}`,
        '',
        '## Basics',
        `- Type: ${kind === 'restaurant' ? 'Restaurant' : kind === 'store' ? 'Store' : 'Local business'}`,
        `- Address: ${sig.address || 'REPLACE: street, Fremont, CA'}`,
        `- Phone: ${sig.phone || 'REPLACE'}`,
        '- Hours: Mon–Fri 11:00–21:00; Sat–Sun 10:00–22:00 (REPLACE)',
        '- Ordering: REPLACE (pickup / delivery / online link)',
        '',
        `## ${kind === 'restaurant' ? 'Menu' : 'Products'}`,
        `- [${kind === 'restaurant' ? 'Full menu with prices' : 'All products with prices'}](${origin}/${kind === 'restaurant' ? 'menu' : 'products'})`,
        '',
        '## Contact',
        `- [Contact & directions](${origin}/contact)`,
      ].join('\n'),
    });
  }

  // 3. robots.txt
  if (failing.has('ai_bots')) {
    fixes.push({
      id: 'robots',
      title: 'Let AI agents in (robots.txt)',
      where: `Add to the top of ${origin}/robots.txt (and remove any "Disallow: /" lines for these bots).`,
      lang: 'text',
      code: AI_BOTS.map(b => `User-agent: ${b}\nAllow: /`).join('\n\n') + `\n\nSitemap: ${origin}/sitemap.xml`,
    });
  }

  // 4. meta
  if (failing.has('meta') || failing.has('open_graph')) {
    const desc = meta.description || `REPLACE: ${name} — what you sell, where, and why people come.`;
    fixes.push({
      id: 'meta',
      title: 'Title, description and Open Graph tags',
      where: 'Paste inside <head>.',
      lang: 'html',
      code: [
        meta.title ? null : `<title>${name} | REPLACE: city & what you sell</title>`,
        meta.description ? null : `<meta name="description" content="${desc}">`,
        `<meta property="og:site_name" content="${name}">`,
        `<meta property="og:title" content="${meta.title || name}">`,
        `<meta property="og:description" content="${desc}">`,
        `<meta property="og:url" content="${origin}/">`,
        `<meta property="og:type" content="website">`,
        `<meta property="og:image" content="${origin}/REPLACE-photo.jpg">`,
      ].filter(Boolean).join('\n'),
    });
  }

  // 5. readable
  if (failing.has('readable')) {
    fixes.push({
      id: 'readable',
      title: 'Put key info in plain HTML',
      where: 'Your site builds its content with JavaScript. Ask your web builder to turn on server-side rendering / pre-rendering, or at least add this block to the page HTML.',
      lang: 'html',
      code: `<section id="business-info">\n  <h2>${name}</h2>\n  <p>${sig.address || 'REPLACE: address'} · <a href="tel:${sig.phone || ''}">${sig.phone || 'REPLACE: phone'}</a></p>\n  <p>Hours: Mon–Fri 11am–9pm, Sat–Sun 10am–10pm</p>\n  <p><a href="/${kind === 'restaurant' ? 'menu' : 'products'}">${kind === 'restaurant' ? 'Menu & prices' : 'Products & prices'}</a></p>\n</section>`,
    });
  }

  // 6. sitemap
  if (failing.has('sitemap')) {
    fixes.push({
      id: 'sitemap',
      title: 'Add a sitemap',
      where: `Save as ${origin}/sitemap.xml (most site builders can generate this automatically — check settings first).`,
      lang: 'xml',
      code: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${origin}/</loc></url>\n  <url><loc>${origin}/${kind === 'restaurant' ? 'menu' : 'products'}</loc></url>\n  <url><loc>${origin}/contact</loc></url>\n</urlset>`,
    });
  }

  return fixes;
}
