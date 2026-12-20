// All report text in English and Dari. Keys are stable; the analyzer only passes keys + params.
// Dari uses Afghan usage (e.g. «رستورانت», «دکان», «ساعت کار»).

const faNum = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);

export const LANGS = ['en', 'fa'];
export const pickLang = (v) => (v === 'fa' || v === 'prs' || v === 'dari' ? 'fa' : 'en');

const KIND = {
  en: { restaurant: 'Restaurant', store: 'Store', service: 'local service business', business: 'local business' },
  fa: { restaurant: 'رستورانت', store: 'دکان', service: 'کسب‌وکار خدماتی', business: 'کسب‌وکار محلی' },
};

export const LABEL = {
  en: {
    reachable: 'Site loads over HTTPS',
    ai_bots: 'AI agents are allowed in',
    readable: 'Content readable without JavaScript',
    schema_business: 'Business described with schema.org',
    hours: 'Opening hours are machine-readable',
    contact: 'Address and phone are machine-readable',
    prices_restaurant: 'Menu and prices are readable',
    prices: 'Products and prices are readable',
    services: 'Services are listed',
    service_area: 'Service area is clear',
    llms_txt: 'llms.txt file',
    sitemap: 'Sitemap',
    meta: 'Title and description',
    open_graph: 'Open Graph tags',
  },
  fa: {
    reachable: 'سایت با HTTPS باز می‌شود',
    ai_bots: 'ربات‌های هوش مصنوعی اجازهٔ ورود دارند',
    readable: 'متن سایت بدون JavaScript خوانده می‌شود',
    schema_business: 'معرفی کسب‌وکار با schema.org',
    hours: 'ساعت کار برای ماشین خواناست',
    contact: 'آدرس و تلفن برای ماشین خواناست',
    prices_restaurant: 'منو و قیمت‌ها خوانا است',
    prices: 'اجناس و قیمت‌ها خوانا است',
    services: 'خدمات لیست شده است',
    service_area: 'منطقهٔ کار روشن است',
    llms_txt: 'فایل llms.txt',
    sitemap: 'نقشهٔ سایت (Sitemap)',
    meta: 'عنوان و توضیح سایت',
    open_graph: 'تگ‌های Open Graph',
  },
};

