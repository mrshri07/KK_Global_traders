'use strict';
// KK Global Trade: public website + admin panel in one small Node app.
const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
fs.mkdirSync(DATA_DIR, { recursive: true });

/* ---------- tiny JSON database ---------- */
const CATS = {
  spices: { label: 'Spices', tag: 'SPICES' },
  pulses: { label: 'Pulses', tag: 'PULSES' },
  millets: { label: 'Millets & Grains', tag: 'MILLETS' },
  superfoods: { label: 'Superfoods', tag: 'SUPERFOODS' },
};
const STATUSES = ['New', 'Contacted', 'Quoted', 'Won', 'Lost'];
const AVAIL = ['In Stock', 'On Request', 'Seasonal', 'Out of Stock'];

const hashPw = (pw, salt = crypto.randomBytes(16).toString('hex')) =>
  salt + ':' + crypto.scryptSync(pw, salt, 32).toString('hex');
const checkPw = (pw, stored) => {
  const [salt, h] = stored.split(':');
  const x = crypto.scryptSync(pw, salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(h, 'hex'), Buffer.from(x, 'hex'));
};
const uid = () => crypto.randomBytes(6).toString('hex');

let db;
function load() {
  if (fs.existsSync(DB_FILE)) {
    db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    db.sales = db.sales || [];
    db.settings.adminEmail = db.settings.adminEmail || process.env.ADMIN_EMAIL || 'kkglobaltrade1@gmail.com';
    db.settings.currency = db.settings.currency || '₹';
  } else {
    const seed = JSON.parse(fs.readFileSync(path.join(__dirname, 'seed', 'products.json'), 'utf8'));
    db = {
      products: seed.map((p, i) => ({ ...p, id: uid(), slug: slugify(p.name), published: true, featured: false, order: i, created: Date.now() })),
      enquiries: [], sales: [], media: {},
      settings: {
        phone: '+91 8500893054', whatsapp: '918500893054', email: 'kkglobaltrade1@gmail.com',
        address: 'Kurnool, Andhra Pradesh, India', currency: '₹',
        adminEmail: process.env.ADMIN_EMAIL || 'kkglobaltrade1@gmail.com',
        passHash: hashPw(process.env.ADMIN_PASSWORD || 'ChangeMe123'),
        mustChange: !process.env.ADMIN_PASSWORD, secret: crypto.randomBytes(32).toString('hex'),
      },
    };
    save();
  }
}
function save() {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db));
  fs.renameSync(tmp, DB_FILE);
}
function slugify(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'product';
}
function uniqueSlug(name, selfId) {
  let base = slugify(name), s = base, n = 2;
  while (db.products.some((p) => p.slug === s && p.id !== selfId)) s = base + '-' + n++;
  return s;
}
load();

/* ---------- helpers for HTML output ---------- */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const enc = encodeURIComponent;
const IC_BOX = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/></svg>';
const IC_PIN = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';
const imgSrc = (u) => (u || 'images/logo-mark.png');
const lines = (v) => (Array.isArray(v) ? v : String(v || '').split('\n')).map((x) => String(x).trim()).filter(Boolean);

function card(p) {
  const spec = p.specs && p.specs[0] ? `<p class="spec"><b>${esc(p.specs[0].k)}:</b> ${esc(p.specs[0].v)}</p>` : p.grade ? `<p class="spec"><b>Grade:</b> ${esc(p.grade)}</p>` : '<p class="spec"><b>Specifications:</b> On request</p>';
  const img = imgSrc(p.images && p.images[0]);
  return `<article class="pcard"><div class="pimg"><img src="${esc(img)}" alt="${esc(p.name)}" width="760" height="507" loading="lazy"><span class="tag">${esc(CATS[p.category].tag)}</span></div><div class="pbody"><h3>${esc(p.name)}</h3><p>${esc(p.shortDesc)}</p>${spec}<div class="meta"><span>${IC_BOX} MOQ: ${esc(p.moq || 'On request')}</span><span>${IC_PIN} ${esc(p.origin || 'India')}</span></div><div class="pact"><a class="btn line" href="/product/${esc(p.slug)}">View Details &rarr;</a><a class="btn" href="index.html?product=${enc(p.name)}#contact">Request Quote</a></div></div></article>`;
}

