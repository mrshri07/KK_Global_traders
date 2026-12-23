(function () {
'use strict';
var $app = document.getElementById('app'), META = null, MUST = false, EMAIL = '', PAGE = document.body.dataset.page;
var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
var $ = function (s, r) { return (r || document).querySelector(s); };

function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 2600); }
function api(method, url, body) {
  return fetch('/api/admin' + url, { method: method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' })
    .then(function (r) {
      if (r.status === 401 && url !== '/login') { showLogin(); throw new Error('login'); }
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Something went wrong'); return j; });
    });
}
var fail = function (e) { if (e.message !== 'login') toast(e.message); };
var money = function (n) { n = Number(n || 0); return (n < 0 ? '-' : '') + ((META && META.currency) || '₹') + Math.abs(Math.round(n * 100) / 100).toLocaleString('en-IN'); };
var pc = function (n) { return '<b style="color:' + (n < 0 ? 'var(--red)' : '#1b6b34') + '">' + money(n) + '</b>'; };
var when = function (t) { return new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); };

/* ---- login ---- */
function showLogin() {
  if (PAGE === 'app') { location.replace('index.html'); return; }
  $app.innerHTML = '<div class="lg"><aside class="lgb"><img src="/images/logo-footer.png" alt="KK Global Trade" width="114" height="96"><h1>Admin Console</h1><p>Manage products, record sales and track profit and loss for KK Global Trade.</p><ul><li>Products &amp; images</li><li>Sales &amp; profit / loss</li><li>Customer enquiries</li></ul></aside>' +
    '<main class="lgf"><form id="lf" class="lgc"><h2>Sign in</h2><p class="sub">Use your admin email and password.</p><label>Email<input type="email" id="em" autocomplete="username" required autofocus></label><label>Password<input type="password" id="pw" autocomplete="current-password" required></label><p class="err" id="le"></p><button class="btn" style="width:100%;justify-content:center">Sign in</button><p class="sub" style="text-align:center;margin-top:1rem"><a href="/">&larr; Back to website</a></p></form></main></div>';
  $('#lf').onsubmit = function (e) {
    e.preventDefault();
    var b = $('#lf .btn'); b.disabled = true;
    api('POST', '/login', { email: $('#em').value, password: $('#pw').value }).then(function () { location.href = 'dashboard.html'; }).catch(function (er) { b.disabled = false; $('#le').textContent = er.message; });
  };
}

/* ---- shell ---- */
var ICONS = {
  dashboard: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
  products: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
  sales: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  reports: '<path d="M12 2v20"/><path d="M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  enquiries: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
};
function shell(active, html) {
  var tabs = [['dashboard', 'Dashboard'], ['products', 'Products'], ['sales', 'Sales'], ['reports', 'Profit & Loss'], ['enquiries', 'Enquiries'], ['settings', 'Settings']];
  var link = function (t) { return '<a href="#/' + t[0] + '" class="' + (t[0] === active ? 'on' : '') + '"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + ICONS[t[0]] + '</svg><span>' + t[1] + '</span></a>'; };
  $app.innerHTML = '<div class="shell"><aside class="side"><a class="brand" href="#/dashboard"><img src="/images/logo-footer.png" alt="" width="46" height="39"><b>KK Global Trade<small>Admin</small></b></a><nav>' + tabs.map(link).join('') + '</nav>' +
    '<div class="who"><small>Signed in as</small><span>' + esc(EMAIL) + '</span><a href="/" target="_blank">View website &nearr;</a><button id="lo">Log out</button></div></aside>' +
    '<div class="main"><div class="page">' + (MUST ? '<div class="warn"><b>Change your password.</b> You are using the default password. Go to <a href="#/settings">Settings</a> and set a new one.</div>' : '') + html + '</div></div></div>';
  $('#lo').onclick = function () { api('POST', '/logout').then(function () { location.href = 'index.html'; }); };
}

/* ---- dashboard ---- */
function dashboard() {
  Promise.all([api('GET', '/dashboard'), api('GET', '/reports')]).then(function (rr) {
    var d = rr[0], rp = rr[1];
    var max = Math.max.apply(null, [1].concat(d.top.map(function (x) { return x[1]; })));
    shell('dashboard', '<h1>Dashboard</h1><div class="stats">' +
      stat('Products live', d.published + ' / ' + d.products) + stat('Total enquiries', d.enquiries) + stat('New enquiries', d.byStatus.New) +
      stat('Sales recorded', rp.tot.n) + stat('Revenue', money(rp.tot.revenue)) + stat('Net profit / loss', pc(rp.tot.profit)) + stat('Win rate', d.conversion + '%') + '</div>' +
      '<div class="card"><h3 style="margin-bottom:.8rem">Enquiry pipeline</h3><div class="stats" style="margin:0">' + META.statuses.map(function (s) { return '<div><span class="pill s-' + s + '">' + s + '</span> <b>' + d.byStatus[s] + '</b></div>'; }).join('') + '</div></div>' +
      '<div class="grid"><div class="card"><h3 style="margin-bottom:.8rem">Most requested products</h3>' + (d.top.length ? d.top.map(function (x) { return '<div style="margin-bottom:.7rem">' + esc(x[0]) + ' <b>(' + x[1] + ')</b><div class="mb"><i style="width:' + x[1] / max * 100 + '%"></i></div></div>'; }).join('') : '<p class="empty">No product enquiries yet.</p>') + '</div>' +
      '<div class="card"><h3 style="margin-bottom:.8rem">Profit by month</h3>' + (rp.months.length ? '<table><tr><th>Month</th><th>Revenue</th><th>Profit / loss</th></tr>' + rp.months.map(function (m) { return '<tr><td>' + m.name + '</td><td>' + money(m.revenue) + '</td><td>' + pc(m.profit) + '</td></tr>'; }).join('') + '</table>' : '<p class="empty">Record sales to see monthly profit.</p>') + '</div></div>' +
      '<div class="card"><div class="sh"><h3>Latest enquiries</h3><a class="btn line sm" href="#/enquiries">See all</a></div>' + (d.recent.length ? '<table>' + d.recent.map(function (e) { return '<tr><td><b>' + esc(e.name) + '</b><br><small>' + esc(e.company) + '</small></td><td class="hide-m">' + esc(e.product || '-') + '</td><td><span class="pill s-' + e.status + '">' + e.status + '</span></td><td class="hide-m">' + when(e.created) + '</td></tr>'; }).join('') + '</table>' : '<p class="empty">Enquiries from the website form will appear here.</p>') + '</div>');
  }).catch(fail);
}
function stat(l, v) { return '<div class="stat"><small>' + l + '</small><b>' + v + '</b></div>'; }

/* ---- products list ---- */
function products() {
  api('GET', '/products').then(function (list) {
    shell('products', '<div class="bar"><h1>Products</h1><a class="btn" href="#/products/new">+ Add Product</a></div><div class="card" style="padding:.6rem 1rem">' +
      (list.length ? '<table><tr><th></th><th>Name</th><th class="hide-m">Category</th><th>Status</th><th></th></tr>' + list.map(function (p) {
        return '<tr><td><img class="thumb" src="' + esc(p.images[0] ? (p.images[0][0] === '/' ? p.images[0] : '/' + p.images[0]) : '/images/logo-mark.png') + '" alt=""></td><td><b>' + esc(p.name) + '</b>' + (p.featured ? ' <span class="pill" style="background:#fdf0d4">Featured</span>' : '') + '</td><td class="hide-m">' + esc(META.cats[p.category].label) + '</td><td><span class="pill ' + (p.published ? 'ok' : 'off') + '">' + (p.published ? 'Published' : 'Hidden') + '</span></td>' +
          '<td><div class="act"><a class="btn line sm" href="#/products/' + p.id + '">Edit</a><button class="btn line sm" data-pub="' + p.id + '" data-v="' + (p.published ? 0 : 1) + '">' + (p.published ? 'Hide' : 'Show') + '</button><button class="btn red sm" data-del="' + p.id + '" data-n="' + esc(p.name) + '">Delete</button></div></td></tr>';
      }).join('') + '</table>' : '<p class="empty">No products yet. Click "+ Add Product".</p>') + '</div>');
    document.querySelectorAll('[data-pub]').forEach(function (b) { b.onclick = function () { api('PATCH', '/products/' + b.dataset.pub, { published: b.dataset.v === '1' }).then(products).catch(fail); }; });
    document.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { if (confirm('Delete "' + b.dataset.n + '" permanently? This cannot be undone.')) api('DELETE', '/products/' + b.dataset.del).then(function () { toast('Product deleted'); products(); }).catch(fail); }; });
  }).catch(fail);
}