export const WHY = {
  en: {
    reachable: 'Agents skip or distrust sites that fail to load or are not secure.',
    ai_bots: 'robots.txt tells bots like ChatGPT, Claude and Perplexity whether they may read your site.',
    readable: 'Many AI agents read only the raw HTML. If your menu or products appear only after JavaScript runs, they see an empty page.',
    schema_business: 'schema.org JSON-LD is the standard "label" that tells machines exactly what your business is, where it is, and what it sells.',
    hours: 'When someone asks an AI "is it open now?", the agent needs hours it can parse.',
    contact: 'Agents booking, ordering or giving directions need your exact address and phone.',
    prices: 'Shopping agents compare prices. If they cannot find yours, they recommend a competitor.',
    services: 'When someone asks an AI "who installs solar panels near me?", it needs to see exactly which services you offer.',
    service_area: "AI agents match businesses to the customer's city. If your cities are not listed, you will not be recommended there.",
    llms_txt: 'llms.txt is a short plain-text summary of your business written for AI models — a new, growing standard.',
    sitemap: 'A sitemap lists every page so agents do not miss your menu or product pages.',
    meta: 'The title and description are the first summary any agent reads.',
    open_graph: 'Open Graph tags give a clean name, image and summary when your link is shared or previewed.',
  },
  fa: {
    reachable: 'ربات‌ها سایتی را که باز نشود یا امن نباشد، کنار می‌گذارند یا به آن اعتماد نمی‌کنند.',
    ai_bots: 'فایل robots.txt به ربات‌هایی مثل ChatGPT، Claude و Perplexity می‌گوید که اجازهٔ خواندن سایت را دارند یا نه.',
    readable: 'بسیاری از ربات‌های هوش مصنوعی فقط HTML خام را می‌خوانند. اگر منو یا اجناس شما بعد از اجرای JavaScript نشان داده شود، آن‌ها صفحهٔ خالی می‌بینند.',
    schema_business: 'schema.org یک «برچسب» استاندارد است که به ماشین‌ها دقیق می‌گوید کسب‌وکار شما چیست، کجاست و چه می‌فروشد.',
    hours: 'وقتی کسی از هوش مصنوعی می‌پرسد «الان باز است؟»، ربات باید ساعت کار را به شکلی بخواند که بفهمد.',
    contact: 'ربات‌هایی که سفارش می‌گیرند، وقت می‌گیرند یا راه را نشان می‌دهند، آدرس و تلفن دقیق شما را لازم دارند.',
    prices: 'ربات‌های خرید قیمت‌ها را مقایسه می‌کنند. اگر قیمت شما را پیدا نکنند، رقیب شما را معرفی می‌کنند.',
    services: 'وقتی کسی از هوش مصنوعی می‌پرسد «کی نزدیک من پنل سولر نصب می‌کند؟»، ربات باید دقیق ببیند شما چه خدماتی دارید.',
    service_area: 'ربات‌ها کسب‌وکار را با شهر مشتری مقایسه می‌کنند. اگر شهرهای کار شما نوشته نشده باشد، در آن شهرها معرفی نمی‌شوید.',
    llms_txt: 'llms.txt یک خلاصهٔ کوتاه و ساده از کسب‌وکار شما برای مدل‌های هوش مصنوعی است؛ یک استاندارد نو که زود رایج می‌شود.',
    sitemap: 'نقشهٔ سایت همهٔ صفحه‌ها را لیست می‌کند تا ربات‌ها صفحهٔ منو یا اجناس را از دست ندهند.',
    meta: 'عنوان و توضیح سایت اولین خلاصه‌ای است که هر ربات می‌خواند.',
    open_graph: 'تگ‌های Open Graph وقتی لینک شما شریک ساخته می‌شود، نام، عکس و خلاصهٔ درست نشان می‌دهند.',
  },
};

