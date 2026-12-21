(function () {
'use strict';
(window.__builds = window.__builds || {}).admin = '2026.12.21';
const CONFIG = window.CONFIG, D = window.DataService, Social = window.Social;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const imgSrc = u => /^(https?:\/\/|data:image\/)/i.test(u || '') ? u : '';
const waNum = n => { n = String(n || '').replace(/\D/g, ''); return n.startsWith('0') ? '62' + n.slice(1) : n; };
const money = n => 'Rp ' + Math.round(+n || 0).toLocaleString('id-ID');
const short = n => n >= 1e6 ? +(n / 1e6).toFixed(1) + 'jt' : n >= 1e3 ? Math.round(n / 1e3) + 'rb' : String(Math.round(n));
const oid = id => '#' + String(id).slice(-6).toUpperCase();
const date = d => { const x = new Date(d); return isNaN(x) ? '' : x.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); };
const digits = v => String(v || '').replace(/\D/g, '');
const DAY = 864e5;

const IC = {
  dash: '<rect x="3" y="3" width="7" height="9" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="12" width="7" height="9" rx="2"/><rect x="3" y="16" width="7" height="5" rx="2"/>',
  analysis: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  orders: '<path d="M6 7h12l1 13H5L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
  customers: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18 14.8c2 .7 3.2 2.4 3.5 5.2"/>',
  asks: '<path d="M4 5h16v11H9l-5 4V5z"/>',
  reviews: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z"/>',
  vouchers: '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4V7z"/><path d="M14 7v10" stroke-dasharray="2 2"/>',
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  projects: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>',
  skills: '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
  db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>'
};
const NAV = [['Utama', [['dash', 'Ringkasan'], ['analysis', 'Analisis'], ['orders', 'Pesanan'], ['customers', 'Rekap konsumen'], ['asks', 'Tanya'], ['reviews', 'Testimoni'], ['vouchers', 'Voucher']]], ['Konten', [['home', 'Beranda'], ['projects', 'Karya & harga'], ['skills', 'Skill']]], ['Sistem', [['db', 'Database']]]];
const TITLES = { dash: 'Ringkasan', analysis: 'Analisis & penjualan', orders: 'Pesanan', customers: 'Rekap konsumen & keranjang', asks: 'Pertanyaan masuk', reviews: 'Testimoni', vouchers: 'Voucher promo', home: 'Beranda', projects: 'Karya & harga', skills: 'Skill', db: 'Database' };
$('#nav').innerHTML = NAV.map(([g, it]) => `<p class="grp">${g}</p>` + it.map(([v, l]) => `<button class="nv" data-view="${v}"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[v]}</svg>${l}<span class="badge s-Baru" id="bd-${v}" hidden></span></button>`).join('')).join('');

let key = '', range = 30, lastW = innerWidth;
let S = { orders: [], projects: [], skills: [], settings: {}, inquiries: [], reviews: [], vouchers: [] };
const c0 = D.cachedSettings(); if (c0) { S.settings = c0; renderBrand(); } // nama & logo terakhir langsung tampil, tanpa "F. Admin" lama

function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2600); }
async function run(btn, fn, ok) {
  if (btn) btn.disabled = true;
  try { await fn(); if (ok) toast(ok); } catch (e) { toast(e.message || 'Gagal'); }
  if (btn) btn.disabled = false;
}

/* Tema */
function setTheme(t) {
  const h = document.documentElement; h.classList.add('theming'); h.dataset.theme = t;
  try { localStorage.setItem('theme', t); } catch (e) {}
  $('#themeBtn').textContent = t === 'dark' ? '☾' : '☀'; setTimeout(() => h.classList.remove('theming'), 500);
}
$('#themeBtn').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
$('#themeBtn').textContent = document.documentElement.dataset.theme === 'dark' ? '☾' : '☀';

/* Sesi: login lewat login.html */
let k0 = ''; try { k0 = sessionStorage.getItem('akey') || ''; } catch (e) {}
const toLogin = () => location.replace('login.html');
$('#logout').onclick = () => { try { sessionStorage.removeItem('akey'); } catch (e) {} toLogin(); };
const warn = m => { const w = $('#warnBar'); w.textContent = m || ''; w.hidden = !m; };
const OUTDATED = 'Kode server (Code.gs) di Google Apps Script Anda belum versi terbaru, sehingga fitur baru (promo harga karya, pemuatan cepat, keranjang, voucher, testimoni) belum berfungsi penuh. Tempel ulang isi Code.gs (pertahankan ADMIN_KEY lama Anda), lalu Deploy → Kelola deployment → ikon pensil → Versi: Versi baru → Deploy. Jangan pilih "Deployment baru", karena link /exec berubah.';
const DEMO_MSG = 'Panel ini berjalan dalam MODE DEMO: link database (Apps Script) belum diisi di js/config.js (DEFAULT_API_URL). Perubahan Anda hanya tersimpan di browser ini dan TIDAK tampil untuk pengunjung website. Buka menu Database untuk menyalin baris yang perlu ditempel ke config.js, lalu commit ke GitHub.';
async function serverOk() {
  if (!CONFIG.API_URL) return true;
  try { const j = await (await fetch(CONFIG.API_URL + '?action=ping')).json(); return !!(j.ok && j.data && j.data.version >= 5); } catch (e) { return false; }
}
async function enter() {
  await refresh(); // tunggu data siap dulu: panel baru tampil setelah nama & logo benar
  $('#boot').hidden = true; $('#app').hidden = false; go('dash');
  serverOk().then(ok => { if (!ok) warn(OUTDATED); else if (!CONFIG.API_URL) warn(DEMO_MSG); });
}

async function refresh() {
  try {
    const d = await D.getAdminData(key); // satu panggilan untuk semua data
    ['orders', 'projects', 'skills', 'inquiries', 'reviews', 'vouchers'].forEach(k => { S[k] = Array.isArray(d[k]) ? d[k] : []; });
    S.settings = d.settings || {};
    S.orders.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  } catch (e) { toast(e.message); }
  renderAll();
}

