// AI-Ready Check page script. The page's own form and the assistant both use App.page.
const API = 'https://ai-ready-check.salahuddinayubi456.workers.dev';
let page = null;
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var last = null, helpful = null, busy = false;

  // ---- Language (English / Dari) ----
  var FA = {
    h1: 'آیا ربات‌های خرید هوش مصنوعی سایت شما را خوانده می‌توانند؟',
    lede: 'امروز مردم از ChatGPT، Claude و Perplexity می‌پرسند «از کجا بخرم…» یا «کدام رستورانت الان باز است؟». آدرس سایت دکان، رستورانت یا کسب‌وکار خدماتی خود را بنویسید تا ببینید این ربات‌ها چه چیزهایی را پیدا می‌کنند، و کد اصلاح آن چیزهایی را که پیدا نمی‌کنند بگیرید.',
    ph_url: 'آدرس سایت خود را بنویسید',
    k_auto: 'تشخیص خودکار نوع', k_rest: 'رستورانت', k_store: 'دکان / فروشگاه', k_svc: 'خدمات (سولر، ترمیم…)',
    go: 'سایتم را چک کن',
    hint: 'رایگان. قیمت‌ها، ساعت کار، اجناس، schema.org، llms.txt و اجازهٔ ربات‌ها را چک می‌کند. برای سایت‌های امریکا، کانادا، اروپا، آسترالیا و افغانستان (انگلیسی، زبان‌های اروپایی و دری) کار می‌کند. حدود ۱۰ ثانیه وقت می‌گیرد.',
    ex_intro: 'بدون حساب و ثبت‌نام.',
    ex_rest: '🌯 رستورانت', ex_solar: '☀️ شرکت سولر', ex_cafe: '☕ کافی‌شاپ',
    nosite: 'سایت ندارید؟ کسب‌وکار خود را این‌جا چک کنید ←',
    see: 'ربات‌های هوش مصنوعی چه می‌بینند',
    fixes: 'کدهای اصلاح برای کاپی',
    rmwarn: '⚠️ پیش از گذاشتن در سایت: هر <span class="rm">REPLACE_ME</span> را با اطلاعات واقعی خود عوض کنید، یا آن خط را پاک کنید. هیچ‌وقت کدی را که هنوز REPLACE_ME دارد منتشر نکنید.',
    cta_h: 'می‌خواهید این‌ها را برای شما درست کنیم؟',
    cta_p: 'تیم آینه (Team Aina) همهٔ این‌ها را به سایت شما اضافه می‌کند؛ به دری یا انگلیسی.',
    cta_msg: 'به تیم آینه پیام بفرستید',
    ph_name: 'نام شما و کسب‌وکارتان', ph_contact: 'تلفن یا ایمیل', ph_city: 'شهر',
    contactme: 'با من تماس بگیرید',
    useful: 'مفید بود؟', yes: '👍 بلی', no: '👎 نه زیاد',
    ph_fb: 'چه چیزی گنگ بود، یا بعد از این چه چیزی را چک کند؟',
    ph_fbc: 'ایمیل یا تلفن (اختیاری؛ اگر برای اصلاح کمک می‌خواهید)',
    sendfb: 'فرستادن نظر',
    ns_h: 'سایت ندارید؟ ربات‌های هوش مصنوعی این‌جاها را نگاه می‌کنند',
    ns_p: 'بدون سایت، ChatGPT، Claude و هوش مصنوعی Google فقط همان چیزی را می‌دانند که این لیست‌ها دربارهٔ شما می‌گویند. برای هر کدام «بلی» یا «نخیر» را بزنید.',
    ns_cta_h: 'یک سایت ساده بگیرید که هوش مصنوعی خوانده بتواند',
    ns_cta_p: 'بدون سایت، بیشتر ربات‌های هوش مصنوعی کسب‌وکار شما را معرفی نمی‌کنند. تیم آینه یک سایت ساده با ساعت کار، قیمت‌ها و راه تماس شما می‌سازد، طوری که ربات‌ها آن را بخوانند. به دری یا انگلیسی.',
    // dynamic
    checking: 'در حال چک…', forai: ' برای ربات‌های هوش مصنوعی', allgood: 'عالی است؛ ربات‌ها همه چیزهایی را که چک کردیم خوانده می‌توانند.',
    tofix: function (n) { return fa(n) + ' چیز باید درست شود. کدهای پایین با اطلاعاتی که از سایت شما پیدا کردیم پر شده است.'; },
    why: 'چرا مهم است', copy: 'کاپی', copied: 'کاپی شد', wrong: 'مشکلی پیش آمد. دوباره امتحان کنید.',
    thanks: ' تشکر!', needc: 'لطفاً شمارهٔ تلفن یا ایمیل را بنویسید.', leadok: 'تشکر! تیم آینه به زودی با شما تماس می‌گیرد.', notsent: 'متأسفانه فرستاده نشد. دوباره امتحان کنید.',
    nsdone: function (y, t) { return fa(y) + ' از ' + fa(t) + ' انجام شده. ' + (y === t ? 'لیست‌های شما خوب است؛ قدم بعدی یک سایت است تا بیشتر معرفی شوید.' : 'موارد سرخ بالا را درست کنید؛ هر کدام حدود ۱۰ دقیقه وقت می‌گیرد و رایگان است.'); },
    yesb: 'بلی', nob: 'نخیر'
  };
  var EN = {
    checking: 'Checking…', forai: ' for AI agents', allgood: 'Great — AI agents can read everything we checked.',
    tofix: function (n) { return n + ' thing' + (n > 1 ? 's' : '') + ' to fix. The code below is prefilled with what we found on your site.'; },
    why: 'Why it matters', copy: 'Copy', copied: 'Copied', wrong: 'Something went wrong. Please try again.',
    thanks: ' Thank you!', needc: 'Please add a phone number or email.', leadok: 'Thank you! Team Aina will contact you soon.', notsent: 'Sorry, that did not send. Please try again.',
    nsdone: function (y, t) { return y + ' of ' + t + ' done. ' + (y === t ? 'Good listings — a website is the next step to be recommended more.' : 'Fix the red items above — each one takes about 10 minutes and is free.'); },
    yesb: 'Yes', nob: 'No'
  };
  function fa(n) { return String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; }); }
  var lang = 'en';
  try { lang = new URLSearchParams(location.search).get('lang') || localStorage.getItem('arc-lang') || 'en'; } catch (e) {}
  if (lang !== 'fa') lang = 'en';
  function T(k) { return (lang === 'fa' ? FA : EN)[k]; }
  function applyLang() {
    var root = document.documentElement;
    root.lang = lang === 'fa' ? 'fa-AF' : 'en';
    root.dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach(function (e) {
      if (e.dataset.en == null) e.dataset.en = e.innerHTML;
      var v = lang === 'fa' ? FA[e.dataset.i18n] : null;
      e.innerHTML = v || e.dataset.en;
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (e) {
      if (e.dataset.enph == null) e.dataset.enph = e.placeholder;
      e.placeholder = lang === 'fa' ? (FA[e.dataset.i18nPh] || e.dataset.enph) : e.dataset.enph;
    });
    $('langBtn').textContent = lang === 'fa' ? 'English' : 'دری';
    $('langBtn').lang = lang === 'fa' ? 'en' : 'fa';
    if ($('nosite').style.display === 'block') nsRender();
  }
  $('langBtn').addEventListener('click', function () {
    lang = lang === 'fa' ? 'en' : 'fa';
    try { localStorage.setItem('arc-lang', lang); } catch (e) {}
    applyLang();
    var u = $('url').value.trim();
    if (last && u) $('f').requestSubmit();   // re-run so the report text is in the new language
  });


  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // One check function, used by the page's own form and by the assistant.
  function runCheck(u, kind) {
    u = String(u || '').trim();
    if (!u) return Promise.resolve({ ok: false, reason: 'Give a website address, such as example.com.' });
    if (busy) return Promise.resolve({ ok: false, reason: 'A check is already running on this page. Wait a few seconds and read the page state again.' });
    if (['auto', 'restaurant', 'store', 'service'].indexOf(kind) < 0) kind = 'auto';
    busy = true;
    $('url').value = u; $('kind').value = kind;
    $('err').textContent = ''; $('nosite').style.display = 'none';
    $('go').disabled = true; $('go').textContent = T('checking');
    return fetch(API + '/api/check?url=' + encodeURIComponent(u) + '&kind=' + kind + '&lang=' + lang)
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.error) { $('result').style.display = 'none'; $('err').textContent = data.error; last = null; return { ok: false, reason: data.error }; }
        render(data);
        try { history.replaceState(null, '', '?url=' + encodeURIComponent(u)); } catch (e) {}
        return { ok: true, report: summarize(data) };
      })
      .catch(function () { $('result').style.display = 'none'; $('err').textContent = T('wrong'); return { ok: false, reason: 'The check service did not answer. Try again in a minute.' }; })
      .finally(function () { busy = false; $('go').disabled = false; $('go').innerHTML = lang === 'fa' ? FA.go : $('go').dataset.en || 'Check my site'; });
  }

  $('f').addEventListener('submit', function (ev) {
    ev.preventDefault();
    runCheck($('url').value, $('kind').value);
  });

  // The report as plain data for the assistant: no fix code, which getFix returns.
  function summarize(r) {
    return {
      url: r.url, score: r.score, grade: r.gradeText || r.grade, kind: r.kind, checkedAt: r.checkedAt,
      warnings: r.warnings || [],
      checks: r.checks.map(function (c) { return { label: c.label, status: c.status, points: c.earned + ' / ' + c.weight, detail: c.detail, why: c.why }; }),
      fixes: r.fixes.map(function (f, i) { return { number: i + 1, title: f.title, where: f.where, hasPlaceholders: f.code.indexOf('REPLACE_ME') >= 0 }; })
    };
  }

  function render(r) {
    last = r;
    $('result').style.display = 'block';
    var color = r.score >= 85 ? 'var(--pass)' : r.score >= 55 ? 'var(--warn)' : 'var(--fail)';
    $('ring').style.setProperty('--p', r.score);
    $('ring').style.setProperty('--c', color);
    $('score').textContent = lang === 'fa' ? fa(r.score) : r.score;
    $('grade').textContent = (r.gradeText || r.grade) + T('forai');
    $('site').textContent = r.url;
    var fails = r.checks.filter(function (c) { return c.status !== 'pass'; }).length;
    $('summaryText').textContent = fails === 0
      ? T('allgood')
      : T('tofix')(fails);

    var wb = $('warns'); wb.innerHTML = '';
    (r.warnings || []).forEach(function (w) { wb.appendChild(el('div', 'warnbox', '⚠️ ' + w)); });
    if (r.warnings && r.warnings.length) wb.style.marginTop = '16px';

    var box = $('checks'); box.innerHTML = '';
    r.checks.forEach(function (c) {
      var row = el('div', 'check ' + c.status);
      row.appendChild(el('div', 'dot', c.status === 'pass' ? '✓' : c.status === 'warn' ? '!' : '✕'));
      var mid = el('div');
      mid.appendChild(el('b', null, c.label));
      mid.appendChild(el('div', 'd', c.detail));
      var det = el('details'); det.appendChild(el('summary', null, T('why')));
      det.appendChild(el('div', null, c.why)); mid.appendChild(det);
      row.appendChild(mid);
      row.appendChild(el('div', 'pts', lang === 'fa' ? fa(c.earned) + ' از ' + fa(c.weight) : c.earned + ' / ' + c.weight));
      box.appendChild(row);
    });

    var fx = $('fixes'); fx.innerHTML = '';
    $('fixesTitle').style.display = r.fixes.length ? '' : 'none';
    $('rmWarn').style.display = r.fixes.some(function (f) { return f.code.indexOf('REPLACE_ME') >= 0; }) ? '' : 'none';
    $('cta').style.display = r.fixes.length ? '' : 'none';
    r.fixes.forEach(function (f) {
      var card = el('div', 'fix');
      var btn = el('button', 'copy', T('copy')); btn.type = 'button';
      btn.addEventListener('click', function () {
        navigator.clipboard.writeText(f.code).then(function () { btn.textContent = T('copied'); setTimeout(function () { btn.textContent = T('copy'); }, 1500); });
      });
      card.appendChild(btn);
      card.appendChild(el('h3', null, f.title));
      card.appendChild(el('p', null, f.where));
      var pre = el('pre'), code = el('code');
      f.code.split(/(REPLACE_ME)/).forEach(function (part) {
        code.appendChild(part === 'REPLACE_ME' ? el('span', 'rm', part) : document.createTextNode(part));
      });
      pre.appendChild(code); card.appendChild(pre);
      fx.appendChild(card);
    });
    $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.querySelectorAll('.fb .row button').forEach(function (b) {
    b.addEventListener('click', function () {
      helpful = b.getAttribute('data-h') === 'true';
      document.querySelectorAll('.fb .row button').forEach(function (x) { x.classList.toggle('on', x === b); });
    });
  });
  $('fbSend').addEventListener('click', function () {
    fetch(API + '/api/feedback', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ site: last && last.url, helpful: helpful, message: $('fbMsg').value, contact: $('fbContact').value })
    }).then(function () { $('fbOk').textContent = T('thanks'); $('fbMsg').value = ''; });
  });

  $('leadSend').addEventListener('click', function () {
    var c = $('leadContact').value.trim();
    if (!c) { $('leadOk').textContent = T('needc'); return; }
    fetch(API + '/api/feedback', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'lead', site: last && last.url, message: $('leadName').value + ' (score ' + (last && last.score) + ')', contact: c })
    }).then(function (r) {
      if (!r.ok) throw new Error();
      $('leadOk').textContent = T('leadok'); $('leadContact').value = '';
    }).catch(function () { $('leadOk').textContent = T('notsent'); });
  });
  fetch(API + '/api/config').then(function (r) { return r.json(); }).then(function (c) {
    if (c.teamContactUrl) { $('ctaLink').href = c.teamContactUrl; $('ctaLink').style.display = 'inline-block'; }
  }).catch(function () {});

  // ---- No-website path ----
  var NS = [
    { id: 'gbp', q: 'Your business is on Google Maps', d: 'A Google Business Profile — the most important listing for AI and Google search.', tip: 'Create or claim it free at <a href="https://business.google.com" target="_blank" rel="noopener">business.google.com</a>.' },
    { id: 'gbpinfo', q: 'Hours, phone and address on Google are correct', d: 'Including holiday hours.', tip: 'Wrong hours send customers to a closed shop. Update them in your Google Business Profile.' },
    { id: 'gbpmore', q: 'Google shows your photos and menu / products / services', d: 'With prices if you can.', tip: 'Add photos and your menu or services in Google Business Profile → Edit profile.' },
    { id: 'yelp', q: 'Your business is on Yelp', d: 'Apple Maps and many AI tools use Yelp listings and reviews.', tip: 'Claim it free at <a href="https://biz.yelp.com" target="_blank" rel="noopener">biz.yelp.com</a>.' },
    { id: 'apple', q: 'Your business is on Apple Maps', d: 'Used by Siri and iPhone users.', tip: 'Add it free at <a href="https://businessconnect.apple.com" target="_blank" rel="noopener">businessconnect.apple.com</a>.' },
    { id: 'fb', q: 'You have a Facebook or Instagram page with hours and phone', d: 'Kept up to date.', tip: 'Make a free business page and put your hours, phone and address in the About section.' }
  ];
  var NS_FA = {
    gbp: ['کسب‌وکار شما در Google Maps هست', 'پروفایل کسب‌وکار در Google؛ مهم‌ترین لیست برای هوش مصنوعی و جستجوی Google.', 'آن را رایگان در <a href="https://business.google.com" target="_blank" rel="noopener">business.google.com</a> بسازید یا ادعا کنید.'],
    gbpinfo: ['ساعت کار، تلفن و آدرس در Google درست است', 'ساعت کار روزهای رخصتی هم.', 'ساعت غلط مشتری را به دکان بسته می‌فرستد. آن را در پروفایل Google خود تازه کنید.'],
    gbpmore: ['Google عکس‌ها و منو / اجناس / خدمات شما را نشان می‌دهد', 'اگر می‌شود، با قیمت.', 'عکس‌ها و منو یا خدمات را در پروفایل Google → Edit profile اضافه کنید.'],
    yelp: ['کسب‌وکار شما در Yelp هست', 'Apple Maps و بسیاری از ابزارهای هوش مصنوعی از لیست‌ها و نظرهای Yelp استفاده می‌کنند.', 'آن را رایگان در <a href="https://biz.yelp.com" target="_blank" rel="noopener">biz.yelp.com</a> ادعا کنید.'],
    apple: ['کسب‌وکار شما در Apple Maps هست', 'Siri و کاربران iPhone از آن استفاده می‌کنند.', 'آن را رایگان در <a href="https://businessconnect.apple.com" target="_blank" rel="noopener">businessconnect.apple.com</a> اضافه کنید.'],
    fb: ['صفحهٔ Facebook یا Instagram با ساعت کار و تلفن دارید', 'و تازه نگه داشته می‌شود.', 'یک صفحهٔ رایگان کسب‌وکار بسازید و ساعت کار، تلفن و آدرس را در بخش About بنویسید.']
  };
  var nsAns = {};
  function nsRender() {
    var list = $('nsList'); list.innerHTML = '';
    NS.forEach(function (it) {
      var row = el('div', 'ns-item');
      var tx = lang === 'fa' ? NS_FA[it.id] : [it.q, it.d, it.tip];
      var q = el('div', 'q'); q.appendChild(el('b', null, tx[0])); q.appendChild(el('span', null, tx[1]));
      var tip = el('div', 'ns-tip'); tip.innerHTML = tx[2]; q.appendChild(tip);
      if (nsAns[it.id] === false) tip.style.display = 'block';
      var yn = el('div', 'yn');
      [[T('yesb'), true], [T('nob'), false]].forEach(function (p) {
        var b = el('button', nsAns[it.id] === p[1] ? (p[1] ? 'on-yes' : 'on-no') : '', p[0]); b.type = 'button';
        b.addEventListener('click', function () { nsAns[it.id] = p[1]; nsRender(); });
        yn.appendChild(b);
      });
      row.appendChild(q); row.appendChild(yn); list.appendChild(row);
    });
    var answered = Object.keys(nsAns).length, yes = NS.filter(function (it) { return nsAns[it.id] === true; }).length;
    $('nsSummary').textContent = answered < NS.length ? '' :
      T('nsdone')(yes, NS.length);
  }
  $('nositeBtn').addEventListener('click', function () {
    $('result').style.display = 'none'; $('err').textContent = '';
    $('nosite').style.display = 'block'; nsRender();
    $('nosite').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('nsSend').addEventListener('click', function () {
    var c = $('nsContact').value.trim();
    if (!c) { $('nsOk').textContent = T('needc'); return; }
    var yes = NS.filter(function (it) { return nsAns[it.id] === true; }).map(function (it) { return it.id; });
    fetch(API + '/api/feedback', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: 'lead', site: 'NO WEBSITE', message: $('nsName').value + ' | city: ' + $('nsCity').value + ' | has: ' + (yes.join(', ') || 'none'), contact: c })
    }).then(function (r) {
      if (!r.ok) throw new Error();
      $('nsOk').textContent = T('leadok'); $('nsContact').value = '';
    }).catch(function () { $('nsOk').textContent = T('notsent'); });
  });

  document.querySelectorAll('.ex').forEach(function (b) {
    b.addEventListener('click', function () {
      $('url').value = b.getAttribute('data-url');
      $('kind').value = b.getAttribute('data-kind');
      $('f').requestSubmit();
    });
  });

  page = {
    getState: function () {
      return {
        language: lang === 'fa' ? 'Dari' : 'English',
        checkRunning: busy,
        addressInBox: $('url').value,
        report: last ? summarize(last) : null,
        note: last ? 'This is the report now shown on the page.' : 'No report is shown on the page yet.'
      };
    },
    checkSite: function (url, kind) { return runCheck(url, kind); },
    getFix: function (number) {
      if (!last) return { ok: false, reason: 'No report is shown on the page yet. Run a check first.' };
      var f = last.fixes[number - 1];
      if (!f) return { ok: false, reason: 'The report has ' + last.fixes.length + ' fixes, numbered 1 to ' + last.fixes.length + '.' };
      return { ok: true, number: number, title: f.title, where: f.where, code: f.code, replaceMe: f.code.indexOf('REPLACE_ME') >= 0 ? 'Replace every REPLACE_ME with the real information, or delete that line, before publishing.' : null };
    }
  };

  applyLang();

  var q = new URLSearchParams(location.search).get('url');
  if (q) { $('url').value = q; $('f').requestSubmit(); }
  else if (new URLSearchParams(location.search).has('nosite')) $('nositeBtn').click();
})();

export class App {
  static get page() { return page; }
}