// Details: functions of params. Each analyzer call picks a key.
export const DETAIL = {
  en: {
    https_ok: () => 'The page loads and uses HTTPS.',
    https_no: () => 'The page loads, but not over HTTPS.',
    bots_blocked: (p) => `robots.txt blocks: ${p.bots}.`,
    bots_ok: () => 'robots.txt lets AI agents read the site.',
    bots_none: () => 'No robots.txt — agents are allowed by default.',
    words: (p) => `About ${p.n} words of text are in the page HTML.` + (p.n < 30 ? ' The site likely builds its content with JavaScript, which many agents do not run.' : ''),
    biz_org: (p) => `Only a generic "Organization" is described — it doesn't say this is a ${KIND.en[p.kind]}, or give its address and hours.`,
    biz_found: (p) => `Found ${p.types} data${p.locations > 1 ? ` for ${p.locations} locations` : ''}.`,
    biz_micro: (p) => `Only microdata found (${p.types}). JSON-LD is preferred.`,
    biz_other: (p) => `Found schema.org data (${p.types}), but nothing that says what kind of business this is.`,
    biz_none: () => 'No schema.org business data found.',
    bad_json: () => ' A JSON-LD block has invalid JSON.',
    hours_schema: () => 'Opening hours are in structured data.',
    hours_text: () => 'Hours appear as text, but not in structured data.',
    hours_none: () => 'No opening hours found.',
    contact_schema: () => 'Address and phone are in structured data.',
    contact_text: (p) => `Found ${[p.phone && `phone ${p.phone}`, p.address && `address "${p.address}"`].filter(Boolean).join(' and ')} in text, but not fully in structured data.`,
    contact_none: () => 'No address or phone number found.',
    contact_partial: (p) => p.has === 'address' ? 'The address is in structured data, but the phone number is missing. Add it.' : 'The phone number is in structured data, but the address is missing. Add it.',
    svc_schema: () => 'Services are in structured data.',
    svc_text: () => 'Services are described in text, but not in structured data.',
    svc_none: () => 'No list of services found.',
    area_schema: () => 'Service area is in structured data.',
    area_text: () => 'Service area is mentioned in text, but not in structured data.',
    area_none: () => 'No service area (cities you work in) found.',
    price_schema: () => 'Products/menu with prices are in structured data.',
    price_text: (p) => `Prices appear in text (${p.prices}), but not in structured data.`,
    price_noprice: () => 'Products/menu found in structured data, but no prices.',
    price_menulink: (p) => `There is a ${p.kind === 'restaurant' ? 'menu' : 'products'} page, but no prices in this page or its structured data ("$$" is not a price).`,
    price_none: () => 'No prices found in the page HTML.',
    llms_ok: (p) => `llms.txt found (${p.n} characters).`,
    llms_none: () => 'No /llms.txt file.',
    sitemap_ok: () => 'A sitemap was found.',
    sitemap_none: () => 'No sitemap.xml found.',
    meta: (p) => `Title: ${p.title ? `"${p.title}"` : 'missing'}. Description: ${p.desc ? 'present' : 'missing'}.`,
    og: (p) => `Found ${p.keys}.` + (p.image ? '' : ' Missing og:image (the photo shown when your link is shared).'),
    og_none: () => 'No Open Graph tags.',
  },
  fa: {
    https_ok: () => 'صفحه باز می‌شود و HTTPS دارد.',
    https_no: () => 'صفحه باز می‌شود، ولی HTTPS ندارد.',
    bots_blocked: (p) => `robots.txt این ربات‌ها را بسته است: ${p.bots}.`,
    bots_ok: () => 'robots.txt به ربات‌های هوش مصنوعی اجازهٔ خواندن می‌دهد.',
    bots_none: () => 'فایل robots.txt نیست؛ پس ربات‌ها به طور عادی اجازه دارند.',
    words: (p) => `حدود ${faNum(p.n)} کلمه متن در HTML صفحه است.` + (p.n < 30 ? ' احتمالاً سایت متن خود را با JavaScript می‌سازد که بسیاری از ربات‌ها اجرا نمی‌کنند.' : ''),
    biz_org: (p) => `فقط یک «Organization» عمومی نوشته شده؛ نگفته که این ${KIND.fa[p.kind]} است و آدرس و ساعت کار را هم نداده.`,
    biz_found: (p) => `اطلاعات ${p.types} پیدا شد${p.locations > 1 ? ` (برای ${faNum(p.locations)} شعبه)` : ''}.`,
    biz_micro: (p) => `فقط microdata پیدا شد (${p.types}). JSON-LD بهتر است.`,
    biz_other: (p) => `اطلاعات schema.org پیدا شد (${p.types})، ولی نگفته که این چه نوع کسب‌وکار است.`,
    biz_none: () => 'هیچ اطلاعات schema.org دربارهٔ کسب‌وکار پیدا نشد.',
    bad_json: () => ' یک بخش JSON-LD خراب است.',
    hours_schema: () => 'ساعت کار در اطلاعات ساختاریافته هست.',
    hours_text: () => 'ساعت کار به شکل متن هست، ولی در اطلاعات ساختاریافته نیست.',
    hours_none: () => 'ساعت کار پیدا نشد.',
    contact_schema: () => 'آدرس و تلفن در اطلاعات ساختاریافته هست.',
    contact_text: (p) => `${[p.phone && `تلفن ${p.phone}`, p.address && `آدرس «${p.address}»`].filter(Boolean).join(' و ')} در متن پیدا شد، ولی کامل در اطلاعات ساختاریافته نیست.`,
    contact_none: () => 'آدرس یا شمارهٔ تلفن پیدا نشد.',
    contact_partial: (p) => p.has === 'address' ? 'آدرس در اطلاعات ساختاریافته هست، ولی شمارهٔ تلفن نیست. آن را اضافه کنید.' : 'شمارهٔ تلفن در اطلاعات ساختاریافته هست، ولی آدرس نیست. آن را اضافه کنید.',
    svc_schema: () => 'خدمات در اطلاعات ساختاریافته هست.',
    svc_text: () => 'خدمات در متن نوشته شده، ولی در اطلاعات ساختاریافته نیست.',
    svc_none: () => 'لیست خدمات پیدا نشد.',
    area_schema: () => 'منطقهٔ کار در اطلاعات ساختاریافته هست.',
    area_text: () => 'منطقهٔ کار در متن آمده، ولی در اطلاعات ساختاریافته نیست.',
    area_none: () => 'منطقهٔ کار (شهرهایی که در آن کار می‌کنید) پیدا نشد.',
    price_schema: () => 'منو یا اجناس با قیمت در اطلاعات ساختاریافته هست.',
    price_text: (p) => `قیمت‌ها در متن هست (${p.prices})، ولی در اطلاعات ساختاریافته نیست.`,
    price_noprice: () => 'منو یا اجناس در اطلاعات ساختاریافته هست، ولی قیمت ندارد.',
    price_menulink: (p) => `صفحهٔ ${p.kind === 'restaurant' ? 'منو' : 'اجناس'} هست، ولی در این صفحه یا اطلاعات آن قیمت نیست («$$» قیمت حساب نمی‌شود).`,
    price_none: () => 'در HTML صفحه هیچ قیمتی پیدا نشد.',
    llms_ok: (p) => `llms.txt پیدا شد (${faNum(p.n)} حرف).`,
    llms_none: () => 'فایل /llms.txt نیست.',
    sitemap_ok: () => 'نقشهٔ سایت پیدا شد.',
    sitemap_none: () => 'فایل sitemap.xml پیدا نشد.',
    meta: (p) => `عنوان: ${p.title ? `«${p.title}»` : 'نیست'}. توضیح: ${p.desc ? 'هست' : 'نیست'}.`,
    og: (p) => `پیدا شد: ${p.keys}.` + (p.image ? '' : ' og:image نیست (عکسی که وقت شریک ساختن لینک نشان داده می‌شود).'),
    og_none: () => 'تگ Open Graph نیست.',
  },
};