/* Navigasi */
function go(v) {
  $$('.view').forEach(x => x.hidden = x.id !== 'v-' + v);
  $$('#nav .nv').forEach(b => b.classList.toggle('on', b.dataset.view === v));
  $('#title').textContent = TITLES[v];
  toggleSide(false); drawCharts(); scrollTo(0, 0);
}
$('#nav').onclick = e => { const b = e.target.closest('.nv'); if (b) go(b.dataset.view); };
document.addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) go(g.dataset.go); });

/* ===== Analisis ===== */
const paid = o => o.status === 'Selesai';
const live = o => o.status !== 'Dibatalkan';
const tot = o => Number(o.total) || 0;
const sum = a => a.reduce((x, o) => x + tot(o), 0);
const within = (o, days, back = 0) => { const end = Date.now() - back * days * DAY, t = new Date(o.createdAt).getTime() || 0; return t > end - days * DAY && t <= end; };
const parseItems = o => { try { const a = JSON.parse(o.items || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const RANGES = [[7, '7H'], [30, '30H'], [180, '6B'], [365, '1T']];
const RLABEL = { 7: '7 hari terakhir', 30: '30 hari terakhir', 180: '6 bulan terakhir', 365: '1 tahun terakhir' };
function renderPills() { $$('.pills[data-range]').forEach(p => p.innerHTML = RANGES.map(([d, l]) => `<button type="button" data-r="${d}" class="${d === range ? 'on' : ''}">${l}</button>`).join('')); }
document.addEventListener('click', e => { const b = e.target.closest('.pills[data-range] button'); if (b) { range = +b.dataset.r; renderPills(); renderDash(); renderAnalysis(); } });

function series(days) {
  const out = [], now = new Date(), monthly = days > 31;
  if (!monthly) for (let i = days - 1; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i); out.push({ k: d.toDateString(), label: d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }), v: 0 }); }
  else for (let i = Math.round(days / 30) - 1; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); out.push({ k: d.getFullYear() + '-' + d.getMonth(), label: d.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' }), v: 0 }); }
  S.orders.filter(paid).forEach(o => {
    const d = new Date(o.createdAt); if (isNaN(d)) return;
    const b = out.find(x => x.k === (monthly ? d.getFullYear() + '-' + d.getMonth() : d.toDateString())); if (b) b.v += tot(o);
  });
  return out;
}
function drawChart(el, ser) {
  const W = Math.max(300, Math.min(800, Math.round(el.clientWidth || 800))), H = W < 520 ? 210 : 250, P = { l: W < 520 ? 44 : 52, r: 12, t: 16, b: 28 }, max = Math.max(0, ...ser.map(s => s.v));
  if (!max) { el.innerHTML = '<p class="muted center">Belum ada pendapatan pada periode ini. Pesanan dihitung setelah berstatus Selesai.</p>'; return; }
  const p10 = Math.pow(10, Math.floor(Math.log10(max))), top = Math.ceil(max / p10 * 2) / 2 * p10;
  const X = i => P.l + i * (W - P.l - P.r) / Math.max(1, ser.length - 1), Y = v => P.t + (1 - v / top) * (H - P.t - P.b);
  const pts = ser.map((s, i) => [X(i), Y(s.v)]);
  let d = 'M' + pts[0].join(',');
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], cx = (x0 + x1) / 2; d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`; }
  const last = pts[pts.length - 1], first = pts[0], step = Math.ceil(ser.length / 8), gid = 'g' + Math.random().toString(36).slice(2, 7);
  const grid = [0, .25, .5, .75, 1].map(t => `<line x1="${P.l}" x2="${W - P.r}" y1="${Y(top * t)}" y2="${Y(top * t)}" class="gl"/><text x="${P.l - 8}" y="${Y(top * t) + 4}" text-anchor="end">${short(top * t)}</text>`).join('');
  const xl = ser.map((s, i) => i % step === 0 ? `<text x="${X(i)}" y="${H - 8}" text-anchor="middle">${esc(s.label)}</text>` : '').join('');
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik pendapatan"><defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e5283c" stop-opacity=".45"/><stop offset="1" stop-color="#e5283c" stop-opacity="0"/></linearGradient></defs>${grid}${xl}<path d="${d} L${last[0]},${H - P.b} L${first[0]},${H - P.b} Z" fill="url(#${gid})"/><path d="${d}" fill="none" stroke="#e5283c" stroke-width="2.5" stroke-linecap="round"/><circle class="dot" r="5" cx="-20" cy="-20"/></svg><div class="tip" hidden></div>`;
  const svg = $('svg', el), dot = $('.dot', el), tip = $('.tip', el);
  svg.addEventListener('mousemove', ev => {
    const r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W;
    const i = Math.max(0, Math.min(ser.length - 1, Math.round((x - P.l) / ((W - P.l - P.r) / Math.max(1, ser.length - 1)))));
    dot.setAttribute('cx', pts[i][0]); dot.setAttribute('cy', pts[i][1]);
    tip.hidden = false; tip.innerHTML = `<b>${money(ser[i].v)}</b><br><small>${esc(ser[i].label)}</small>`;
    tip.style.left = pts[i][0] / W * r.width + 'px'; tip.style.top = pts[i][1] / H * r.height + 'px';
  });
  svg.addEventListener('mouseleave', () => { tip.hidden = true; dot.setAttribute('cx', -20); });
}
function drawCharts() {
  if (!$('#v-dash').hidden) drawChart($('#chart1'), series(range));
  if (!$('#v-analysis').hidden) drawChart($('#chart2'), series(range));
}
addEventListener('resize', () => { if (Math.abs(innerWidth - lastW) < 40) return; lastW = innerWidth; clearTimeout(drawCharts.t); drawCharts.t = setTimeout(() => { if (!$('#app').hidden) drawCharts(); }, 200); });
function topProjects(days) {
  const m = {};
  S.orders.filter(o => paid(o) && within(o, days)).forEach(o => parseItems(o).forEach(i => { const r = m[i.title] = m[i.title] || { title: i.title, qty: 0, rev: 0 }; r.qty += +i.qty || 0; r.rev += (+i.price || 0) * (+i.qty || 0); }));
  return Object.values(m).sort((a, b) => b.rev - a.rev);
}
function recap() {
  const now = new Date(), rows = [];
  for (let i = 11; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); rows.push({ k: d.getFullYear() + '-' + d.getMonth(), label: d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' }), n: 0, done: 0, rev: 0, disc: 0 }); }
  S.orders.forEach(o => {
    const d = new Date(o.createdAt), r = rows.find(x => x.k === d.getFullYear() + '-' + d.getMonth());
    if (!r || !live(o)) return; r.n++; r.disc += Number(o.discount) || 0; if (paid(o)) { r.done++; r.rev += tot(o); }
  });
  return rows.reverse();
}
function meters(list, empty) {
  const max = Math.max(1, ...list.map(x => x.rev));
  return list.map(x => `<div class="tl"><div><b>${esc(x.title)}</b><span>${money(x.rev)}</span></div><small>${x.qty} terjual</small><div class="meter"><i style="width:${Math.round(x.rev / max * 100)}%"></i></div></div>`).join('') || `<p class="muted small">${empty}</p>`;
}
const vState = v => String(v.active) === 'false' ? ['Nonaktif', 'Dibatalkan'] : (v.expires && new Date(String(v.expires).slice(0, 10) + 'T23:59:59') < new Date()) ? ['Kedaluwarsa', 'Dibatalkan'] : (+v.maxUses > 0 && +v.used >= +v.maxUses) ? ['Habis', 'Dibatalkan'] : ['Aktif', 'Selesai'];

function renderDash() {
  const cur = sum(S.orders.filter(o => paid(o) && within(o, range))), prv = sum(S.orders.filter(o => paid(o) && within(o, range, 1)));
  const delta = prv ? Math.round((cur - prv) / prv * 100) : null;
  $('#kRev').innerHTML = `<h3>Total pendapatan</h3><div class="big-n">${money(cur)}</div><p class="muted small">${RLABEL[range]} · ${delta === null ? 'belum ada pembanding' : `<span class="delta ${delta >= 0 ? 'up' : 'down'}">${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)}%</span> dibanding periode sebelumnya`}</p>`;
  const act = S.vouchers.filter(v => vState(v)[0] === 'Aktif').length;
  $('#kPromo').innerHTML = `<h3>Promo & voucher</h3><p class="muted small">Buat kode potongan harga untuk menarik pemesan.</p><div class="big-n">${act}</div><p class="muted small">voucher aktif</p><button class="btn primary sm" data-go="vouchers" type="button">Kelola voucher</button>`;
  $('#kTop').innerHTML = `<h3>Karya terlaris</h3>${meters(topProjects(range).slice(0, 5), 'Belum ada penjualan pada periode ini.')}`;
  const c = st => S.orders.filter(o => (o.status || 'Baru') === st).length;
  $('#kStat').innerHTML = `<h3>Status pesanan</h3><div class="tiles">${['Baru', 'Diproses', 'Selesai', 'Dibatalkan'].map(s => `<div class="tile" data-go="orders"><b>${c(s)}</b><span>${s}</span></div>`).join('')}</div>`;
  drawChart($('#chart1'), series(range));
  $('#recent').innerHTML = S.orders.slice(0, 5).map(o => orderRow(o, false)).join('') || '<p class="muted">Belum ada pesanan.</p>';
}
function renderAnalysis() {
  const inR = S.orders.filter(o => within(o, range)), done = inR.filter(paid), open = inR.filter(o => ['Baru', 'Diproses'].includes(o.status || 'Baru'));
  const disc = inR.filter(live).reduce((a, o) => a + (Number(o.discount) || 0), 0), valid = inR.filter(live).length;
  const rated = S.reviews.filter(r => r.status === 'Disetujui'), avg = rated.length ? rated.reduce((a, r) => a + (+r.rating || 0), 0) / rated.length : 0;
  const k = [['Pendapatan (selesai)', money(sum(done))], ['Dalam proses', money(sum(open))], ['Pesanan masuk', inR.length], ['Rata-rata per pesanan', money(done.length ? sum(done) / done.length : 0)], ['Diskon diberikan', money(disc)], ['Tingkat selesai', valid ? Math.round(done.length / valid * 100) + '%' : '0%'], ['Rating rata-rata', rated.length ? avg.toFixed(1) + ' ★ (' + rated.length + ')' : '—']];
  $('#kpis').innerHTML = k.map(([l, v]) => `<div class="glass"><span>${l}</span><div class="big-n">${v}</div></div>`).join('');
  drawChart($('#chart2'), series(range));
  $('#byProject').innerHTML = meters(topProjects(range), 'Belum ada penjualan pada periode ini.');
  $('#byVoucher').innerHTML = S.vouchers.map(v => {
    const us = S.orders.filter(o => live(o) && String(o.voucher).toUpperCase() === String(v.code).toUpperCase());
    return `<div class="tl"><div><b>${esc(v.code)}</b><span>${us.length}× dipakai</span></div><small>Potongan total ${money(us.reduce((a, o) => a + (Number(o.discount) || 0), 0))} · ${vState(v)[0]}</small></div>`;
  }).join('') || '<p class="muted small">Belum ada voucher.</p>';
  $('#recap').innerHTML = '<thead><tr><th>Bulan</th><th class="r">Pesanan</th><th class="r">Selesai</th><th class="r">Pendapatan</th><th class="r">Diskon</th></tr></thead><tbody>' +
    recap().map(r => `<tr><td>${esc(r.label)}</td><td class="r">${r.n}</td><td class="r">${r.done}</td><td class="r">${money(r.rev)}</td><td class="r">${money(r.disc)}</td></tr>`).join('') + '</tbody>';
}
const csvCell = v => { v = String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
function downloadCsv(name, rows) {
  const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(csvCell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$('#csvBtn').onclick = () => downloadCsv('rekap-penjualan.csv', [['Bulan', 'Pesanan', 'Selesai', 'Pendapatan', 'Diskon'], ...recap().map(r => [r.label, r.n, r.done, r.rev, r.disc])]);

/* ===== Render daftar ===== */
const STATUS = ['Baru', 'Diproses', 'Selesai', 'Dibatalkan'];
const sel = (opts, cur, act) => `<select data-act="${act}">${opts.map(s => `<option ${s === cur ? 'selected' : ''}>${s}</option>`).join('')}</select>`;
const itemTxt = i => Number(i.price) > 0 ? (Number(i.base) > Number(i.price) ? `<s>${money(i.base * i.qty)}</s> ` : '') + money(i.price * i.qty) : 'harga menyusul';
function orderRow(o, actions) {
  const items = parseItems(o), st = o.status || 'Baru', num = waNum(o.contact);
  const reply = `Halo ${o.name}, terima kasih sudah memesan${items.length ? ' (pesanan ' + oid(o.id) + ')' : ''}. Saya ingin berdiskusi lebih lanjut.`;
  return `<article class="row" data-id="${esc(o.id)}"><div class="grow">
    <b>${esc(o.name)}</b><span class="badge s-${esc(st)}">${esc(st)}</span>
    <small>${oid(o.id)} · ${esc(o.type)} · ${date(o.createdAt)}${o.budget ? ' · ' + esc(o.budget) : ''}</small>
    ${items.length ? `<ul class="its">${items.map(i => `<li>${esc(i.title)} ×${i.qty} <span>${itemTxt(i)}</span></li>`).join('')}</ul>` : ''}
    ${tot(o) || items.length ? `<div class="osum">${+o.discount ? `Voucher ${esc(o.voucher)}: −${money(o.discount)} · ` : ''}<b>Total ${money(o.total)}</b></div>` : ''}
    ${o.message ? `<p>${esc(o.message)}</p>` : ''}<small>Kontak: ${esc(o.contact)}</small></div>
    ${actions ? `<div class="acts">${sel(STATUS, st, 'status')}${num.length >= 8 ? `<a class="btn ghost sm" target="_blank" rel="noopener" href="https://wa.me/${num}?text=${encodeURIComponent(reply)}">Balas WA</a>` : ''}<button class="btn ghost sm" data-act="total">Atur total</button><button class="btn ghost sm danger" data-act="del">Hapus</button></div>` : ''}</article>`;
}
function renderOrders() {
  const f = $('#orderFilter').value;
  $('#orderList').innerHTML = S.orders.filter(o => !f || (o.status || 'Baru') === f).map(o => orderRow(o, true)).join('') || '<p class="muted">Tidak ada pesanan.</p>';
}
function renderAsks() {
  $('#askList').innerHTML = S.inquiries.slice().reverse().map(q => {
    const st = q.status || 'Baru', num = waNum(q.contact);
    return `<article class="row" data-id="${esc(q.id)}"><div class="grow"><b>${esc(q.name)}</b><span class="badge s-${esc(st)}">${esc(st)}</span><small>${date(q.createdAt)} · Kontak: ${esc(q.contact)}</small><p>${esc(q.question)}</p></div>
    <div class="acts">${sel(['Baru', 'Dijawab'], st, 'status')}${num.length >= 8 ? `<a class="btn ghost sm" target="_blank" rel="noopener" href="https://wa.me/${num}?text=${encodeURIComponent('Halo ' + q.name + ', terima kasih atas pertanyaannya. ')}">Jawab via WA</a>` : ''}<button class="btn ghost sm danger" data-act="del">Hapus</button></div></article>`;
  }).join('') || '<p class="muted">Belum ada pertanyaan masuk.</p>';
}
function renderReviews() {
  $('#reviewList').innerHTML = S.reviews.slice().reverse().map(r => {
    const st = r.status || 'Menunggu', n = Math.max(1, Math.min(5, +r.rating || 1));
    return `<article class="row" data-id="${esc(r.id)}"><div class="grow"><b>${esc(r.name)}</b><span class="badge s-${esc(st)}">${esc(st)}</span><div class="stars-v">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</div><small>${date(r.createdAt)}${r.project ? ' · ' + esc(r.project) : ''}</small><p>${esc(r.text)}</p></div>
    <div class="acts">${sel(['Menunggu', 'Disetujui', 'Ditolak'], st, 'status')}<button class="btn ghost sm danger" data-act="del">Hapus</button></div></article>`;
  }).join('') || '<p class="muted">Belum ada testimoni. Yang disetujui akan tampil di website.</p>';
}
function renderVouchers() {
  $('#voucherList').innerHTML = S.vouchers.map(v => {
    const [lb, cls] = vState(v), off = String(v.active) === 'false';
    return `<article class="row" data-id="${esc(v.id)}"><div class="grow"><b>${esc(v.code)}</b><span class="badge s-${cls}">${lb}</span>
    <small>${v.type === 'percent' ? 'Diskon ' + (+v.value) + '%' : 'Potongan ' + money(v.value)} · min. belanja ${money(v.minTotal)}</small>
    <small>Dipakai ${+v.used || 0}${+v.maxUses > 0 ? ' / ' + v.maxUses : ' (tanpa batas)'}${v.expires ? ' · berlaku s.d. ' + date(String(v.expires).slice(0, 10)) : ''}</small></div>
    <div class="acts"><button class="btn ghost sm" data-act="edit">Edit</button><button class="btn ghost sm" data-act="toggle">${off ? 'Aktifkan' : 'Nonaktifkan'}</button><button class="btn ghost sm danger" data-act="del">Hapus</button></div></article>`;
  }).join('') || '<p class="muted">Belum ada voucher. Buat kode promo pertama Anda di atas.</p>';
}
function renderProjects() {
  $('#projectList').innerHTML = S.projects.map(p => {
    const pi = D.priceInfo(p);
    const txt = !pi.base ? 'Belum ada harga · konsumen tetap bisa memasukkan ke keranjang, harga disepakati via WhatsApp'
      : pi.promo ? `<s>${money(pi.base)}</s> → <b>${money(pi.price)}</b> · promo −${pi.pct}%${pi.label ? ' “' + esc(pi.label) + '”' : ''}${pi.ends ? ' s.d. ' + date(pi.ends + 'T00:00:00') : ''}`
      : money(pi.base) + (p.promoType ? ' · promo belum aktif / sudah berakhir' : '');
    return `<article class="row" data-id="${esc(p.id)}">
    ${imgSrc(p.image) ? `<img class="th" src="${esc(imgSrc(p.image))}" alt="">` : '<span class="th"></span>'}
    <div class="grow"><b>${esc(p.title)}</b><span class="badge">${esc(p.category)}</span><small>${txt}</small></div>
    <div class="acts"><button class="btn ghost sm" data-act="edit">Atur harga & promo</button><button class="btn ghost sm danger" data-act="del">Hapus</button></div></article>`;
  }).join('') || '<p class="muted">Belum ada karya.</p>';
}
const iconHtml = v => imgSrc(v) ? `<img class="sk-ic" src="${esc(imgSrc(v))}" alt="">` : esc(v || '');
function renderSkills() {
  $('#skillList').innerHTML = S.skills.map(k => `<article class="row" data-id="${esc(k.id)}"><div class="grow"><b>${iconHtml(k.icon)} ${esc(k.name)}</b></div>
    <div class="acts"><button class="btn ghost sm" data-act="edit">Edit</button><button class="btn ghost sm danger" data-act="del">Hapus</button></div></article>`).join('') || '<p class="muted">Belum ada skill.</p>';
}
const norm = o => { const d = digits(o.contact); return d.length >= 8 ? d.replace(/^0/, '62') : String(o.contact).trim().toLowerCase() + '|' + String(o.name).trim().toLowerCase(); };
const orderItemsTxt = o => { const it = parseItems(o); return it.length ? it.map(i => `${i.title} ×${i.qty}`).join(', ') : `Pesanan custom: ${o.type || '-'}`; };
const waLink = c => { const n = waNum(c); return n.length >= 8 ? `<a href="https://wa.me/${n}" target="_blank" rel="noopener">${esc(c)}</a>` : esc(c); };
function customers() {
  const m = new Map();
  S.orders.forEach(o => {
    const k = norm(o), c = m.get(k) || { name: o.name, contact: o.contact, n: 0, total: 0, last: 0, items: {} }, t = new Date(o.createdAt).getTime() || 0;
    if (t >= c.last) { c.last = t; c.name = o.name; c.contact = o.contact; }
    c.n++;
    if (live(o)) { c.total += tot(o); parseItems(o).forEach(i => { c.items[i.title] = (c.items[i.title] || 0) + (+i.qty || 0); }); }
    m.set(k, c);
  });
  return [...m.values()].sort((a, b) => b.last - a.last);
}
function renderCustomers() {
  const q = ($('#custQ').value || '').trim().toLowerCase(), hit = t => !q || String(t).toLowerCase().includes(q);
  const cs = customers().filter(c => hit(c.name + ' ' + c.contact + ' ' + Object.keys(c.items).join(' ')));
  const its = c => Object.entries(c.items).map(([t, n]) => `${esc(t)} ×${n}`).join('<br>') || '<span class="muted">—</span>';
  $('#custTbl').innerHTML = '<thead><tr><th>Konsumen</th><th>Kontak</th><th class="r">Pesanan</th><th>Item di keranjang</th><th class="r">Total belanja</th><th>Terakhir</th></tr></thead><tbody>' +
    (cs.map(c => `<tr><td><b>${esc(c.name)}</b></td><td>${waLink(c.contact)}</td><td class="r">${c.n}</td><td class="wrapc">${its(c)}</td><td class="r">${money(c.total)}</td><td>${date(c.last)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">Belum ada konsumen.</td></tr>') + '</tbody>';
  const os = S.orders.filter(o => hit(o.name + ' ' + o.contact + ' ' + oid(o.id) + ' ' + orderItemsTxt(o)));
  $('#cartTbl').innerHTML = '<thead><tr><th>Tanggal</th><th>Kode</th><th>Konsumen</th><th>Kontak</th><th>Isi keranjang</th><th class="r">Subtotal</th><th class="r">Diskon</th><th class="r">Total</th><th>Status</th></tr></thead><tbody>' +
    (os.map(o => { const st = o.status || 'Baru', its2 = parseItems(o); return `<tr><td>${date(o.createdAt)}</td><td>${oid(o.id)}</td><td><b>${esc(o.name)}</b></td><td>${waLink(o.contact)}</td>
      <td class="wrapc">${its2.length ? its2.map(i => `${esc(i.title)} ×${i.qty}${Number(i.price) > 0 ? '' : ' <i>(harga menyusul)</i>'}`).join('<br>') : `<i>Pesanan custom: ${esc(o.type || '-')}</i>`}</td>
      <td class="r">${money(o.subtotal)}</td><td class="r">${+o.discount ? '−' + money(o.discount) + (o.voucher ? ' <small>(' + esc(o.voucher) + ')</small>' : '') : '—'}</td><td class="r"><b>${money(o.total)}</b></td><td><span class="badge s-${esc(st)}">${esc(st)}</span></td></tr>`; }).join('') || '<tr><td colspan="9" class="muted">Belum ada pesanan.</td></tr>') + '</tbody>';
}
$('#custQ').oninput = renderCustomers;
$('#custCsv').onclick = () => downloadCsv('rekap-konsumen.csv', [['Tanggal', 'Kode', 'Konsumen', 'Kontak', 'Isi keranjang', 'Subtotal', 'Diskon', 'Voucher', 'Total', 'Status'],
  ...S.orders.map(o => [date(o.createdAt), oid(o.id), o.name, o.contact, orderItemsTxt(o), Number(o.subtotal) || 0, Number(o.discount) || 0, o.voucher || '', tot(o), o.status || 'Baru'])]);

/* Nama & logo (sidebar, avatar, judul tab) — selalu mengikuti pengaturan terbaru */
function renderBrand() {
  const st = S.settings || {}, name = st.name || CONFIG.profile.name, lg = imgSrc(st.logo), ph = imgSrc(st.photo);
  $('#brandMark').innerHTML = lg ? `<img src="${esc(lg)}" alt="${esc(name)}">` : esc(st.logotext || 'F.');
  $('#brandSub').textContent = 'Panel admin · ' + name;
  $('#avatar').innerHTML = ph ? `<img src="${esc(ph)}" alt="">` : esc((name || 'F')[0].toUpperCase());
  $('#sub').textContent = `Selamat datang, ${name} · ${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`;
  document.title = 'Panel Admin — ' + name;
  if (lg) { let f = document.querySelector('link[rel=icon]'); if (!f) { f = document.createElement('link'); f.rel = 'icon'; document.head.append(f); } f.href = lg; }
}
function renderAll() {
  const bd = (v, n) => { const b = $('#bd-' + v); b.hidden = !n; b.textContent = n; };
  bd('orders', S.orders.filter(o => (o.status || 'Baru') === 'Baru').length);
  bd('asks', S.inquiries.filter(q => (q.status || 'Baru') === 'Baru').length);
  bd('reviews', S.reviews.filter(r => r.status === 'Menunggu').length);
  renderPills(); renderBrand(); renderDash(); renderAnalysis(); renderOrders(); renderCustomers(); renderAsks(); renderReviews(); renderVouchers(); renderProjects(); renderSkills(); fillHome();
}
const idOf = e => e.target.closest('[data-id]')?.dataset.id;

/* Aksi daftar: status, hapus */
function listActions(sel0, upd, del, label) {
  $(sel0).addEventListener('change', e => { if (e.target.dataset.act === 'status') run(null, async () => { await upd(idOf(e), { status: e.target.value }, key); await refresh(); }, 'Status diperbarui'); });
  $(sel0).addEventListener('click', e => { if (e.target.dataset.act === 'del' && confirm('Hapus ' + label + ' ini?')) run(e.target, async () => { await del(idOf(e), key); await refresh(); }, 'Dihapus'); });
}
$('#orderFilter').onchange = renderOrders;
listActions('#orderList', D.updateOrder, D.deleteOrder, 'pesanan');
$('#orderList').addEventListener('click', e => {
  if (e.target.dataset.act !== 'total') return;
  const id = idOf(e), o = S.orders.find(x => String(x.id) === String(id)); if (!o) return;
  const v = prompt('Atur total pesanan (Rp, setelah diskon). Berguna bila ada item yang harganya disepakati lewat WhatsApp:', String(tot(o) || ''));
  if (v === null) return;
  const n = digits(v); if (!n) return toast('Masukkan angka yang valid');
  run(e.target, async () => { await D.updateOrder(id, { subtotal: String(+n + (Number(o.discount) || 0)), total: n }, key); await refresh(); }, 'Total diperbarui');
});

/* Menu seluler (HP): sidebar menjadi laci geser */
const side = $('.side');
function toggleSide(on) { side.classList.toggle('open', on); $('#sideScrim').hidden = !on; document.body.classList.toggle('noscroll', on); }
$('#menuBtn').onclick = () => toggleSide(!side.classList.contains('open'));
$('#sideScrim').onclick = () => toggleSide(false);
addEventListener('keydown', e => { if (e.key === 'Escape') toggleSide(false); });
listActions('#askList', D.updateInquiry, D.deleteInquiry, 'pertanyaan');
listActions('#reviewList', D.updateReview, D.deleteReview, 'testimoni');

/* ===== Upload gambar: dikompres di browser lalu dikirim ===== */
/* Hapus latar polos: isi-banjir dari tepi gambar, lalu tepi dilembutkan. Mengembalikan false bila latar tidak seragam. */
function removeBg(x, w, h, tol) {
  const img = x.getImageData(0, 0, w, h), d = img.data;
  const cs = [0, (w - 1) * 4, (h - 1) * w * 4, ((h - 1) * w + w - 1) * 4];
  if (d[cs[0] + 3] < 250) return true; // sudah transparan
  const bg = [0, 1, 2].map(k => cs.reduce((a, i) => a + d[i + k], 0) / 4);
  const dist = i => Math.hypot(d[i] - bg[0], d[i + 1] - bg[1], d[i + 2] - bg[2]);
  if (cs.some(i => dist(i) > tol * 1.5)) return false;
  const gone = new Uint8Array(w * h), st = [];
  const push = (px, py) => { const p = py * w + px; if (!gone[p] && dist(p * 4) <= tol) { gone[p] = 1; st.push(p); } };
  for (let i = 0; i < w; i++) { push(i, 0); push(i, h - 1); }
  for (let j = 0; j < h; j++) { push(0, j); push(w - 1, j); }
  while (st.length) {
    const p = st.pop(), px = p % w, py = (p / w) | 0;
    if (px > 0) push(px - 1, py); if (px < w - 1) push(px + 1, py); if (py > 0) push(px, py - 1); if (py < h - 1) push(px, py + 1);
  }
  for (let p = 0; p < w * h; p++) {
    if (gone[p]) { d[p * 4 + 3] = 0; continue; }
    const px = p % w, py = (p / w) | 0;
    if ((px > 0 && gone[p - 1]) || (px < w - 1 && gone[p + 1]) || (py > 0 && gone[p - w]) || (py < h - 1 && gone[p + w]))
      d[p * 4 + 3] = Math.min(255, 255 * dist(p * 4) / (tol * 2));
  }
  x.putImageData(img, 0, 0); return true;
}
function compress(file, max, type, opts) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const im = new Image(); im.onload = () => {
      const W = im.naturalWidth || 300, H = im.naturalHeight || 300, s = Math.min(1, max / Math.max(W, H)), c = document.createElement('canvas');
      c.width = Math.round(W * s); c.height = Math.round(H * s);
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, c.width, c.height);
      if (opts && opts.rmbg && !removeBg(x, c.width, c.height, opts.tol)) toast('Latar belakang tidak seragam, jadi tidak dihapus');
      res(c.toDataURL(type || 'image/jpeg', .85));
    }; im.onerror = () => rej(new Error('File bukan gambar yang valid')); im.src = r.result; };
    r.onerror = () => rej(new Error('Gagal membaca file')); r.readAsDataURL(file);
  });
}
function bindUpload(input, form, max, after, field, type, optsFn) {
  input.onchange = () => { const f = input.files[0]; if (!f) return;
    run(null, async () => {
      toast('Mengunggah…'); const url = await D.uploadImage(await compress(f, max, type, optsFn && optsFn()), key);
      form.elements[field].value = url; if (after) after(url);
    }, 'Gambar siap, klik Simpan'); input.value = ''; };
}

/* ===== Beranda ===== */
const hf = $('#homeForm');
const photoOpts = () => ({ rmbg: $('#rmBg').checked, tol: +$('#rmTol').value });
let soc = [];
function showLogo(v) { $('#logoPrev').innerHTML = imgSrc(v) ? `<img src="${esc(imgSrc(v))}" alt="">` : esc(hf.elements.logotext.value || 'F.'); }
function renderSoc() {
  const opts = Object.entries(Social.icons).map(([k, v]) => `<option value="${k}">${esc(v.name)}</option>`).join('') + '<option value="custom">Kustom (unggah ikon)</option>';
  $('#socList').innerHTML = soc.map((s, i) => `<div class="soc-row" data-i="${i}">
    <span class="soc-ic">${Social.html(s)}</span>
    <select data-f="type">${opts.replace(`value="${s.type}"`, `value="${s.type}" selected`)}</select>
    <input data-f="url" value="${esc(s.url)}" placeholder="${s.type === 'gmail' ? 'nama@email.com' : 'https://…'}">
    ${s.type === 'custom' ? `<input data-f="name" value="${esc(s.name || '')}" placeholder="Nama" style="max-width:120px"><label class="mini">Ikon <input type="file" data-f="file" accept="image/*"></label>` : ''}
    <button type="button" class="icon-btn" data-f="del" aria-label="Hapus">✕</button></div>`).join('') || '<p class="muted small">Belum ada media sosial.</p>';
}
$('#socList').addEventListener('input', e => { const r = e.target.closest('.soc-row'), f = e.target.dataset.f; if (r && (f === 'url' || f === 'name')) soc[r.dataset.i][f] = e.target.value; });
$('#socList').addEventListener('change', e => {
  const r = e.target.closest('.soc-row'); if (!r) return; const s = soc[r.dataset.i], f = e.target.dataset.f; hf.dataset.dirty = 1;
  if (f === 'type') { s.type = e.target.value; renderSoc(); }
  if (f === 'file' && e.target.files[0]) run(null, async () => { s.icon = await D.uploadImage(await compress(e.target.files[0], 128, 'image/png'), key); renderSoc(); }, 'Ikon siap');
});
$('#socList').addEventListener('click', e => { if (e.target.dataset.f === 'del') { soc.splice(e.target.closest('.soc-row').dataset.i, 1); hf.dataset.dirty = 1; renderSoc(); } });
$('#socAdd').onclick = () => { soc.push({ type: 'instagram', url: '' }); hf.dataset.dirty = 1; renderSoc(); };

function fillHome() {
  if (hf.dataset.dirty) return;
  const c = CONFIG.profile, def = { name: c.name, role: c.role, tagline: c.tagline, about: c.about, wa: CONFIG.WA_NUMBER, logotext: 'F.' };
  ['photo', 'logo', 'logotext', 'name', 'role', 'tagline', 'about', 'wa'].forEach(k => { hf.elements[k].value = S.settings[k] !== undefined ? S.settings[k] : (def[k] || ''); });
  soc = Social.resolve(S.settings, CONFIG).map(x => ({ ...x })); renderSoc(); showLogo(hf.elements.logo.value);
  $('#photoPrev').style.visibility = ''; $('#photoPrev').src = imgSrc(hf.elements.photo.value) || 'assets/profile.jpg';
}
hf.oninput = e => {
  hf.dataset.dirty = 1;
  if (e.target.name === 'photo') $('#photoPrev').src = imgSrc(e.target.value) || 'assets/profile.jpg';
  if (e.target.name === 'logo' || e.target.name === 'logotext') showLogo(hf.elements.logo.value);
};
bindUpload($('#photoFile'), hf, 900, u => { $('#photoPrev').style.visibility = ''; $('#photoPrev').src = u; hf.dataset.dirty = 1; }, 'photo', 'image/webp', photoOpts);
bindUpload($('#logoFile'), hf, 320, u => { showLogo(u); hf.dataset.dirty = 1; }, 'logo', 'image/png', photoOpts);
$('#logoClear').onclick = () => { hf.elements.logo.value = ''; showLogo(''); hf.dataset.dirty = 1; };
hf.onsubmit = e => {
  e.preventDefault();
  hf.elements.socials.value = JSON.stringify(soc.filter(s => s.url && s.url.trim()));
  const sent = Object.fromEntries(new FormData(hf));
  run(hf.querySelector('.btn.primary'), async () => {
    const got = (await D.saveSettings(sent, key)) || {};
    const lost = Object.keys(sent).filter(k => sent[k].trim() !== '' && String(got[k] ?? '').trim() !== sent[k].trim());
    S.settings = { ...S.settings, ...got };
    if (lost.length) { warn('Server tidak menyimpan: ' + lost.join(', ') + '. ' + OUTDATED + ' Isian Anda masih ada di form ini, jadi tinggal klik Simpan lagi setelah server diperbarui.'); toast('Sebagian belum tersimpan'); return; }
    warn(''); delete hf.dataset.dirty; renderAll(); toast('Beranda disimpan');
  });
};

/* ===== CRUD: karya, skill, voucher ===== */
function crud(o) {
  const f = $(o.form), reset = () => { f.reset(); f.elements.id.value = ''; $(o.title).textContent = o.t[0]; if (o.onReset) o.onReset(); };
  $(o.cancel).onclick = reset;
  f.onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f)), id = d.id; delete d.id; if (o.pre) o.pre(d, f);
    run(f.querySelector('.btn.primary'), async () => { id ? await o.upd(id, d, key) : await o.add(d, key); reset(); await refresh(); }, o.ok);
  };
  $(o.list).onclick = e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const id = idOf(e), item = o.get().find(x => String(x.id) === String(id)); if (!item) return;
    if (b.dataset.act === 'edit') {
      Object.keys(item).forEach(k => { const el = f.elements[k]; if (el && el.type !== 'file' && el.type !== 'checkbox') el.value = item[k] ?? ''; });
      if (o.fill) o.fill(item, f);
      $(o.title).textContent = o.t[1]; f.scrollIntoView({ behavior: 'smooth' });
    }
    if (b.dataset.act === 'del' && confirm('Hapus data ini?')) run(b, async () => { await o.del(id, key); await refresh(); }, 'Dihapus');
    if (b.dataset.act === 'toggle' && o.toggle) run(b, async () => { await o.toggle(item); await refresh(); }, 'Diperbarui');
  };
}
function promoPreview() {
  const f = $('#projectForm'), pi = D.priceInfo({ price: digits(f.elements.price.value), promoType: f.elements.promoType.value, promoValue: digits(f.elements.promoValue.value), promoEnds: f.elements.promoEnds.value });
  $('#promoPreview').textContent = !pi.base ? 'Tanpa harga: konsumen tetap bisa memasukkan karya ke keranjang, harga disepakati via WhatsApp.'
    : pi.promo ? `Tampil di website: ${money(pi.base)} → ${money(pi.price)} (hemat ${money(pi.off)}, −${pi.pct}%)`
    : `Tampil di website: ${money(pi.base)}${f.elements.promoType.value ? ' (promo belum aktif atau sudah berakhir)' : ''}`;
}
['input', 'change'].forEach(ev => $('#projectForm').addEventListener(ev, promoPreview));
crud({
  form: '#projectForm', list: '#projectList', title: '#projectFormTitle', cancel: '#projectCancel', t: ['Tambah karya', 'Edit karya, harga & promo'], ok: 'Karya disimpan',
  get: () => S.projects, add: D.addProject, upd: D.updateProject, del: D.deleteProject,
  pre: d => {
    d.price = digits(d.price); d.promoValue = digits(d.promoValue);
    if (!d.promoType || !d.price || !+d.promoValue) { d.promoType = ''; d.promoValue = ''; d.promoEnds = ''; d.promoLabel = ''; }
    else if (d.promoType === 'percent') d.promoValue = String(Math.max(1, Math.min(100, +d.promoValue)));
    else d.promoValue = String(Math.min(+d.price, +d.promoValue));
  },
  fill: (p, f) => { f.elements.promoEnds.value = String(p.promoEnds || '').slice(0, 10); promoPreview(); },
  onReset: () => setTimeout(promoPreview, 0)
});
setTimeout(promoPreview, 0);
crud({ form: '#skillForm', list: '#skillList', title: '#skillFormTitle', cancel: '#skillCancel', t: ['Tambah skill', 'Edit skill'], ok: 'Skill disimpan', get: () => S.skills, add: D.addSkill, upd: D.updateSkill, del: D.deleteSkill });
crud({
  form: '#voucherForm', list: '#voucherList', title: '#voucherFormTitle', cancel: '#voucherCancel', t: ['Buat voucher promo', 'Edit voucher'], ok: 'Voucher disimpan',
  get: () => S.vouchers, add: D.addVoucher, upd: D.updateVoucher, del: D.deleteVoucher,
  pre: (d, f) => {
    d.active = f.elements.active.checked ? 'true' : 'false'; d.code = String(d.code).toUpperCase().replace(/\s+/g, '');
    d.value = digits(d.value); d.minTotal = digits(d.minTotal) || '0'; d.maxUses = digits(d.maxUses) || '0';
    if (d.type === 'percent') d.value = String(Math.max(1, Math.min(100, +d.value || 0)));
  },
  fill: (v, f) => { f.elements.active.checked = String(v.active) !== 'false'; f.elements.expires.value = String(v.expires || '').slice(0, 10); },
  onReset: () => { $('#voucherForm').elements.active.checked = true; },
  toggle: v => D.updateVoucher(v.id, { active: String(v.active) === 'false' ? 'true' : 'false' }, key)
});
bindUpload($('#projectFile'), $('#projectForm'), 1200, null, 'image');

/* Logo skill: PNG agar latar transparan tetap terjaga */
function showIcon(v) { $('#iconPrev').innerHTML = imgSrc(v) ? `<img src="${esc(imgSrc(v))}" alt="">` : esc((v || '?').slice(0, 4)); }
const sf = $('#skillForm');
bindUpload($('#skillFile'), sf, 192, showIcon, 'icon', 'image/png');
sf.elements.icon.addEventListener('input', () => showIcon(sf.elements.icon.value));
sf.addEventListener('reset', () => setTimeout(() => showIcon(''), 0));
$('#skillList').addEventListener('click', e => { if (e.target.dataset.act === 'edit') setTimeout(() => showIcon(sf.elements.icon.value), 0); });

/* ===== Database ===== */
const LS = 'portfolio_api_url', apiNow = CONFIG.API_URL || '';
$('#dbUrl').value = apiNow;
$('#dbStatus').textContent = apiNow ? 'Terhubung ke Google Sheets.' : 'Mode demo: data hanya tersimpan di browser ini.';
serverOk().then(ok => { $('#dbVersion').textContent = !CONFIG.API_URL ? '' : ok ? '✔ Kode server (Code.gs) sudah versi terbaru.' : '⚠ ' + OUTDATED; });
$('#dbSnippet').textContent = `const DEFAULT_API_URL = '${apiNow || 'https://script.google.com/macros/s/…/exec'}';`;
$('#dbSave').onclick = () => run($('#dbSave'), async () => {
  const v = $('#dbUrl').value.trim();
  if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(v)) throw new Error('Link harus berakhiran /exec');
  const j = await (await fetch(v + '?action=settings')).json();
  if (!j.ok) throw new Error(j.error || 'Database tidak merespons');
  localStorage.setItem(LS, v); sessionStorage.removeItem('akey');
  toast('Terhubung. Masuk lagi dengan ADMIN_KEY.'); setTimeout(toLogin, 900);
});
$('#dbReset').onclick = () => { if (!confirm('Putuskan database dan kembali ke mode demo?')) return; localStorage.removeItem(LS); sessionStorage.removeItem('akey'); toLogin(); };
$('#dbCopy').onclick = () => navigator.clipboard && navigator.clipboard.writeText($('#dbSnippet').textContent).then(() => toast('Disalin'));

/* Mulai */
(async function () {
  if (!k0) return toLogin();
  try { await D.verify(k0); key = k0; await enter(); } catch (e) { toLogin(); }
})();
})();
