// Text detection that works for the US, Europe and Dari/Persian (Afghanistan, Iran) sites.

// Persian ۰-۹ and Arabic ٠-٩ digits → 0-9, so one set of patterns works everywhere.
export function normalizeDigits(s) {
  return s.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));
}

// ---------- prices ----------
const CUR_BEFORE = '(?:US\\$|CA\\$|C\\$|A\\$|AU\\$|\\$|€|£|CHF|Fr\\.|؋|AFN|EUR|GBP|USD|CAD|AUD)';
const CUR_AFTER = '(?:€|£|CHF|kr\\.?|zł|Kč|lei|Ft|؋|AFN|EUR|SEK|NOK|DKK|PLN|افغانی|افغانۍ|تومان|ریال)';
const NUM = '\\d{1,3}(?:[.,\\s]\\d{3})*(?:[.,]\\d{1,2})?|\\d{1,6}(?:[.,]\\d{1,2})?';
const PRICE_RE = new RegExp(`(?:${CUR_BEFORE}\\s?(?:${NUM})|(?:${NUM})\\s?${CUR_AFTER})(?![\\d])`, 'g');
export const findPrices = (text) => [...new Set((text.match(PRICE_RE) || []).map((p) => p.replace(/\s+/g, ' ').trim()))].slice(0, 10);