/* ---- product form ---- */
var F = [['name', 'Product Name *', 1], ['category', 'Category *'], ['hsCode', 'HS Code'], ['botanical', 'Botanical Name'], ['grade', 'Grade'], ['moisture', 'Moisture'], ['moq', 'Minimum Order Quantity'], ['origin', 'Country of Origin'], ['sourcing', 'Sourcing Region'], ['availability', 'Availability'], ['priceBasis', 'Price Basis'], ['leadTime', 'Lead Time']];
function productForm(id) {
  var load = id === 'new' ? Promise.resolve({ category: 'spices', origin: 'India', availability: 'On Request', published: true, specs: [], images: [], packaging: [], applications: [] }) : api('GET', '/products/' + id);
  load.then(function (p) {
    var imgs = p.images.slice(), specs = p.specs.length ? p.specs.slice() : [{ k: '', v: '' }];
    var field = function (f) {
      var k = f[0], inner;
      if (k === 'category') inner = '<select name="category">' + Object.keys(META.cats).map(function (c) { return '<option value="' + c + '"' + (p.category === c ? ' selected' : '') + '>' + esc(META.cats[c].label) + '</option>'; }).join('') + '</select>';
      else if (k === 'availability') inner = '<select name="availability">' + META.avail.map(function (a) { return '<option' + (p.availability === a ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select>';
      else inner = '<input name="' + k + '" value="' + esc(p[k]) + '"' + (f[2] ? ' required' : '') + '>';
      return '<label>' + f[1] + inner + '</label>';
    };
    shell('products', '<h1>' + (id === 'new' ? 'Add Product' : 'Edit Product') + '</h1><form class="card" id="pf"><div class="grid">' + F.map(field).join('') +
      '<label class="full">Short Description (shown on product cards)<textarea name="shortDesc" style="min-height:70px">' + esc(p.shortDesc) + '</textarea></label>' +
      '<label class="full">Full Description<textarea name="fullDesc" style="min-height:120px">' + esc(p.fullDesc) + '</textarea></label>' +
      '<label>Packaging (one per line)<textarea name="packaging">' + esc((p.packaging || []).join('\n')) + '</textarea></label>' +
      '<label>Applications (one per line)<textarea name="applications">' + esc((p.applications || []).join('\n')) + '</textarea></label>' +
      '<div class="full"><div class="sh"><label style="margin:0">Technical Specifications</label><button type="button" class="link" id="addrow" style="color:var(--g);font-weight:600">+ Add Row</button></div><div id="specs"></div></div>' +
      '<div class="full"><label style="margin:0">Product Images <small style="color:var(--mut)">(first image is the main one)</small></label><div class="imgs" id="imgs"></div></div>' +
      '<label>SEO Title<input name="seoTitle" value="' + esc(p.seoTitle) + '"></label><label>SEO Description<input name="seoDesc" value="' + esc(p.seoDesc) + '"></label></div>' +
      '<div class="chk"><label><input type="checkbox" name="featured"' + (p.featured ? ' checked' : '') + '>Featured</label><label><input type="checkbox" name="published"' + (p.published !== false ? ' checked' : '') + '>Published</label></div>' +
      '<div class="act"><button class="btn" id="save">Save Product</button><a class="btn line" href="#/products">Cancel</a></div></form>');

    function drawSpecs() {
      $('#specs').innerHTML = specs.map(function (s, i) { return '<div class="srow"><input placeholder="Parameter (e.g. ASTA Colour)" data-k="' + i + '" value="' + esc(s.k) + '"><input placeholder="Value (e.g. 80-160+)" data-v="' + i + '" value="' + esc(s.v) + '"><button type="button" class="link" data-rm="' + i + '" style="color:var(--red);font-size:1.2rem">&times;</button></div>'; }).join('');
      document.querySelectorAll('[data-k]').forEach(function (el) { el.oninput = function () { specs[el.dataset.k].k = el.value; }; });
      document.querySelectorAll('[data-v]').forEach(function (el) { el.oninput = function () { specs[el.dataset.v].v = el.value; }; });
      document.querySelectorAll('[data-rm]').forEach(function (el) { el.onclick = function () { specs.splice(el.dataset.rm, 1); if (!specs.length) specs.push({ k: '', v: '' }); drawSpecs(); }; });
    }
    function drawImgs() {
      $('#imgs').innerHTML = imgs.map(function (u, i) { return '<div class="im"><img src="' + esc(u[0] === '/' ? u : '/' + u) + '" alt="">' + (i === 0 ? '<i>Main</i>' : '') + '<button type="button" data-ri="' + i + '" aria-label="Remove image">&times;</button></div>'; }).join('') +
        (imgs.length < 8 ? '<label class="up" for="upl"><span>&#8679;<br>Upload</span></label><input type="file" id="upl" accept="image/*" multiple hidden>' : '');
      document.querySelectorAll('[data-ri]').forEach(function (b) { b.onclick = function () { imgs.splice(b.dataset.ri, 1); drawImgs(); }; });
      var up = $('#upl');
      if (up) up.onchange = function () {
        var files = [].slice.call(up.files, 0, 8 - imgs.length);
        toast('Uploading...');
        files.reduce(function (pr, f) { return pr.then(function () { return shrink(f).then(function (d) { return api('POST', '/media', { data: d }); }).then(function (r) { imgs.push(r.url); drawImgs(); }); }); }, Promise.resolve()).then(function () { toast('Image added'); }).catch(fail);
      };
    }
    drawSpecs(); drawImgs();
    $('#addrow').onclick = function () { specs.push({ k: '', v: '' }); drawSpecs(); };
    $('#pf').onsubmit = function (e) {
      e.preventDefault();
      var fd = new FormData(e.target), body = { images: imgs, specs: specs, featured: !!fd.get('featured'), published: !!fd.get('published') };
      fd.forEach(function (v, k) { if (k !== 'featured' && k !== 'published') body[k] = v; });
      var btn = $('#save'); btn.disabled = true;
      api(id === 'new' ? 'POST' : 'PUT', id === 'new' ? '/products' : '/products/' + id, body).then(function () { toast('Product saved'); location.hash = '#/products'; }).catch(function (er) { btn.disabled = false; fail(er); });
    };
  }).catch(fail);
}
// resize in the browser so uploads stay small and fast
function shrink(file) {
  return new Promise(function (ok, bad) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var m = 1200, r = Math.min(1, m / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = function () { bad(new Error('Could not read that image')); };
    img.src = url;
  });
}

/* ---- enquiries ---- */
function enquiries() {
  api('GET', '/enquiries').then(function (list) {
    shell('enquiries', '<h1>Enquiries</h1><div class="card">' + (list.length ? list.map(function (e) {
      return '<div class="enq" data-id="' + e.id + '"><div class="sh"><div><b>' + esc(e.name) + '</b> &middot; ' + esc(e.company) + ' <span class="pill s-' + e.status + '">' + e.status + '</span></div><small>' + when(e.created) + '</small></div>' +
        '<p><a href="mailto:' + esc(e.email) + '">' + esc(e.email) + '</a> &middot; <a href="tel:' + esc(e.phone) + '">' + esc(e.phone) + '</a>' + (e.type ? ' &middot; ' + esc(e.type) : '') + '</p><p>' + esc(e.msg) + '</p>' +
        '<div class="ef"><label>Status<select data-f="status">' + META.statuses.map(function (s) { return '<option' + (s === e.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>' +
        '<label>Deal value<input type="number" min="0" data-f="value" value="' + (e.value || '') + '"></label><label style="flex:2">Notes<input data-f="notes" value="' + esc(e.notes) + '"></label>' +
        '<button class="btn sm" data-sv>Save</button><button class="btn red sm" data-dl>Delete</button></div></div>';
    }).join('') : '<p class="empty">No enquiries yet. They appear here when someone fills in the contact form on your site.</p>') + '</div>');
    document.querySelectorAll('.enq').forEach(function (box) {
      $('[data-sv]', box).onclick = function () {
        var b = {}; box.querySelectorAll('[data-f]').forEach(function (i) { b[i.dataset.f] = i.value; });
        api('PATCH', '/enquiries/' + box.dataset.id, b).then(function () { toast('Saved'); enquiries(); }).catch(fail);
      };
      $('[data-dl]', box).onclick = function () { if (confirm('Delete this enquiry?')) api('DELETE', '/enquiries/' + box.dataset.id).then(enquiries).catch(fail); };
    });
  }).catch(fail);
}

/* ---- settings ---- */
function settings() {
  api('GET', '/settings').then(function (s) {
    shell('settings', '<h1>Settings</h1><form class="card" id="sf"><h3 style="margin-bottom:.8rem">Contact details shown on the website</h3><div class="grid">' +
      ['currency:Currency symbol (e.g. ₹ or $)','phone:Phone', 'whatsapp:WhatsApp number (digits with country code)', 'email:Email', 'address:Address'].map(function (x) { var p = x.split(':'); return '<label>' + p[1] + '<input name="' + p[0] + '" value="' + esc(s[p[0]]) + '"></label>'; }).join('') + '</div><br><button class="btn">Save contact details</button></form>' +
      '<form class="card" id="pw"><h3 style="margin-bottom:.8rem">Login email &amp; password</h3><div class="grid"><label>Login email<input type="email" name="newEmail" value="' + esc(s.adminEmail) + '" required></label><span></span><label>Current password<input type="password" name="current" required autocomplete="current-password"></label><label>New password (leave empty to keep current)<input type="password" name="next" minlength="8" autocomplete="new-password"></label></div><br><button class="btn">Save login details</button></form>' +
      '<div class="card"><h3 style="margin-bottom:.5rem">Backup &amp; restore</h3><p style="color:var(--mut);margin-top:0">Download a backup of all products, images and enquiries. If the server ever resets (free hosting can do this), restore it here.</p><div class="act"><a class="btn line" href="/api/admin/backup">Download backup</a><label class="btn line" for="rs" style="margin:0">Restore from file</label><input type="file" id="rs" accept=".json" hidden></div></div>');
    $('#sf').onsubmit = function (e) { e.preventDefault(); var b = {}; new FormData(e.target).forEach(function (v, k) { b[k] = v; }); api('PUT', '/settings', b).then(function () { toast('Saved. Website updated.'); META.currency = b.currency || META.currency; }).catch(fail); };
    $('#pw').onsubmit = function (e) { e.preventDefault(); var b = {}; new FormData(e.target).forEach(function (v, k) { if (v !== '') b[k] = v; }); api('POST', '/password', b).then(function () { MUST = false; toast('Login details saved'); e.target.reset(); settings(); }).catch(fail); };
    $('#rs').onchange = function (e) {
      var f = e.target.files[0]; if (!f || !confirm('Replace ALL current products and enquiries with this backup?')) return;
      f.text().then(function (t) { return api('POST', '/restore', JSON.parse(t)); }).then(function () { toast('Backup restored'); }).catch(function (er) { toast(er.message.indexOf('JSON') > -1 ? 'That file is not a valid backup' : er.message); });
    };
  }).catch(fail);
}


/* ---- sales ---- */
function sales() {
  Promise.all([api('GET', '/sales'), api('GET', '/products')]).then(function (rr) {
    var list = rr[0], prods = rr[1], edit = null;
    var today = new Date().toISOString().slice(0, 10);
    function draw() {
      var e = edit || { date: today, unit: 'kg', qty: '', revenue: '', cost: '', other: '' };
      var tot = list.reduce(function (a, s) { a.r += s.revenue; a.p += s.revenue - s.cost - s.other; return a; }, { r: 0, p: 0 });
      shell('sales', '<div class="bar"><h1>Sales</h1><div>Revenue <b>' + money(tot.r) + '</b> &nbsp; Profit/loss ' + pc(tot.p) + '</div></div>' +
        '<form class="card" id="sf"><h3 style="margin-bottom:.8rem">' + (edit ? 'Edit sale' : 'Record a sale') + '</h3><div class="grid">' +
        '<label>Date<input type="date" name="date" value="' + e.date + '" required></label>' +
        '<label>Product *<select name="productId" required><option value="">Choose...</option>' + prods.map(function (p) { return '<option value="' + p.id + '"' + (e.productId === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select></label>' +
        '<label>Customer / Buyer<input name="customer" value="' + esc(e.customer) + '"></label><label>Destination country<input name="country" value="' + esc(e.country) + '"></label>' +
        '<label>Quantity<input type="number" step="any" min="0" name="qty" value="' + e.qty + '"></label>' +
        '<label>Unit<select name="unit">' + ['kg', 'ton', 'container'].map(function (u) { return '<option' + (e.unit === u ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select></label>' +
        '<label>Selling amount (revenue) *<input type="number" step="any" min="0" name="revenue" value="' + e.revenue + '" required></label>' +
        '<label>Purchase / product cost<input type="number" step="any" min="0" name="cost" value="' + e.cost + '"></label>' +
        '<label>Other costs (freight, packing, duty, commission)<input type="number" step="any" min="0" name="other" value="' + e.other + '"></label>' +
        '<label>Notes<input name="notes" value="' + esc(e.notes) + '"></label></div><p id="pl" style="margin:.8rem 0 0"></p>' +
        '<div class="act" style="margin-top:.8rem"><button class="btn">' + (edit ? 'Update sale' : 'Save sale') + '</button>' + (edit ? '<button type="button" class="btn line" id="cx">Cancel</button>' : '') + '</div></form>' +
        '<div class="card" style="padding:.6rem 1rem">' + (list.length ? '<table><tr><th>Date</th><th>Product</th><th class="hide-m">Buyer</th><th class="hide-m">Qty</th><th>Revenue</th><th class="hide-m">Costs</th><th>Profit</th><th></th></tr>' +
          list.map(function (s) { return '<tr><td>' + s.date + '</td><td><b>' + esc(s.product) + '</b></td><td class="hide-m">' + esc(s.customer) + (s.country ? '<br><small>' + esc(s.country) + '</small>' : '') + '</td><td class="hide-m">' + (s.qty || '') + ' ' + s.unit + '</td><td>' + money(s.revenue) + '</td><td class="hide-m">' + money(s.cost + s.other) + '</td><td>' + pc(s.revenue - s.cost - s.other) + '</td><td><div class="act"><button class="btn line sm" data-e="' + s.id + '">Edit</button><button class="btn red sm" data-d="' + s.id + '">Delete</button></div></td></tr>'; }).join('') + '</table>' : '<p class="empty">No sales recorded yet. Add your first sale above.</p>') + '</div>');
      var f = $('#sf');
      var live = function () { var g = function (n) { return Number(f.elements[n].value) || 0; }, p = g('revenue') - g('cost') - g('other'); $('#pl').innerHTML = 'Profit / loss on this sale: ' + pc(p) + (g('revenue') ? ' (' + Math.round(p / g('revenue') * 100) + '% margin)' : ''); };
      f.oninput = live; live();
      f.onsubmit = function (ev) {
        ev.preventDefault(); var b = {}; new FormData(f).forEach(function (v, k) { b[k] = v; });
        api(edit ? 'PUT' : 'POST', edit ? '/sales/' + edit.id : '/sales', b).then(function () { toast('Sale saved'); sales(); }).catch(fail);
      };
      if ($('#cx')) $('#cx').onclick = function () { edit = null; draw(); };
      document.querySelectorAll('[data-e]').forEach(function (b) { b.onclick = function () { edit = list.filter(function (x) { return x.id === b.dataset.e; })[0]; draw(); window.scrollTo(0, 0); }; });
      document.querySelectorAll('[data-d]').forEach(function (b) { b.onclick = function () { if (confirm('Delete this sale record?')) api('DELETE', '/sales/' + b.dataset.d).then(function () { toast('Deleted'); sales(); }).catch(fail); }; });
    }
    draw();
  }).catch(fail);
}

/* ---- profit & loss reports ---- */
function reports() {
  var q = location.hash.split('?')[1] || '';
  var P = new URLSearchParams(q), from = P.get('from') || '', to = P.get('to') || '';
  api('GET', '/reports?from=' + from + '&to=' + to).then(function (r) {
    var t = r.tot, mg = function (x) { return x.revenue ? Math.round(x.profit / x.revenue * 100) + '%' : '-'; };
    var tbl = function (rows, first, qty) {
      return rows.length ? '<table><tr><th>' + first + '</th><th>Sales</th>' + (qty ? '<th class="hide-m">Qty</th>' : '') + '<th>Revenue</th><th class="hide-m">Costs</th><th>Profit / loss</th><th class="hide-m">Margin</th></tr>' + rows.map(function (x) {
        return '<tr><td><b>' + esc(x.name) + '</b></td><td>' + x.n + '</td>' + (qty ? '<td class="hide-m">' + x.qty + '</td>' : '') + '<td>' + money(x.revenue) + '</td><td class="hide-m">' + money(x.cost + x.other) + '</td><td>' + pc(x.profit) + (x.profit < 0 ? ' <span class="pill off">Loss</span>' : '') + '</td><td class="hide-m">' + mg(x) + '</td></tr>'; }).join('') + '</table>' : '<p class="empty">No sales in this period.</p>';
    };
    shell('reports', '<h1>Profit &amp; Loss</h1><form class="card" id="rf"><div class="ef" style="margin:0"><label>From<input type="date" name="from" value="' + from + '"></label><label>To<input type="date" name="to" value="' + to + '"></label><button class="btn sm">Apply</button><a class="btn line sm" href="#/reports">All time</a></div></form>' +
      '<div class="stats">' + stat('Sales', t.n) + stat('Revenue', money(t.revenue)) + stat('Product cost', money(t.cost)) + stat('Other costs', money(t.other)) + stat('Net profit / loss', pc(t.profit)) + stat('Margin', t.revenue ? Math.round(t.profit / t.revenue * 100) + '%' : '-') + '</div>' +
      '<div class="card"><h3 style="margin-bottom:.6rem">By product</h3>' + tbl(r.products, 'Product', true) + '</div>' +
      '<div class="grid"><div class="card"><h3 style="margin-bottom:.6rem">By month</h3>' + tbl(r.months, 'Month') + '</div><div class="card"><h3 style="margin-bottom:.6rem">By country</h3>' + tbl(r.countries, 'Country') + '</div></div>');
    $('#rf').onsubmit = function (e) { e.preventDefault(); var f = new FormData(e.target); location.hash = '#/reports?from=' + (f.get('from') || '') + '&to=' + (f.get('to') || ''); };
  }).catch(fail);
}

/* ---- router ---- */
function route() {
  var h = location.hash.replace(/^#\/?/, '').split('?')[0].split('/');
  if (h[0] === 'products') return h[1] ? productForm(h[1]) : products();
  if (h[0] === 'sales') return sales();
  if (h[0] === 'reports') return reports();
  if (h[0] === 'enquiries') return enquiries();
  if (h[0] === 'settings') return settings();
  dashboard();
}
function boot() {
  Promise.all([api('GET', '/me'), api('GET', '/meta')]).then(function (r) { MUST = r[0].mustChange; EMAIL = r[0].email; META = r[1]; if (PAGE === 'login') { location.replace('dashboard.html'); return; } route(); }).catch(function (e) { if (e.message !== 'login') showLogin(); });
}
window.addEventListener('hashchange', function () { if (META) route(); });
boot();
})();