export const GRADE = {
  en: { Ready: 'Ready', 'Partly ready': 'Partly ready', 'Not ready': 'Not ready' },
  fa: { Ready: 'آماده', 'Partly ready': 'نیمه آماده', 'Not ready': 'آماده نیست' },
};

export const WARN = {
  en: {
    lorem: (p) => `Leftover template text: "Lorem ipsum" appears ${p.n} time${p.n > 1 ? 's' : ''}. Replace it with real content — AI agents may repeat it or treat the site as unfinished.`,
    covid: () => 'Outdated notice: the page still mentions COVID rules (masks, capacity, indoor dining). AI agents may tell customers this is current — remove it.',
    copyright: (p) => `The copyright year is ${p.year}, which makes the site look unmaintained. Update it.`,
  },
  fa: {
    lorem: (p) => `متن نمونهٔ قالب مانده است: «Lorem ipsum» ${faNum(p.n)} بار آمده. آن را با متن واقعی عوض کنید؛ ممکن است ربات‌ها آن را تکرار کنند یا سایت را نیمه‌کاره بدانند.`,
    covid: () => 'اعلان کهنه: صفحه هنوز قوانین کووید (ماسک، ظرفیت، نشستن داخل) را می‌گوید. ممکن است ربات‌ها به مشتری بگویند که هنوز جاری است؛ آن را پاک کنید.',
    copyright: (p) => `سال کاپی‌رایت ${faNum(p.year)} است؛ سایت را رها‌شده نشان می‌دهد. آن را تازه کنید.`,
  },
};

