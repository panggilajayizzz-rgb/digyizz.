(function () {
'use strict';
(window.__builds = window.__builds || {}).login = '2026.12.21';
const C = window.CONFIG, D = window.DataService, $ = s => document.querySelector(s), LS = 'portfolio_api_url';

// Sudah login? langsung ke panel
let saved = ''; try { saved = sessionStorage.getItem('akey') || ''; } catch (e) {}
if (saved) D.verify(saved).then(() => location.replace('admin.html')).catch(() => {});

// Logo & nama: dari cache seketika (tanpa "F." lama), lalu disegarkan dari database
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function paintBrand(st) {
  st = st || {}; const name = st.name || C.profile.name, lg = /^(https?:\/\/|data:image\/)/i.test(st.logo || '') ? st.logo : '';
  $('#lbrand').innerHTML = `<span class="bm">${lg ? `<img src="${esc(lg)}" alt="${esc(name)}">` : esc(st.logotext || 'F.')}</span><small>Panel admin · ${esc(name)}</small>`;
  document.title = 'Masuk Admin — ' + name;
}
const c0 = D.cachedSettings(); if (c0) paintBrand(c0);
D.getSettings().then(paintBrand).catch(() => { if (!c0) paintBrand({}); });

// Tema
const setTheme = t => { document.documentElement.dataset.theme = t; try { localStorage.setItem('theme', t); } catch (e) {} $('#themeBtn').textContent = t === 'dark' ? '☾' : '☀'; };
$('#themeBtn').textContent = document.documentElement.dataset.theme === 'dark' ? '☾' : '☀';
$('#themeBtn').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
$('#eye').onclick = () => { const i = $('#key'); i.type = i.type === 'password' ? 'text' : 'password'; };

// Link database
$('#api').value = C.API_URL || '';
$('#dbState').textContent = C.API_URL ? 'Terhubung ke Google Sheets. Gunakan ADMIN_KEY dari Code.gs.' : 'Belum terhubung: MODE DEMO (kunci: ' + (C.DEMO_KEY || 'admin') + '). Agar semua pengunjung memakai database, tempel link ini juga ke DEFAULT_API_URL di js/config.js lalu commit ke GitHub.';
$('#dbBox').open = !C.API_URL;
$('#api').onchange = () => {
  const v = $('#api').value.trim();
  if (v && !/^https:\/\/script\.google\.com\/.+\/exec$/.test(v)) { $('#msg').textContent = 'Link harus dari Apps Script dan berakhiran /exec.'; return; }
  try { v ? localStorage.setItem(LS, v) : localStorage.removeItem(LS); } catch (e) {}
  location.reload();
};

// Login
$('#loginForm').onsubmit = async e => {
  e.preventDefault();
  const btn = $('#go'), card = $('.auth-card'), k = $('#key').value; $('#msg').textContent = '';
  btn.disabled = true; btn.textContent = 'Memeriksa…';
  try {
    await D.verify(k);
    try { sessionStorage.setItem('akey', k); } catch (x) {}
    document.body.classList.add('leaving'); setTimeout(() => location.replace('admin.html'), 350);
  } catch (err) {
    $('#msg').textContent = err.message === 'Failed to fetch' ? 'Tidak bisa menghubungi database. Periksa link /exec dan deployment-nya.' : err.message;
    card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
    btn.disabled = false; btn.textContent = 'Masuk';
  }
};
})();