const readView = (f) => fs.readFileSync(path.join(__dirname, 'views', f), 'utf8');
const VIEWS = {};
['index', 'spices', 'pulses', 'millets', 'superfoods'].forEach((n) => (VIEWS[n] = readView(n + '.html')));

function applySettings(html) {
  const s = db.settings;
  const tel = '+' + String(s.phone).replace(/\D/g, '');
  return html
    .replaceAll('+91 8500893054', esc(s.phone))
    .replaceAll('tel:+918500893054', 'tel:' + tel)
    .replaceAll('wa.me/918500893054', 'wa.me/' + String(s.whatsapp).replace(/\D/g, ''))
    .replaceAll('kkglobaltrade1@gmail.com', esc(s.email))
    .replaceAll('Kurnool, Andhra Pradesh, India', esc(s.address));
}
const withBase = (h) => h.replace('<head>', '<head>\n<base href="/">');
const pub = () => db.products.filter((p) => p.published).sort((a, b) => (b.featured - a.featured) || a.order - b.order);

function renderCategory(cat) {
  const list = pub().filter((p) => p.category === cat);
  const html = VIEWS[cat].replace(/(<div class="pgrid" id="pgrid">)[\s\S]*?(\n<\/div>\n<p id="noprod")/, (_, a, b) => a + '\n' + list.map(card).join('') + b);
  return applySettings(withBase(html));
}
function renderHome() {
  let html = VIEWS.index;
  const all = pub();
  Object.keys(CATS).forEach((c) => {
    const names = all.filter((p) => p.category === c).map((p) => `<li>${esc(p.name)}</li>`).join('') || '<li>Coming soon</li>';
    const re = new RegExp(`(<ul>)(?:(?!<ul>)[\\s\\S])*?(</ul><a class="clink" href="${c}\\.html")`);
    html = html.replace(re, (_, a, b) => a + names + b);
  });
  return applySettings(withBase(html));
}
function renderProduct(p) {
  const base = VIEWS.spices;
  const headEnd = base.indexOf('<main id="top">');
  const footStart = base.indexOf('</main>');
  let head = base.slice(0, headEnd).replace(/<title>.*?<\/title>/, `<title>${esc(p.seoTitle || p.name + ' | KK Global Trade')}</title>`)
    .replace(/<meta name="description" content=".*?">/, `<meta name="description" content="${esc(p.seoDesc || p.shortDesc)}">`);
  const cat = CATS[p.category];
  const imgs = (p.images && p.images.length ? p.images : [null]).map(imgSrc);
  const rows = [['Category', cat.label], ['Botanical name', p.botanical], ['HS code', p.hsCode], ['Grade', p.grade], ['Moisture', p.moisture],
    ['Minimum order', p.moq], ['Country of origin', p.origin], ['Sourcing region', p.sourcing], ['Availability', p.availability],
    ['Price basis', p.priceBasis], ['Lead time', p.leadTime], ...(p.specs || []).map((s) => [s.k, s.v])].filter((r) => r[1]);
  const list = (t, a) => (a && a.length ? `<h3>${t}</h3><ul class="pdl">${a.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
  const body = `<main id="top">
<section class="phead"><div class="wrap"><nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span>/</span><a href="${p.category}.html">${esc(cat.label)}</a><span>/</span><span aria-current="page">${esc(p.name)}</span></nav><span class="eyebrow">${esc(cat.label)}</span><h1>${esc(p.name)}</h1><p>${esc(p.shortDesc)}</p></div></section>
<section class="cbody"><div class="wrap"><div class="pd">
<div class="pdg"><img id="pdmain" src="${esc(imgs[0])}" alt="${esc(p.name)}">${imgs.length > 1 ? `<div class="pdt">${imgs.map((u, i) => `<button type="button" data-src="${esc(u)}" aria-label="Image ${i + 1}"><img src="${esc(u)}" alt=""></button>`).join('')}</div>` : ''}</div>
<div class="pdi"><span class="tag pdtag">${esc(cat.tag)}</span>
${p.fullDesc ? `<p class="pdlead">${esc(p.fullDesc).replace(/\n/g, '<br>')}</p>` : ''}
<table class="pdtab"><tbody>${rows.map((r) => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table>
${list('Packaging', p.packaging)}${list('Applications', p.applications)}
<div class="pact"><a class="btn" href="index.html?product=${enc(p.name)}#contact">Request Quote</a><a class="btn line" href="https://wa.me/918500893054?text=${enc('Hello KK Global Trade, I would like details about ' + p.name + '.')}" target="_blank" rel="noopener">WhatsApp us</a></div></div>
</div><div class="pcta"><h2>Need a different grade or packing?</h2><p>Tell us the quantity and destination and we will send a quotation.</p><a class="btn" href="index.html#contact">Send an enquiry</a></div></div></section>
`;
  return applySettings(withBase(head + body + base.slice(footStart)));
}

/* ---------- app ---------- */
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((req, res, next) => express.json({ limit: req.path === '/api/admin/restore' ? '60mb' : '4mb' })(req, res, next));
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
  next();
});

// public pages
app.get(['/', '/index.html'], (req, res) => res.type('html').send(renderHome()));
Object.keys(CATS).forEach((c) => app.get('/' + c + '.html', (req, res) => res.type('html').send(renderCategory(c))));
app.get('/product/:slug', (req, res) => {
  const p = db.products.find((x) => x.slug === req.params.slug && x.published);
  if (!p) return res.status(404).type('html').send('<h1>Product not found</h1><p><a href="/">Back to home</a></p>');
  res.type('html').send(renderProduct(p));
});
app.get('/media/:id', (req, res) => {
  const m = db.media[req.params.id];
  if (!m) return res.sendStatus(404);
  res.set({ 'Content-Type': m.mime, 'Cache-Control': 'public, max-age=31536000, immutable' }).send(Buffer.from(m.b64, 'base64'));
});

// public enquiry form
const hits = new Map();
const limited = (key, max, ms) => {
  const now = Date.now(), a = (hits.get(key) || []).filter((t) => now - t < ms);
  a.push(now); hits.set(key, a);
  return a.length > max;
};
app.post('/api/enquiries', (req, res) => {
  if (limited('enq' + req.ip, 8, 3600e3)) return res.status(429).json({ error: 'Too many requests. Please try again later.' });
  const b = req.body || {};
  if (b.website) return res.json({ ok: true }); // honeypot
  const t = (k, n = 200) => String(b[k] || '').trim().slice(0, n);
  const e = { id: uid(), created: Date.now(), name: t('name'), company: t('company'), email: t('email'), phone: t('phone', 40), type: t('type'), msg: t('msg', 3000), status: 'New', value: 0, notes: '' };
  if (!e.name || !e.email || !e.msg) return res.status(400).json({ error: 'Please fill in name, email and requirement.' });
  const m = e.msg.match(/Product:\s*(.+)/);
  e.product = m ? m[1].trim().slice(0, 120) : '';
  db.enquiries.unshift(e);
  save();
  res.json({ ok: true });
});

/* ---------- admin auth (signed cookie) ---------- */
const sign = (v) => crypto.createHmac('sha256', db.settings.secret).update(v).digest('hex');
function getSession(req) {
  const c = (req.headers.cookie || '').split(/;\s*/).find((x) => x.startsWith('kk_admin='));
  if (!c) return false;
  const [exp, sig] = c.slice(9).split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const good = Buffer.from(sign(exp)), got = Buffer.from(sig);
  return good.length === got.length && crypto.timingSafeEqual(good, got);
}
const auth = (req, res, next) => (getSession(req) ? next() : res.status(401).json({ error: 'Not logged in' }));

app.post('/api/admin/login', (req, res) => {
  if (limited('login' + req.ip, 8, 15 * 60e3)) return res.status(429).json({ error: 'Too many attempts. Wait 15 minutes.' });
  const pw = String((req.body || {}).password || ''), em = String((req.body || {}).email || '').trim().toLowerCase();
  let ok = false;
  try { ok = checkPw(pw, db.settings.passHash) && em === String(db.settings.adminEmail).toLowerCase(); } catch (e) {}
  if (!ok) return res.status(401).json({ error: 'Wrong email or password' });
  const exp = String(Date.now() + 12 * 3600e3);
  res.cookie('kk_admin', exp + '.' + sign(exp), { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: 12 * 3600e3, path: '/' });
  res.json({ ok: true, mustChange: !!db.settings.mustChange });
});
app.post('/api/admin/logout', (req, res) => { res.clearCookie('kk_admin', { path: '/' }); res.json({ ok: true }); });
app.get('/api/admin/me', auth, (req, res) => res.json({ ok: true, email: db.settings.adminEmail, mustChange: !!db.settings.mustChange }));

/* ---------- admin API ---------- */
const A = express.Router();
A.use(auth);

A.get('/meta', (req, res) => res.json({ currency: db.settings.currency, cats: CATS, statuses: STATUSES, avail: AVAIL }));

A.get('/products', (req, res) => res.json(db.products.slice().sort((a, b) => a.order - b.order)));
A.get('/products/:id', (req, res) => {
  const p = db.products.find((x) => x.id === req.params.id);
  p ? res.json(p) : res.sendStatus(404);
});
function cleanProduct(b, old) {
  const s = (k, n = 300) => String(b[k] ?? '').trim().slice(0, n);
  const p = {
    name: s('name', 120), category: CATS[b.category] ? b.category : 'spices',
    hsCode: s('hsCode', 40), botanical: s('botanical', 120), grade: s('grade', 120), moisture: s('moisture', 60),
    moq: s('moq', 120), origin: s('origin', 80) || 'India', sourcing: s('sourcing', 120),
    availability: AVAIL.includes(b.availability) ? b.availability : 'On Request',
    priceBasis: s('priceBasis', 120), leadTime: s('leadTime', 120),
    shortDesc: s('shortDesc', 400), fullDesc: s('fullDesc', 5000),
    packaging: lines(b.packaging).slice(0, 30), applications: lines(b.applications).slice(0, 30),
    specs: (Array.isArray(b.specs) ? b.specs : []).map((r) => ({ k: String(r.k || '').trim().slice(0, 80), v: String(r.v || '').trim().slice(0, 160) })).filter((r) => r.k && r.v).slice(0, 40),
    images: (Array.isArray(b.images) ? b.images : []).map(String).filter((u) => /^(\/media\/[a-f0-9]+|images\/[\w.-]+)$/.test(u)).slice(0, 8),
    seoTitle: s('seoTitle', 160), seoDesc: s('seoDesc', 300),
    featured: !!b.featured, published: b.published !== false,
  };
  return p;
}
function gcMedia() {
  const used = new Set();
  db.products.forEach((p) => p.images.forEach((u) => used.add(u.replace('/media/', ''))));
  Object.keys(db.media).forEach((id) => { if (!used.has(id) && Date.now() - (db.media[id].t || 0) > 3600e3) delete db.media[id]; });
}
A.post('/products', (req, res) => {
  const p = cleanProduct(req.body);
  if (!p.name) return res.status(400).json({ error: 'Product name is required' });
  const item = { ...p, id: uid(), slug: uniqueSlug(p.name), order: db.products.reduce((m, x) => Math.max(m, x.order), -1) + 1, created: Date.now() };
  db.products.push(item); save(); res.json(item);
});
A.put('/products/:id', (req, res) => {
  const i = db.products.findIndex((x) => x.id === req.params.id);
  if (i < 0) return res.sendStatus(404);
  const p = cleanProduct(req.body);
  if (!p.name) return res.status(400).json({ error: 'Product name is required' });
  const o = db.products[i];
  db.products[i] = { ...o, ...p, slug: p.name === o.name ? o.slug : uniqueSlug(p.name, o.id) };
  gcMedia(); save(); res.json(db.products[i]);
});
A.patch('/products/:id', (req, res) => {
  const o = db.products.find((x) => x.id === req.params.id);
  if (!o) return res.sendStatus(404);
  if ('published' in req.body) o.published = !!req.body.published;
  if ('featured' in req.body) o.featured = !!req.body.featured;
  save(); res.json(o);
});
A.delete('/products/:id', (req, res) => {
  const n = db.products.length;
  db.products = db.products.filter((x) => x.id !== req.params.id);
  if (db.products.length === n) return res.sendStatus(404);
  gcMedia(); save(); res.json({ ok: true });
});

A.post('/media', (req, res) => {
  const m = String((req.body || {}).data || '').match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return res.status(400).json({ error: 'Only JPG, PNG or WebP images are allowed' });
  if (m[2].length > 3.2e6) return res.status(400).json({ error: 'Image too large' });
  const id = crypto.randomBytes(8).toString('hex');
  db.media[id] = { mime: m[1], b64: m[2], t: Date.now() };
  save(); res.json({ url: '/media/' + id });
});


const num = (v) => Math.max(-1e12, Math.min(1e12, Number(v) || 0));
function cleanSale(b) {
  const p = db.products.find((x) => x.id === b.productId);
  const d = /^\d{4}-\d{2}-\d{2}$/.test(b.date) ? b.date : new Date().toISOString().slice(0, 10);
  return {
    date: d, productId: p ? p.id : '', product: p ? p.name : String(b.product || '').slice(0, 120),
    customer: String(b.customer || '').trim().slice(0, 120), country: String(b.country || '').trim().slice(0, 60),
    qty: num(b.qty), unit: ['kg', 'ton', 'container'].includes(b.unit) ? b.unit : 'kg',
    revenue: num(b.revenue), cost: num(b.cost), other: num(b.other), notes: String(b.notes || '').slice(0, 500),
  };
}
A.get('/sales', (req, res) => res.json(db.sales.slice().sort((a, b) => b.date.localeCompare(a.date))));
A.post('/sales', (req, res) => {
  const s = cleanSale(req.body || {});
  if (!s.product) return res.status(400).json({ error: 'Choose a product' });
  const item = { ...s, id: uid(), created: Date.now() };
  db.sales.push(item); save(); res.json(item);
});
A.put('/sales/:id', (req, res) => {
  const i = db.sales.findIndex((x) => x.id === req.params.id);
  if (i < 0) return res.sendStatus(404);
  const s = cleanSale(req.body || {});
  if (!s.product) return res.status(400).json({ error: 'Choose a product' });
  db.sales[i] = { ...db.sales[i], ...s }; save(); res.json(db.sales[i]);
});
A.delete('/sales/:id', (req, res) => { db.sales = db.sales.filter((x) => x.id !== req.params.id); save(); res.json({ ok: true }); });
A.get('/reports', (req, res) => {
  const from = req.query.from || '0000', to = req.query.to || '9999';
  const list = db.sales.filter((s) => s.date >= from && s.date <= to + '~');
  const tot = { n: 0, revenue: 0, cost: 0, other: 0, profit: 0 };
  const byP = {}, byM = {}, byC = {};
  list.forEach((s) => {
    const pr = s.revenue - s.cost - s.other;
    const add = (o, k) => { const r = (o[k] = o[k] || { name: k, n: 0, qty: 0, revenue: 0, cost: 0, other: 0, profit: 0 }); r.n++; r.revenue += s.revenue; r.cost += s.cost; r.other += s.other; r.profit += pr; return r; };
    add(byP, s.product).qty += s.qty; add(byM, s.date.slice(0, 7)); add(byC, s.country || 'Unknown');
    tot.n++; tot.revenue += s.revenue; tot.cost += s.cost; tot.other += s.other; tot.profit += pr;
  });
  const arr = (o) => Object.values(o);
  res.json({ tot, products: arr(byP).sort((a, b) => b.profit - a.profit), months: arr(byM).sort((a, b) => a.name.localeCompare(b.name)), countries: arr(byC).sort((a, b) => b.profit - a.profit) });
});

A.get('/enquiries', (req, res) => res.json(db.enquiries));
A.patch('/enquiries/:id', (req, res) => {
  const e = db.enquiries.find((x) => x.id === req.params.id);
  if (!e) return res.sendStatus(404);
  const b = req.body || {};
  if (STATUSES.includes(b.status)) e.status = b.status;
  if ('value' in b) e.value = Math.max(0, Math.min(1e9, Number(b.value) || 0));
  if ('notes' in b) e.notes = String(b.notes).slice(0, 2000);
  save(); res.json(e);
});
A.delete('/enquiries/:id', (req, res) => { db.enquiries = db.enquiries.filter((x) => x.id !== req.params.id); save(); res.json({ ok: true }); });

A.get('/dashboard', (req, res) => {
  const en = db.enquiries, by = {};
  STATUSES.forEach((s) => (by[s] = en.filter((e) => e.status === s).length));
  const won = en.filter((e) => e.status === 'Won');
  const perProduct = {};
  en.forEach((e) => { if (e.product) perProduct[e.product] = (perProduct[e.product] || 0) + 1; });
  const months = {};
  en.forEach((e) => { const k = new Date(e.created).toISOString().slice(0, 7); months[k] = months[k] || { n: 0, won: 0 }; months[k].n++; if (e.status === 'Won') months[k].won += e.value || 0; });
  res.json({
    products: db.products.length, published: db.products.filter((p) => p.published).length, enquiries: en.length, byStatus: by,
    wonValue: won.reduce((s, e) => s + (e.value || 0), 0), wonCount: won.length,
    conversion: en.length ? Math.round((won.length / en.length) * 100) : 0,
    top: Object.entries(perProduct).sort((a, b) => b[1] - a[1]).slice(0, 5),
    months: Object.entries(months).sort().slice(-6), recent: en.slice(0, 6),
  });
});

A.get('/settings', (req, res) => { const { phone, whatsapp, email, address, currency } = db.settings; res.json({ adminEmail: db.settings.adminEmail, phone, whatsapp, email, address, currency, mustChange: !!db.settings.mustChange }); });
A.put('/settings', (req, res) => {
  const b = req.body || {};
  ['phone', 'whatsapp', 'email', 'address', 'currency'].forEach((k) => { if (typeof b[k] === 'string' && b[k].trim()) db.settings[k] = b[k].trim().slice(0, 200); });
  save(); res.json({ ok: true });
});
A.post('/password', (req, res) => {
  const { current, next, newEmail } = req.body || {};
  let ok = false; try { ok = checkPw(String(current || ''), db.settings.passHash); } catch (e) {}
  if (!ok) return res.status(400).json({ error: 'Current password is wrong' });
  if (newEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(newEmail))) return res.status(400).json({ error: 'Enter a valid login email' });
  if (next && String(next).length < 8) return res.status(400).json({ error: 'New password must be at least 8 characters' });
  if (!next && !newEmail) return res.status(400).json({ error: 'Nothing to change' });
  if (next) { db.settings.passHash = hashPw(String(next)); db.settings.mustChange = false; }
  if (newEmail) db.settings.adminEmail = String(newEmail).trim(); save(); res.json({ ok: true });
});
A.get('/backup', (req, res) => {
  const { products, enquiries, media, sales } = db;
  res.set('Content-Disposition', `attachment; filename="kk-backup-${new Date().toISOString().slice(0, 10)}.json"`).json({ products, enquiries, media, sales, settings: { ...db.settings, passHash: undefined, secret: undefined, adminEmail: undefined } });
});
A.post('/restore', (req, res) => {
  const b = req.body || {};
  if (!Array.isArray(b.products) || !Array.isArray(b.enquiries) || typeof b.media !== 'object') return res.status(400).json({ error: 'This is not a valid backup file' });
  db.products = b.products; db.enquiries = b.enquiries; db.media = b.media || {}; db.sales = Array.isArray(b.sales) ? b.sales : [];
  ['phone', 'whatsapp', 'email', 'address'].forEach((k) => { if (b.settings && b.settings[k]) db.settings[k] = b.settings[k]; });
  save(); res.json({ ok: true });
});
app.use('/api/admin', A);

/* ---------- static files ---------- */
app.use('/admin', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); }, express.static(path.join(__dirname, 'admin')));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1d', index: false }));
app.use((req, res) => res.status(404).type('html').send('<h1>Page not found</h1><p><a href="/">Back to home</a></p>'));

app.listen(PORT, () => {
  console.log('KK Global Trade running on port ' + PORT);
  if (db.settings.mustChange) console.log('NOTE: default admin password is in use. Set ADMIN_PASSWORD or change it in Admin > Settings.');
});
