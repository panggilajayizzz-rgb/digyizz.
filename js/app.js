(function () {
'use strict';
(window.__builds = window.__builds || {}).app = '2026.12.21';
const CONFIG = window.CONFIG, D = window.DataService, Social = window.Social;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const link = u => /^https?:\/\//i.test(u || '') ? u : '#';
const imgSrc = u => /^(https?:\/\/|data:image\/)/i.test(u || '') ? u : '';
const waNum = n => { n = String(n || '').replace(/\D/g, ''); return n.startsWith('0') ? '62' + n.slice(1) : n; };
let S = {};
const val = (k, def) => (S[k] !== undefined && S[k] !== '') ? S[k] : def;
const wa = m => `https://wa.me/${waNum(val('wa', CONFIG.WA_NUMBER))}?text=${encodeURIComponent(m)}`;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2600); }

function renderProfile() {
  const p = CONFIG.profile, name = val('name', p.name);
  const text = { hello: p.hello, name, role: val('role', p.role), tagline: val('tagline', p.tagline), about: val('about', p.about) };
  document.querySelectorAll('[data-name]').forEach(el => { el.textContent = text[el.dataset.name]; });
  document.title = name + ' — Portofolio';
  const logo = imgSrc(S.logo);
  $('#logo').innerHTML = logo ? `<img src="${esc(logo)}" alt="${esc(name)}">` : esc(val('logotext', 'F.'));
  if (logo) { let fav = document.querySelector('link[rel=icon]'); if (!fav) { fav = document.createElement('link'); fav.rel = 'icon'; document.head.append(fav); } fav.href = logo; }
  $('#facts').innerHTML = p.facts.map(f => `<div class="fact"><b>${esc(f.t)}</b><span>${esc(f.d)}</span></div>`).join('');
  const soc = Social.resolve(S, CONFIG).map(x => Social.link(x)).join('');
  $('#socialsHero').innerHTML = soc; $('#socialsContact').innerHTML = soc;
  $('#waHero').href = wa(CONFIG.WA_MESSAGE_HELLO);
  $('#year').textContent = '© ' + new Date().getFullYear();
  const ph = $('#photo'), fr = $('.frame'), src = imgSrc(S.photo) || 'assets/profile.jpg';
  fr.querySelector('.initial').textContent = (name || 'F').trim()[0].toUpperCase();
  fr.classList.remove('no-photo'); ph.style.display = ''; ph.src = src;
}
$('#photo').addEventListener('error', () => { $('#photo').style.display = 'none'; $('.frame').classList.add('no-photo'); });