export const ERR = {
  en: {
    empty: 'Please enter a website address.',
    bad: 'That does not look like a website address.',
    proto: 'Only http and https addresses work.',
    private: 'That address is not a public website.',
    timeout: 'The site took too long to answer (over 10 seconds). Try again — and if it keeps happening, AI agents are probably giving up on it too.',
    notfound: (p) => `Site not found. Check the address "${p.host}" and try again.`,
    parked: (p) => `"${p.host}" is a parked domain — it shows a placeholder or "for sale" page, not a business website. AI agents will find nothing here. If this is your domain, renew it or point it to your real site.`,
    e429: 'This website\'s host refused our automated check right now (error 429, "too many requests"). Some restaurant-website platforms limit automated visitors, which can also slow down AI agents. Try again in a minute; if it keeps happening, ask your website provider whether AI bots (GPTBot, ClaudeBot, PerplexityBot) are allowed.',
    e403: 'This website blocked our check (error 403). Sites that block automated visitors often block AI shopping agents too — ask whoever runs the site to allow AI bots (GPTBot, ClaudeBot, PerplexityBot) in their bot protection settings.',
    e52x: (p) => `The website's server returned an error to our check (HTTP ${p.status}). It may still open in your browser, but automated visitors — including AI agents — got an error. Try again in a minute; if it repeats, ask your web host to check their firewall / bot settings.`,
    e404: 'That page does not exist (error 404). Check the address and try again.',
    eother: (p) => `The site answered with an error (HTTP ${p.status}). Check the address, or try again later.`,
  },
  fa: {
    empty: 'لطفاً آدرس یک سایت را بنویسید.',
    bad: 'این آدرس سایت به نظر نمی‌رسد.',
    proto: 'فقط آدرس‌های http و https کار می‌کند.',
    private: 'این آدرس یک سایت عمومی نیست.',
    timeout: 'سایت خیلی دیر جواب داد (بیشتر از ۱۰ ثانیه). دوباره امتحان کنید؛ اگر باز هم شد، احتمالاً ربات‌های هوش مصنوعی هم از آن صرف نظر می‌کنند.',
    notfound: (p) => `سایت پیدا نشد. آدرس «${p.host}» را چک کنید و دوباره امتحان کنید.`,
    parked: (p) => `«${p.host}» یک دامنهٔ پارک‌شده است؛ به جای سایت کسب‌وکار یک صفحهٔ موقت یا «برای فروش» نشان می‌دهد. ربات‌ها این‌جا چیزی پیدا نمی‌کنند. اگر این دامنهٔ شماست، آن را تمدید کنید یا به سایت اصلی وصل کنید.`,
    e429: 'میزبان این سایت فعلاً بررسی خودکار ما را رد کرد (خطای 429، «درخواست زیاد»). بعضی پلتفرم‌های سایت رستورانت بازدیدکننده‌های خودکار را محدود می‌کنند که ممکن است ربات‌های هوش مصنوعی را هم کند کند. یک دقیقه بعد دوباره امتحان کنید؛ اگر تکرار شد، از شرکت سایت خود بپرسید که ربات‌های هوش مصنوعی (GPTBot، ClaudeBot، PerplexityBot) اجازه دارند یا نه.',
    e403: 'این سایت بررسی ما را بست (خطای 403). سایت‌هایی که بازدیدکنندهٔ خودکار را می‌بندند، اغلب ربات‌های خرید هوش مصنوعی را هم می‌بندند. از کسی که سایت را اداره می‌کند بخواهید ربات‌های هوش مصنوعی (GPTBot، ClaudeBot، PerplexityBot) را اجازه بدهد.',
    e52x: (p) => `سرور سایت به بررسی ما خطا داد (HTTP ${p.status}). شاید در مرورگر شما باز شود، ولی بازدیدکننده‌های خودکار، از جمله ربات‌های هوش مصنوعی، خطا گرفتند. یک دقیقه بعد دوباره امتحان کنید؛ اگر تکرار شد، از میزبان سایت بخواهید تنظیمات فایروال و ربات را چک کند.`,
    e404: 'این صفحه وجود ندارد (خطای 404). آدرس را چک کنید و دوباره امتحان کنید.',
    eother: (p) => `سایت با خطا جواب داد (HTTP ${p.status}). آدرس را چک کنید یا بعداً امتحان کنید.`,
  },
};

export function errText(lang, key, params = {}) {
  const v = ERR[lang][key] ?? ERR.en[key];
  return typeof v === 'function' ? v(params) : v;
}