// ---------- phone ----------
const US_PHONE = /\(?\b\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/;
const INTL_PHONE = /(?:\+|\b00)\d{1,3}[\s.\-/]?(?:\(0\)\s?)?\(?\d{1,5}\)?(?:[\s.\-/]?\d{2,5}){1,4}/g;
const NATIONAL_PHONE = /(?:tel(?:efon|éfono|efono|ephone)?|phone|fon|tél|☎|📞|تلفن|تیلفون|شماره|موبایل)\.?\s*[:：]?\s*(0\d{1,4}[\s.\-/]?\d{2,8}(?:[\s.\-/]?\d{2,5}){0,3})/i;
const digitsOf = (s) => s.replace(/\D/g, '');
function formatUS(p) {
  const d = digitsOf(p).replace(/^1(?=\d{10}$)/, '');
  return d.length === 10 && !/[()\-.\s]/.test(p) ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : p;
}
export function findPhone(html, text) {
  const tel = html.match(/href=["']tel:([^"']+)["']/i);
  const telNum = tel ? decodeURIComponent(tel[1]).trim() : '';
  const intl = (text.match(INTL_PHONE) || []).find((p) => { const n = digitsOf(p).length; return n >= 8 && n <= 15; });
  if (intl) return intl.trim();
  const us = (text.match(US_PHONE) || [''])[0];
  if (us) return us.trim();
  const au = text.match(/\(0[2378]\)\s?\d{4}\s?\d{4}|\b04\d{2}\s?\d{3}\s?\d{3}\b/);
  if (au) return au[0].trim();
  const nat = text.match(NATIONAL_PHONE);
  if (nat && digitsOf(nat[1]).length >= 8) return nat[1].trim();
  return telNum ? formatUS(telNum) : '';
}

// ---------- address ----------
const US_STREET = '(?:St|Street|Ave|Avenue|Blvd|Boulevard|Rd|Road|Dr|Drive|Way|Ln|Lane|Ct|Court|Pkwy|Parkway|Hwy|Highway|Pl|Place|Plaza)';
let POSTCODE_CITY;
const ADDRESS_PATTERNS = [
  // Canada: "123 Main St, Toronto, ON M5V 2T6" / Australia: "12 George St, Sydney NSW 2000"
  new RegExp('\\b\\d{1,6}[A-Za-z]?\\s+(?:[A-Za-z0-9.\'-]+\\s){0,5}' + US_STREET + '\\b\\.?(?:\\s*(?:#|Unit|Suite|Ste\\.?|Shop)\\s*\\w+)?,?\\s*[A-Z][A-Za-z .,\'-]*?,?\\s+(?:(?:AB|BC|MB|NB|NL|NS|NT|NU|ON|PE|QC|SK|YT)\\s+[A-Z]\\d[A-Z]\\s?\\d[A-Z]\\d|(?:NSW|VIC|QLD|WA|SA|TAS|ACT|NT)\\s+\\d{4})\\b'),
  // US: "Fremont Blvd #18, Fremont, CA" / "39200 Fremont Blvd, Fremont, CA 94538"
  new RegExp('\\b(?:\\d{1,6}\\s+)?[A-Z][A-Za-z.\'-]*(?:\\s[A-Z][A-Za-z.\'-]*){0,3}\\s' + US_STREET + '\\b\\.?(?:\\s*(?:#|Ste\\.?|Suite|Unit)\\s*\\w+)?,\\s*[A-Z][A-Za-z ]+,\\s*[A-Z]{2}\\b(?:\\s+\\d{5})?'),
  new RegExp('\\b\\d{1,6}\\s+(?:[A-Za-z0-9.\'-]+\\s){0,5}' + US_STREET + '\\b\\.?', 'i'),
  // German / Dutch / Scandinavian: "Hauptstraße 12", "Kalverstraat 5", "Drottninggatan 10", "Am Markt 3, 10115 Berlin"
  /\b[A-ZÄÖÜÅ][\wäöüßåæø.-]*(?:straße|strasse|str\.|gasse|weg|platz|allee|ring|damm|ufer|straat|laan|plein|gracht|kade|gatan|vägen|gata|gade|vej|veien|gate)\s+\d{1,3}\s?[a-z]?\b(?!\d)(?:,?\s+\d{4,5}\s+[A-ZÄÖÜ][\wäöüß-]+)?/,
  // French: "12 rue de la Paix", "5, avenue Victor Hugo"
  /\b\d{1,4}(?:\s?(?:bis|ter))?,?\s+(?:rue|avenue|av\.|boulevard|bd|place|chemin|allée|quai|impasse|route)\s+[^\n,]{2,40}/i,
  // Spanish / Italian / Portuguese: "Calle Mayor 5", "Via Roma 10", "Rua Augusta 20"
  /\b(?:calle|c\/|avenida|avda\.|plaza|paseo|carrer|via|viale|piazza|corso|largo|rua|travessa)\s+[^\n,\d]{2,40}\s?,?\s?\d{1,4}/i,
  // UK postcode with the street before it: "10 Downing Street, London SW1A 2AA"
  /\b[^\n,]{3,50},\s*[A-Za-z ]{2,30}\s+[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/,
  // Postcode + city alone (EU): "10115 Berlin", "75001 Paris"
  (POSTCODE_CITY = /\b\d{4,5}\s+[A-ZÄÖÜÉ][a-zäöüßéèàç-]{2,}(?:\s[A-ZÄÖÜÉ][a-zäöüßéèàç-]+)?\b/),
  // Dari / Persian: "سرک ...", "ناحیه ...", "کوچه ...", "چهارراهی ..."
  /(?:سرک|جاده|ناحیه|ناحیهٔ|کوچه|چهارراهی|چهارراه|خیابان|بلوار|مارکیت|مارکت|شهرک)\s+[^\n،,.]{2,50}/,
];
export function findAddress(rawText) {
  // A copyright line ("© 2026 Roshan") looks like a postcode + city; drop it first.
  // "2026 Mary Brown's", "2027 Planning": a year is not a postcode.
  const YEAR_LIKE = /^(?:19|20)\d{2}\s/;
  const text = rawText.replace(/(?:©|\(c\)|copyright|all rights reserved)\s*(?:©\s*)?\d{4}(?:\s*[-–]\s*\d{4})?/gi, ' ');
  for (const re of ADDRESS_PATTERNS) {
    for (const m of text.matchAll(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'))) {
      if (re === POSTCODE_CITY && YEAR_LIKE.test(m[0])) continue;
      return m[0].replace(/\s+/g, ' ').trim().slice(0, 90);
    }
  }
  return '';
}

// ---------- hours ----------
const DAY_WORDS = [
  // English
  'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'mon', 'tue', 'tues', 'wed', 'thu', 'thur', 'thurs', 'fri', 'sat', 'sun', 'daily', 'everyday', 'every day',
  // German / Dutch / Swedish / Danish / Norwegian
  'montag', 'dienstag', 'mittwoch', 'donnerstag', 'freitag', 'samstag', 'sonntag', 'täglich', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag', 'zondag', 'dagelijks',
  'måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag', 'söndag', 'mandag', 'tirsdag', 'lørdag', 'søndag',
  // French / Spanish / Italian / Portuguese
  'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo',
  'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'segunda', 'terça', 'quarta', 'quinta', 'sexta',
  // Dari / Persian
  'شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'سه شنبه', 'چهارشنبه', 'پنجشنبه', 'پنج‌شنبه', 'جمعه', 'هر روز', 'همه روزه',
];
const HOURS_WORDS = /\b(?:hours|opening hours|open daily|öffnungszeiten|geöffnet|horaires|ouvert|horario|abierto|orari|aperto|openingstijden|öppettider|åbningstider|åpningstider)\b|ساعت کار|ساعات کار|اوقات کار|ساعات کاری|باز است/i;
const TIME_AMPM = /\b\d{1,2}(?::\d{2})?\s?(?:am|pm|a\.m\.|p\.m\.)/i;
const TIME_24 = /\b(?:[01]?\d|2[0-4])(?:[:.h]\d{2})?\s?(?:uhr|h)?\s?(?:-|–|—|bis|à|a|to|tot|till|alle|al|تا)\s?(?:[01]?\d|2[0-4])(?:[:.h]\d{2})?\s?(?:uhr|h)?/i;
const TIME_DARI = /\d{1,2}(?::\d{2})?\s?(?:صبح|چاشت|بعد از ظهر|عصر|شام|شب)/;
export function hasHours(text) {
  const lower = text.toLowerCase();
  const day = DAY_WORDS.some((d) => (/^[a-z]/.test(d) ? new RegExp(`\\b${d}\\b`, 'i').test(lower) : lower.includes(d)));
  const time = TIME_AMPM.test(text) || TIME_24.test(text) || TIME_DARI.test(text);
  return ((day || HOURS_WORDS.test(text)) && time) || /open\s*24\s*hours|24\/7|rund um die uhr|۲۴ ساعته|24 ساعته/i.test(text);
}

// ---------- business type ----------
export const KIND_WORDS = {
  restaurant: ['menu', 'restaurant', 'kabob', 'kebab', 'dine-in', 'dine in', 'takeout', 'take-out', 'catering', 'cuisine', 'appetizer', 'entree', 'order online', 'burrito', 'pizza', 'lunch', 'dinner', 'breakfast', 'coffee', 'cafe', 'café', 'espresso', 'latte', 'bakery', 'drinks', 'beverages', 'food',
    'speisekarte', 'gaststätte', 'mittagstisch', 'abendessen', 'lieferservice', 'carte', 'plats', 'déjeuner', 'dîner', 'à emporter', 'carta', 'comida', 'cena', 'para llevar', 'ristorante', 'pranzo', 'asporto', 'menukaart', 'afhalen', 'meny', 'lunch',
    'رستورانت', 'رستوران', 'منو', 'کباب', 'غذا', 'چای', 'نان', 'قابلی', 'منتو', 'بولانی', 'سفارش غذا'],
  service: ['solar', 'installation', 'installer', 'contractor', 'licensed', 'free quote', 'free estimate', 'get a quote', 'plumbing', 'plumber', 'electrician', 'roofing', 'hvac', 'remodel', 'repair services', 'service area', 'we serve', 'proudly serving', 'serving ', 'locksmith', 'lockout', 'rekey', 'key replacement', '24/7', 'emergency service', 'mobile service', 'towing', 'auto repair', 'cleaning service', 'pest control', 'landscaping', 'make appointment', 'book an appointment',
    'handwerker', 'installateur', 'elektriker', 'sanitär', 'schlüsseldienst', 'notdienst', 'kostenvoranschlag', 'angebot anfordern', 'plombier', 'électricien', 'serrurier', 'devis gratuit', 'fontanero', 'electricista', 'cerrajero', 'presupuesto', 'idraulico', 'elettricista', 'preventivo', 'loodgieter', 'offerte', 'rörmokare', 'elektriker',
    'خدمات', 'نصب', 'ترمیم', 'تعمیر', 'برق‌کار', 'نل‌دوان', 'سولر', 'قراردادی', 'نوبت بگیرید'],
  store: ['add to cart', 'shop now', 'in stock', 'our products', 'buy now', 'grocery', 'our store', 'store hours', 'free shipping', 'checkout',
    'warenkorb', 'in den warenkorb', 'jetzt kaufen', 'versandkostenfrei', 'ajouter au panier', 'panier', 'acheter', 'añadir al carrito', 'carrito', 'comprar', 'aggiungi al carrello', 'carrello', 'winkelwagen', 'in winkelwagen', 'varukorg', 'köp',
    'دکان', 'فروشگاه', 'خرید', 'سبد خرید', 'اجناس', 'سودا'],
};

// ---------- country ----------
const TLD = { de: 'DE', at: 'AT', ch: 'CH', fr: 'FR', be: 'BE', nl: 'NL', lu: 'LU', it: 'IT', es: 'ES', pt: 'PT', se: 'SE', no: 'NO', dk: 'DK', fi: 'FI', ie: 'IE', uk: 'GB', pl: 'PL', cz: 'CZ', gr: 'GR', af: 'AF', ir: 'IR', ca: 'CA', au: 'AU', nz: 'NZ', pk: 'PK', in: 'IN', tr: 'TR', ae: 'AE' };
const DIAL = { 49: 'DE', 43: 'AT', 41: 'CH', 33: 'FR', 32: 'BE', 31: 'NL', 352: 'LU', 39: 'IT', 34: 'ES', 351: 'PT', 46: 'SE', 47: 'NO', 45: 'DK', 358: 'FI', 353: 'IE', 44: 'GB', 48: 'PL', 420: 'CZ', 30: 'GR', 93: 'AF', 98: 'IR', 61: 'AU', 64: 'NZ', 92: 'PK', 91: 'IN', 90: 'TR', 971: 'AE' };
export function detectCountry({ url, lang, phone, address }) {
  const p = (phone || '').replace(/[\s().-]/g, '');
  const m = p.match(/^(?:\+|00)(\d{1,3})/);
  if (m) for (const len of [3, 2, 1]) { const code = DIAL[m[1].slice(0, len)]; if (code) return code; }
  let host = '';
  try { host = new URL(url).hostname; } catch {}
  const tld = host.split('.').pop();
  if (TLD[tld]) return TLD[tld];
  const region = (lang || '').split(/[-_]/)[1];
  if (region && /^[A-Za-z]{2}$/.test(region)) return region.toUpperCase();
  const ad = address || '';
  if (/\b(?:AB|BC|MB|NB|NL|NS|NT|NU|ON|PE|QC|SK|YT)\s+[A-Z]\d[A-Z]\s?\d[A-Z]\d\b/.test(ad)) return 'CA';
  if (/\b(?:NSW|VIC|QLD|WA|SA|TAS|ACT|NT)\s+\d{4}\b/.test(ad)) return 'AU';
  if (/^\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/.test((phone || '').trim())) return 'US';
  return '';
}