const rp = n => 'Rp ' + Math.round(+n || 0).toLocaleString('id-ID');
const fmtDate = d => { const x = new Date(String(d).slice(0, 10) + 'T00:00:00'); return isNaN(x) ? '' : x.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); };
const CART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.4 11h10.2L20 7H6.2"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg>';
let projects = [], skillsData = [], activeCat = 'Semua';
function renderSkills() {
  $('#skillList').innerHTML = skillsData.map(k => `<div class="skill"><i>${imgSrc(k.icon) ? `<img src="${esc(imgSrc(k.icon))}" alt="" loading="lazy">` : esc(k.icon || k.name.slice(0, 2))}</i><span>${esc(k.name)}</span></div>`).join('') || '<p class="empty">Belum ada skill.</p>';
}
function priceHtml(pi) {
  if (pi.base <= 0) return '<span class="ask">Harga: hubungi saya</span>';
  const meta = pi.promo && (pi.label || pi.ends) ? `<small class="plabel">${esc(pi.label || 'Promo')}${pi.ends ? ' · s.d. ' + fmtDate(pi.ends) : ''}</small>` : '';
  return `<div class="pline">${pi.promo ? `<s class="was">${rp(pi.base)}</s>` : ''}<b class="now">${rp(pi.price)}</b>${pi.promo ? `<span class="off">Hemat ${rp(pi.off)}</span>` : ''}</div>${meta}`;
}
function renderProjects() {
  const cats = ['Semua', ...new Set(projects.map(p => p.category).filter(Boolean))];
  if (!cats.includes(activeCat)) activeCat = 'Semua';
  $('#filters').innerHTML = cats.map(c => `<button class="chip ${c === activeCat ? 'on' : ''}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
  const list = projects.filter(p => activeCat === 'Semua' || p.category === activeCat);
  $('#projectGrid').innerHTML = list.map(p => {
    const pi = D.priceInfo(p);
    return `
    <article class="card">
      <div class="thumb">${imgSrc(p.image) ? `<img src="${esc(imgSrc(p.image))}" alt="${esc(p.title)}" loading="lazy" onerror="this.remove()">` : esc((p.title || '?')[0])}${pi.promo ? `<span class="promo-badge">-${pi.pct}%</span>` : ''}</div>
      <div class="card-body"><span class="tag">${esc(p.category)}</span><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p>
        <div class="pricebox">${priceHtml(pi)}</div>
        <div class="card-actions">
          <button class="btn primary" type="button" data-add="${esc(p.id)}">${CART_SVG}Tambah ke keranjang</button>
          <button class="btn ghost" type="button" data-buy="${esc(p.id)}">Beli sekarang</button>
        </div>
        <div class="card-links"><a href="${esc(link(p.link))}" target="_blank" rel="noopener">Buka karya</a><button class="linklike" type="button" data-ask="${esc(p.title)}">Tanya</button></div>
      </div></article>`;
  }).join('') || '<p class="empty">Belum ada karya di kategori ini.</p>';
}
$('#filters').addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) { activeCat = c.dataset.c; renderProjects(); } });

function setTheme(t) {
  const h = document.documentElement; h.classList.add('theming'); h.dataset.theme = t;
  try { localStorage.setItem('theme', t); } catch (e) {}
  $('#themeBtn').textContent = t === 'dark' ? '☾' : '☀';
  setTimeout(() => h.classList.remove('theming'), 500);
}
$('#themeBtn').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
$('#themeBtn').textContent = document.documentElement.dataset.theme === 'dark' ? '☾' : '☀';
$('#burger').onclick = () => $('#menu').classList.toggle('open');
$('#menu').onclick = () => $('#menu').classList.remove('open');

const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .08 }) : null;
document.querySelectorAll('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('in'));

/* Form pesanan */
const dlg = $('#orderDlg');
$('#orderBtn').onclick = () => { $('#orderForm').hidden = false; $('#orderDone').hidden = true; $('#orderMsg').textContent = ''; dlg.showModal(); };
$('#orderForm').onsubmit = async e => {
  e.preventDefault();
  const f = e.target, o = Object.fromEntries(new FormData(f)), btn = f.querySelector('button');
  btn.disabled = true; $('#orderMsg').textContent = 'Mengirim…';
  try {
    await D.addOrder(o);
    const m = `${CONFIG.WA_MESSAGE_ORDER}\n\nNama: ${o.name}\nJenis: ${o.type}\nBudget: ${o.budget || '-'}\nDetail: ${o.message || '-'}`;
    $('#orderWa').href = wa(m); f.reset(); f.hidden = true; $('#orderDone').hidden = false;
  } catch (err) { $('#orderMsg').textContent = err.message; }
  btn.disabled = false;
};

/* ===== Keranjang, tanya, testimoni ===== */
const code6 = id => '#' + String(id).slice(-6).toUpperCase();
let cart = [], applied = null, reviews = [];
try { cart = JSON.parse(localStorage.getItem('portfolio_cart') || '[]'); if (!Array.isArray(cart)) cart = []; } catch (e) { cart = []; }
const saveCart = () => { try { localStorage.setItem('portfolio_cart', JSON.stringify(cart)); } catch (e) {} };
const cartLines = () => cart.map(c => ({ c, p: projects.find(x => String(x.id) === String(c.id)) })).filter(l => l.p).map(l => ({ ...l, pi: D.priceInfo(l.p) }));
const cartSub = () => cartLines().reduce((a, l) => a + l.pi.price * l.c.qty, 0);
const cartDisc = sub => !applied ? 0 : Math.max(0, Math.min(sub, applied.type === 'percent' ? Math.round(sub * Math.min(100, applied.value) / 100) : applied.value));
document.querySelectorAll('form.aform').forEach(f => f.insertAdjacentHTML('beforeend', '<input name="hp" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">'));

function openDrawer(on) {
  $('#cart').classList.toggle('open', on); $('#scrim').hidden = !on; $('#cart').setAttribute('aria-hidden', String(!on));
  if (!on) { $('#cartDone').hidden = true; $('#cartMain').hidden = false; }
}
function renderCart() {
  const ls = cartLines(), sub = cartSub(), base = ls.reduce((a, l) => a + l.pi.base * l.c.qty, 0);
  if (applied && (sub <= 0 || sub < (applied.minTotal || 0))) { applied = null; $('#vmsg').textContent = 'Voucher dilepas: belum memenuhi syarat.'; }
  const disc = cartDisc(sub), promo = base - sub;
  $('#cartCount').textContent = ls.reduce((a, l) => a + l.c.qty, 0);
  $('#cartItems').innerHTML = ls.map(l => `<div class="ci" data-id="${esc(l.p.id)}"><div><b>${esc(l.p.title)}</b>
    <small>${l.pi.base <= 0 ? 'Harga menyusul (disepakati via WhatsApp)' : (l.pi.promo ? `<s>${rp(l.pi.base)}</s> ` : '') + rp(l.pi.price)}</small></div>
    <div class="qty"><button type="button" data-q="-1" aria-label="Kurangi">−</button><span>${l.c.qty}</span><button type="button" data-q="1" aria-label="Tambah">+</button></div>
    <button type="button" class="x" data-rm aria-label="Hapus">✕</button></div>`).join('') || '<p class="empty">Keranjang masih kosong. Pilih karya di galeri lalu klik “Tambah ke keranjang”.</p>';
  $('#sBase').textContent = rp(base); $('#sPromo').textContent = '− ' + rp(promo);
  $('#sSub').textContent = rp(sub); $('#sDisc').textContent = '− ' + rp(disc); $('#sTot').textContent = rp(sub - disc);
  $('#sBaseRow').hidden = $('#sPromoRow').hidden = promo <= 0; $('#sDiscRow').hidden = !disc;
  $('#sNote').hidden = !ls.some(l => l.pi.base <= 0);
  ['#cartForm', '#cartSum'].forEach(s => $(s).hidden = !ls.length);
  $('#voucherForm').hidden = !ls.length || sub <= 0;
}
function addToCart(id, openNow) {
  const c = cart.find(x => String(x.id) === String(id));
  if (c) c.qty = Math.min(99, c.qty + 1); else cart.push({ id, qty: 1 });
  saveCart(); renderCart();
  const f = $('#cartFab'); f.classList.remove('pulse'); void f.offsetWidth; f.classList.add('pulse');
  if (openNow) openDrawer(true); else toast('Ditambahkan ke keranjang');
}
$('#projectGrid').addEventListener('click', e => {
  const add = e.target.closest('[data-add]'), buy = e.target.closest('[data-buy]'), ask = e.target.closest('[data-ask]');
  if (add) addToCart(add.dataset.add, false);
  if (buy) addToCart(buy.dataset.buy, true);
  if (ask) openAsk(ask.dataset.ask);
});
$('#cartItems').addEventListener('click', e => {
  const row = e.target.closest('.ci'); if (!row) return;
  const c = cart.find(x => String(x.id) === row.dataset.id); if (!c) return;
  if (e.target.closest('[data-rm]')) cart = cart.filter(x => x !== c);
  else if (e.target.dataset.q) { c.qty = Math.min(99, c.qty + +e.target.dataset.q); if (c.qty < 1) cart = cart.filter(x => x !== c); }
  saveCart(); renderCart();
});
['#cartFab', '#cartOpen'].forEach(s => $(s).onclick = () => openDrawer(true));
$('#cartClose').onclick = $('#scrim').onclick = () => openDrawer(false);
addEventListener('keydown', e => { if (e.key === 'Escape') openDrawer(false); });
$('#voucherForm').onsubmit = async e => {
  e.preventDefault(); const code = $('#vcode').value.trim(); if (!code) return;
  try { applied = await D.checkVoucher(code, cartSub()); $('#vmsg').textContent = `Voucher ${applied.code} dipakai.`; }
  catch (err) { applied = null; $('#vmsg').textContent = err.message; }
  renderCart();
};
$('#cartForm').onsubmit = async e => {
  e.preventDefault();
  const f = e.target, o = Object.fromEntries(new FormData(f)), btn = f.querySelector('.btn.primary'), ls = cartLines();
  btn.disabled = true; $('#coMsg').textContent = 'Mengirim…';
  try {
    const r = await D.checkout({ name: o.name, contact: o.contact, message: o.message, hp: o.hp, items: ls.map(l => ({ id: l.p.id, qty: l.c.qty })), voucher: applied && applied.code });
    let its = []; try { its = JSON.parse(r.items || '[]'); } catch (x) {}
    const quote = its.some(i => !(Number(i.price) > 0));
    const list = its.map(i => `• ${i.title} ×${i.qty} = ${Number(i.price) > 0 ? rp(i.price * i.qty) : 'harga menyusul'}`).join('\n');
    const msg = `Halo, saya ${o.name}. Saya sudah membuat pesanan ${code6(r.id)}:\n${list}\nSubtotal: ${rp(r.subtotal)}\n${r.voucher ? `Voucher ${r.voucher}: −${rp(r.discount)}\n` : ''}Total: ${rp(r.total)}${quote ? ' (belum termasuk item yang harganya menyusul)' : ''}\n\nCatatan: ${o.message || '-'}`;
    $('#doneCode').textContent = code6(r.id); $('#doneWa').href = wa(msg);
    cart = []; applied = null; saveCart(); f.reset(); $('#vcode').value = ''; $('#vmsg').textContent = ''; $('#coMsg').textContent = '';
    renderCart(); $('#cartMain').hidden = true; $('#cartDone').hidden = false;
  } catch (err) { $('#coMsg').textContent = err.message; }
  btn.disabled = false;
};

function openAsk(topic) {
  const f = $('#askForm'); f.hidden = false; $('#askDone').hidden = true; $('#askMsg').textContent = '';
  f.elements.question.value = topic ? `Saya ingin bertanya tentang “${topic}”: ` : '';
  $('#askDlg').showModal();
}
$('#askBtn').onclick = () => openAsk('');
$('#askForm').onsubmit = async e => {
  e.preventDefault();
  const f = e.target, o = Object.fromEntries(new FormData(f)), btn = f.querySelector('.btn.primary');
  btn.disabled = true; $('#askMsg').textContent = 'Mengirim…';
  try {
    await D.addInquiry(o);
    $('#askWa').href = wa(`Halo, saya ${o.name}. ${o.question}`); f.reset(); f.hidden = true; $('#askDone').hidden = false;
  } catch (err) { $('#askMsg').textContent = err.message; }
  btn.disabled = false;
};

const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);
function renderReviews() {
  const n = reviews.length, avg = n ? reviews.reduce((a, r) => a + (+r.rating || 0), 0) / n : 0;
  $('#rateSum').innerHTML = n ? `<b>${avg.toFixed(1)}</b><span class="stars-v">${stars(Math.round(avg))}</span><small>dari ${n} testimoni</small>` : '<small>Belum ada testimoni. Jadilah yang pertama!</small>';
  $('#reviewList').innerHTML = reviews.slice().reverse().map(r => `<article class="card rv"><div class="card-body"><div class="stars-v">${stars(Math.max(1, Math.min(5, +r.rating || 1)))}</div>
    <p>${esc(r.text)}</p><footer><b>${esc(r.name)}</b>${r.project ? `<small>${esc(r.project)}</small>` : ''}</footer></div></article>`).join('');
}
function fillReviewProjects() { $('#rvProject').innerHTML = '<option value="">Pilih (opsional)</option>' + projects.map(p => `<option>${esc(p.title)}</option>`).join(''); }
$('#reviewBtn').onclick = () => { $('#reviewForm').hidden = false; $('#rvDone').hidden = true; $('#rvMsg').textContent = ''; $('#reviewDlg').showModal(); };
$('#reviewForm').onsubmit = async e => {
  e.preventDefault();
  const f = e.target, o = Object.fromEntries(new FormData(f)), btn = f.querySelector('.btn.primary');
  btn.disabled = true; $('#rvMsg').textContent = 'Mengirim…';
  try { await D.addReview(o); f.reset(); f.hidden = true; $('#rvDone').hidden = false; }
  catch (err) { $('#rvMsg').textContent = err.message; }
  btn.disabled = false;
};

/* Akses admin: klik logo 5x atau Ctrl+Shift+A */
let clicks = 0, timer;
$('#logo').addEventListener('click', () => { clearTimeout(timer); if (++clicks >= 5) location.href = 'admin.html'; timer = setTimeout(() => clicks = 0, 1500); });
addEventListener('keydown', e => { if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') { e.preventDefault(); location.href = 'admin.html'; } });

/* ===== Mulai: tampilkan data tersimpan (cache) seketika, lalu segarkan dari database =====
   Halaman disembunyikan (class "boot") sampai data pertama tiba, jadi tidak ada lagi nama/logo lama yang berkedip. */
let lastSig = '';
function applyData(d) {
  d = d || {};
  const sig = JSON.stringify(d), same = sig === lastSig; lastSig = sig;
  S = d.settings || {}; projects = d.projects || []; skillsData = d.skills || []; reviews = d.reviews || [];
  renderProfile();
  if (!same) { renderSkills(); renderProjects(); renderReviews(); fillReviewProjects(); renderCart(); }
  document.documentElement.classList.remove('boot');
}
if (!CONFIG.API_URL) $('#demoNote').hidden = false;
const cachedData = D.cachedPublic();
if (cachedData) applyData(cachedData);
D.getPublic().then(applyData).catch(() => {
  if (cachedData) return;
  applyData({}); $('#projectGrid').innerHTML = '<p class="empty">Data belum bisa dimuat. Periksa koneksi internet Anda lalu muat ulang halaman.</p>';
});
/* ===== Efek tambahan: progress scroll, menu aktif, nav sembunyi, tilt foto, cahaya kursor ===== */
const bar = document.createElement('div'); bar.className = 'progress'; document.body.prepend(bar);
const nav = $('.nav'), links = [...document.querySelectorAll('#menu a')];
const secs = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
let lastY = 0;
addEventListener('scroll', () => {
  const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
  nav.classList.toggle('hide', y > lastY && y > 200 && !$('#menu').classList.contains('open')); lastY = y;
  let cur = ''; secs.forEach(s => { if (s.getBoundingClientRect().top < innerHeight * .4) cur = '#' + s.id; });
  links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === cur));
}, { passive: true });

['#skillList', '#projectGrid'].forEach(sel => {
  const el = $(sel);
  new MutationObserver(() => [...el.children].forEach((c, i) => c.style.setProperty('--i', i))).observe(el, { childList: true });
});

if (matchMedia('(hover:hover)').matches) {
  const fr = $('.frame'), glow = document.createElement('div'); glow.className = 'glow'; document.body.append(glow);
  addEventListener('pointermove', e => {
    glow.style.opacity = .35; glow.style.left = e.clientX + 'px'; glow.style.top = e.clientY + 'px';
    const r = fr.getBoundingClientRect();
    if (e.clientY > r.top - 200 && e.clientY < r.bottom + 200) {
      fr.style.setProperty('--ry', ((e.clientX - (r.left + r.width / 2)) / r.width * 10) + 'deg');
      fr.style.setProperty('--rx', (-(e.clientY - (r.top + r.height / 2)) / r.height * 10) + 'deg');
    }
  });
}
})();