// Fix titles and "where to paste" text.
export const FIX = {
  en: {
    jsonld_title: 'Add schema.org business data',
    jsonld_where: (p) => 'Paste inside <head> of your home page (WordPress: a "header scripts" plugin; Wix/Squarespace: Settings → Custom code → Head). Opening hours use 24-hour time, e.g. "Monday", "11:00", "21:00" — add one block per group of days.' +
      (p.kind === 'restaurant' ? ' hasMenu is the link to your menu page.' : '') +
      (p.kind === 'service' ? ' List every city you work in under areaServed and every service under makesOffer. "@type" can be Electrician, Plumber, RoofingContractor, HVACBusiness or GeneralContractor if one fits better.' : ''),
    llms_title: 'Create /llms.txt',
    llms_where: (p) => `Save as a plain text file reachable at ${p.origin}/llms.txt`,
    robots_title: 'Let AI agents in (robots.txt)',
    robots_where: (p) => `Add to the top of ${p.origin}/robots.txt (and remove any "Disallow: /" lines for these bots).`,
    meta_title: 'Title, description and Open Graph tags',
    meta_where: () => 'Paste inside <head>.',
    readable_title: 'Put key info in plain HTML',
    readable_where: () => 'Your site builds its content with JavaScript. Ask your web builder to turn on server-side rendering / pre-rendering, or at least add this block to the page HTML.',
    sitemap_title: 'Add a sitemap',
    sitemap_where: (p) => `Most site builders (WordPress, Wix, Squarespace, Shopify) make this automatically — check settings first. Otherwise save as ${p.origin}/sitemap.xml and list each real page.`,
  },
  fa: {
    jsonld_title: 'اطلاعات schema.org کسب‌وکار را اضافه کنید',
    jsonld_where: (p) => 'این کد را داخل <head> صفحهٔ اول سایت بگذارید (در WordPress با یک افزونهٔ «header scripts»؛ در Wix یا Squarespace از Settings → Custom code → Head). ساعت کار به شکل ۲۴ ساعته نوشته می‌شود، مثلاً "Monday"، "11:00"، "21:00"؛ برای هر گروه روزها یک بخش جدا بنویسید. اسم روزها و کلیدها انگلیسی بماند.' +
      (p.kind === 'restaurant' ? ' hasMenu لینک صفحهٔ منوی شماست.' : '') +
      (p.kind === 'service' ? ' همهٔ شهرهای کارتان را زیر areaServed و همهٔ خدمات را زیر makesOffer بنویسید.' : ''),
    llms_title: 'فایل /llms.txt بسازید',
    llms_where: (p) => `این را به شکل یک فایل متنی ساده ذخیره کنید تا در ${p.origin}/llms.txt باز شود. می‌توانید متن را دری یا انگلیسی بنویسید.`,
    robots_title: 'به ربات‌های هوش مصنوعی اجازه بدهید (robots.txt)',
    robots_where: (p) => `این را بالای ${p.origin}/robots.txt اضافه کنید (و هر خط «Disallow: /» برای این ربات‌ها را پاک کنید).`,
    meta_title: 'عنوان، توضیح و تگ‌های Open Graph',
    meta_where: () => 'داخل <head> بگذارید.',
    readable_title: 'اطلاعات مهم را در HTML ساده بگذارید',
    readable_where: () => 'سایت شما متن خود را با JavaScript می‌سازد. از سازندهٔ سایت بخواهید server-side rendering یا pre-rendering را روشن کند، یا دست‌کم این بخش را در HTML صفحه بگذارد.',
    sitemap_title: 'نقشهٔ سایت اضافه کنید',
    sitemap_where: (p) => `بیشتر سایت‌سازها (WordPress، Wix، Squarespace، Shopify) این را خودکار می‌سازند؛ اول تنظیمات را ببینید. در غیر آن، این را در ${p.origin}/sitemap.xml ذخیره کنید و هر صفحهٔ واقعی را بنویسید.`,
  },
};
export const fixText = (lang, key, p = {}) => { const v = FIX[lang][key] ?? FIX.en[key]; return typeof v === 'function' ? v(p) : v; };
