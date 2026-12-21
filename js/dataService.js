/**
 * LAPISAN DATA — satu-satunya file yang menyentuh database.
 * Untuk migrasi (Firebase, Supabase, REST/SQL): buat provider baru dengan method yang sama
 * (verify, list, add, update, remove, checkVoucher, checkout, getSettings, saveSettings, upload,
 *  publicData, adminData, cached) lalu ganti baris `const provider = ...` di bawah. UI tidak berubah.
 * Catatan keamanan: harga, promo, voucher, dan total SELALU dihitung ulang oleh server saat checkout.
 */
(function () {
(window.__builds = window.__builds || {}).dataService = '2026.12.21';
const CONFIG = window.CONFIG;
const num = v => Number(v) || 0;

/* Harga efektif sebuah karya: harga normal dikurangi promo yang masih berlaku (aturan sama dengan Code.gs). */
function priceInfo(p) {
  const base = num(p.price), type = String(p.promoType || ''), val = num(p.promoValue), ends = String(p.promoEnds || '').slice(0, 10);
  const promo = base > 0 && (type === 'percent' || type === 'fixed') && val > 0 && (!ends || new Date(ends + 'T23:59:59') >= new Date());
  const off = !promo ? 0 : type === 'percent' ? Math.round(base * Math.min(100, val) / 100) : Math.min(base, val);
  return { base, price: base - off, off, pct: base ? Math.round(off / base * 100) : 0, promo, label: promo ? String(p.promoLabel || '') : '', ends: promo ? ends : '' };
}

const SEED = {
  projects: [
    { id: 's1', title: 'Website Toko Online', category: 'Website', image: '', link: '#', description: 'Contoh karya: toko online responsif dengan keranjang belanja.', price: '1500000', promoType: 'percent', promoValue: '20', promoEnds: '', promoLabel: 'Promo akhir tahun' },
    { id: 's2', title: 'Poster Event Kampus', category: 'Desain', image: '', link: '#', description: 'Contoh karya: desain poster untuk kegiatan organisasi.', price: '150000', promoType: '', promoValue: '', promoEnds: '', promoLabel: '' },
    { id: 's3', title: 'Aplikasi Absensi', category: 'Aplikasi', image: '', link: '#', description: 'Contoh karya: aplikasi web absensi untuk tugas kelompok.', price: '', promoType: '', promoValue: '', promoEnds: '', promoLabel: '' }
  ],
  skills: ['HTML', 'CSS', 'JS', 'PHP', 'SQL', 'UI', 'Git', 'Ps'].map((n, i) => ({ id: 'k' + i, name: n === 'UI' ? 'UI/UX Design' : n === 'Ps' ? 'Photoshop' : n, icon: n })),
  orders: [], vouchers: [], inquiries: [], reviews: []
};

/* ---------- Cache tampilan: data terakhir disimpan di browser supaya halaman langsung benar (tanpa "kedip" nama lama) ---------- */
const CK = 'portfolio_boot_v2';
const readCache = () => { try { const c = JSON.parse(localStorage.getItem(CK) || 'null'); return c && c.api === (CONFIG.API_URL || '') ? c.data : null; } catch (e) { return null; } };
const writeCache = part => { try { localStorage.setItem(CK, JSON.stringify({ api: CONFIG.API_URL || '', data: { ...(readCache() || {}), ...part } })); } catch (e) {} };
const pubReview = r => ({ id: r.id, name: r.name, rating: r.rating, text: r.text, project: r.project, createdAt: r.createdAt });

/* ---------- Provider 1: Google Apps Script + Sheets ---------- */
async function parse(r) {
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || 'Permintaan gagal');
  return j.data;
}
const call = body => fetch(CONFIG.API_URL, {
  method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) // text/plain = tanpa preflight CORS
}).then(parse);
const get = k => fetch(`${CONFIG.API_URL}?action=${k}`).then(parse);
const legacy = e => { if (!/Aksi tidak dikenal/.test(e.message)) throw e; }; // server (Code.gs) lama: pakai cara lama

const sheetsProvider = {
  verify: key => call({ action: 'verify', key }),
  list: (kind, key) => key ? call({ action: 'list', kind, key }) : get(kind),
  add: (kind, data, key) => call({ action: 'add', kind, data, key }),
  update: (kind, id, data, key) => call({ action: 'update', kind, id, data, key }),
  remove: (kind, id, key) => call({ action: 'remove', kind, id, key }),
  checkVoucher: (code, subtotal) => call({ action: 'checkVoucher', data: { code, subtotal } }),
  checkout: data => call({ action: 'checkout', data }),
  getSettings: () => get('settings'),
  saveSettings: (data, key) => call({ action: 'saveSettings', data, key }),
  upload: (dataUrl, key) => call({ action: 'upload', data: { dataUrl }, key }),
  cached: readCache,
  publicData: () => get('bootstrap').catch(async e => {
    legacy(e);
    const [settings, projects, skills, reviews] = await Promise.all([get('settings'), get('projects'), get('skills'), get('reviews').catch(() => [])]);
    return { settings, projects, skills, reviews };
  }),
  adminData: key => call({ action: 'adminData', key }).catch(async e => {
    legacy(e);
    const s = p => p.catch(() => []), L = sheetsProvider.list;
    const [orders, projects, skills, settings, inquiries, reviews, vouchers] = await Promise.all([L('orders', key), L('projects'), L('skills'), get('settings'), s(L('inquiries', key)), s(L('reviews', key)), s(L('vouchers', key))]);
    return { orders, projects, skills, settings, inquiries, reviews, vouchers };
  })
};

/* ---------- Provider 2: mode demo (localStorage). Kunci admin demo: "admin" ---------- */
const store = {
  get(k, seed) {
    const raw = localStorage.getItem('demo2_' + k);
    if (raw) return JSON.parse(raw);
    const v = JSON.parse(JSON.stringify(seed)); this.set(k, v); return v;
  },
  set(k, v) {
    try { localStorage.setItem('demo2_' + k, JSON.stringify(v)); }
    catch (e) { throw new Error('Penyimpanan browser penuh. Gunakan gambar lebih kecil atau hubungkan Apps Script.'); }
  }
};
const uid = () => 'l' + Date.now() + Math.random().toString(36).slice(2, 6);
const findVoucher = (list, code) => list.find(v => String(v.code).toUpperCase() === String(code || '').trim().toUpperCase());
function voucherDiscount(v, subtotal) {
  if (String(v.active) === 'false') throw new Error('Voucher tidak aktif');
  if (v.expires && new Date(String(v.expires).slice(0, 10) + 'T23:59:59') < new Date()) throw new Error('Voucher sudah kedaluwarsa');
  if (num(v.maxUses) > 0 && num(v.used) >= num(v.maxUses)) throw new Error('Kuota voucher habis');
  if (subtotal < num(v.minTotal)) throw new Error('Minimal belanja Rp ' + num(v.minTotal).toLocaleString('id-ID'));
  const d = v.type === 'percent' ? Math.round(subtotal * Math.min(100, num(v.value)) / 100) : num(v.value);
  return Math.max(0, Math.min(subtotal, d));
}
const localProvider = {
  async verify(key) { if (key !== (CONFIG.DEMO_KEY || 'admin')) throw new Error('Kunci admin salah'); },
  async list(kind, key) {
    const a = store.get(kind, SEED[kind] || []);
    return (kind === 'reviews' && !key) ? a.filter(r => r.status === 'Disetujui') : a;
  },
  async add(kind, data, key) {
    const admin = !!key, rec = { ...data, id: uid(), createdAt: new Date().toISOString() }; delete rec.hp;
    if (kind === 'orders') {
      if (!rec.name || !rec.contact) throw new Error('Nama dan kontak wajib diisi');
      if (!admin) ['items', 'subtotal', 'discount', 'total', 'voucher'].forEach(k => rec[k] = '');
      rec.status = admin && rec.status ? rec.status : 'Baru';
    }
    if (kind === 'inquiries') {
      if (!rec.name || !rec.contact || !rec.question) throw new Error('Lengkapi nama, kontak, dan pertanyaan');
      rec.status = 'Baru';
    }
    if (kind === 'reviews') {
      if (!rec.name || !rec.text) throw new Error('Lengkapi nama dan testimoni');
      rec.rating = String(Math.max(1, Math.min(5, parseInt(rec.rating) || 5)));
      rec.status = admin && rec.status ? rec.status : 'Menunggu';
    }
    if (kind === 'vouchers') {
      rec.code = String(rec.code || '').toUpperCase().replace(/\s+/g, '');
      if (!rec.code) throw new Error('Kode voucher wajib diisi');
      if (findVoucher(store.get('vouchers', []), rec.code)) throw new Error('Kode voucher sudah ada');
      rec.used = '0'; rec.active = rec.active === 'false' ? 'false' : 'true'; rec.type = rec.type === 'fixed' ? 'fixed' : 'percent';
    }
    const a = store.get(kind, SEED[kind] || []); a.push(rec); store.set(kind, a); return rec;
  },
  async update(kind, id, data) {
    const a = store.get(kind, SEED[kind] || []), i = a.findIndex(x => String(x.id) === String(id));
    if (i < 0) throw new Error('Data tidak ditemukan');
    const d = { ...data }; delete d.hp;
    if (kind === 'vouchers' && 'code' in d) d.code = String(d.code).toUpperCase().replace(/\s+/g, '');
    a[i] = { ...a[i], ...d, id: a[i].id }; store.set(kind, a); return a[i];
  },
  async remove(kind, id) { store.set(kind, store.get(kind, SEED[kind] || []).filter(x => String(x.id) !== String(id))); return true; },
  async checkVoucher(code, subtotal) {
    const v = findVoucher(store.get('vouchers', []), code);
    if (!v) throw new Error('Kode voucher tidak ditemukan');
    const discount = voucherDiscount(v, num(subtotal));
    return { code: String(v.code).toUpperCase(), type: v.type, value: num(v.value), minTotal: num(v.minTotal), discount };
  },
  async checkout(p) {
    if (p.hp) return { id: 'x', subtotal: 0, discount: 0, total: 0 };
    if (!p.name || !p.contact) throw new Error('Nama dan kontak wajib diisi');
    const projects = store.get('projects', SEED.projects), items = [];
    (p.items || []).slice(0, 20).forEach(it => {
      const pr = projects.find(x => String(x.id) === String(it.id)), qty = Math.max(1, Math.min(99, parseInt(it.qty) || 1));
      if (!pr) return;
      const pi = priceInfo(pr);
      items.push({ id: pr.id, title: String(pr.title).slice(0, 60), price: pi.price, base: pi.base, qty });
    });
    if (!items.length) throw new Error('Keranjang kosong atau karya tidak ditemukan');
    const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0), quote = items.some(i => !i.base);
    let discount = 0, vcode = '';
    if (p.voucher) {
      if (subtotal <= 0) throw new Error('Voucher hanya berlaku untuk item yang sudah memiliki harga');
      const vs = store.get('vouchers', []), v = findVoucher(vs, p.voucher);
      if (!v) throw new Error('Kode voucher tidak ditemukan');
      discount = voucherDiscount(v, subtotal); vcode = String(v.code).toUpperCase();
      v.used = String(num(v.used) + 1); store.set('vouchers', vs);
    }
    const rec = { id: uid(), createdAt: new Date().toISOString(), name: String(p.name).slice(0, 80), contact: String(p.contact).slice(0, 80), type: 'Keranjang', budget: quote ? 'Sebagian harga menyusul' : '', message: String(p.message || '').slice(0, 800), status: 'Baru', items: JSON.stringify(items), subtotal, discount, total: subtotal - discount, voucher: vcode };
    const orders = store.get('orders', []); orders.push(rec); store.set('orders', orders); return rec;
  },
  async getSettings() { return store.get('settings', {}); },
  async saveSettings(data) { const s = { ...store.get('settings', {}), ...data }; store.set('settings', s); return s; },
  async upload(dataUrl) { return dataUrl; },
  cached() { // mode demo: data ada di localStorage, jadi bisa dibaca seketika
    return { settings: store.get('settings', {}), projects: store.get('projects', SEED.projects), skills: store.get('skills', SEED.skills), reviews: store.get('reviews', []).filter(r => r.status === 'Disetujui') };
  },
  async publicData() { return localProvider.cached(); },
  async adminData() {
    const g = k => store.get(k, SEED[k] || []);
    return { orders: g('orders'), projects: g('projects'), skills: g('skills'), settings: store.get('settings', {}), inquiries: g('inquiries'), reviews: g('reviews'), vouchers: g('vouchers') };
  }
};

// Ganti baris ini saat migrasi, mis. `const provider = firebaseProvider;`
const provider = CONFIG.API_URL ? sheetsProvider : localProvider;
const remote = provider === sheetsProvider;

window.DataService = {
  priceInfo,
  verify: k => provider.verify(k),
  /* muat sekaligus (cepat) */
  cachedPublic: () => provider.cached(),                        // sinkron: data terakhir (atau null)
  cachedSettings: () => { const c = provider.cached(); return c && c.settings ? c.settings : null; },
  getPublic: async () => { const d = await provider.publicData(); if (remote) writeCache(d); return d; },
  getAdminData: async k => {
    const d = await provider.adminData(k);
    if (remote) writeCache({ settings: d.settings, projects: d.projects, skills: d.skills, reviews: (d.reviews || []).filter(r => r.status === 'Disetujui').map(pubReview) });
    return d;
  },
  /* satu per satu */
  getProjects: () => provider.list('projects'),
  addProject: (p, k) => provider.add('projects', p, k),
  updateProject: (id, p, k) => provider.update('projects', id, p, k),
  deleteProject: (id, k) => provider.remove('projects', id, k),
  getSkills: () => provider.list('skills'),
  addSkill: (s, k) => provider.add('skills', s, k),
  updateSkill: (id, s, k) => provider.update('skills', id, s, k),
  deleteSkill: (id, k) => provider.remove('skills', id, k),
  getOrders: k => provider.list('orders', k),
  addOrder: o => provider.add('orders', o),               // publik (pesanan custom)
  updateOrder: (id, o, k) => provider.update('orders', id, o, k),
  deleteOrder: (id, k) => provider.remove('orders', id, k),
  checkVoucher: (code, subtotal) => provider.checkVoucher(code, subtotal), // publik
  checkout: p => provider.checkout(p),                    // publik (keranjang)
  getInquiries: k => provider.list('inquiries', k),
  addInquiry: q => provider.add('inquiries', q),          // publik
  updateInquiry: (id, q, k) => provider.update('inquiries', id, q, k),
  deleteInquiry: (id, k) => provider.remove('inquiries', id, k),
  getReviews: () => provider.list('reviews'),             // publik: hanya yang disetujui
  getAllReviews: k => provider.list('reviews', k),
  addReview: r => provider.add('reviews', r),             // publik: masuk status "Menunggu"
  updateReview: (id, r, k) => provider.update('reviews', id, r, k),
  deleteReview: (id, k) => provider.remove('reviews', id, k),
  getVouchers: k => provider.list('vouchers', k),         // hanya admin
  addVoucher: (v, k) => provider.add('vouchers', v, k),
  updateVoucher: (id, v, k) => provider.update('vouchers', id, v, k),
  deleteVoucher: (id, k) => provider.remove('vouchers', id, k),
  getSettings: () => provider.getSettings(),
  saveSettings: async (s, k) => { const r = await provider.saveSettings(s, k); if (remote) writeCache({ settings: r }); return r; },
  uploadImage: (dataUrl, k) => provider.upload(dataUrl, k)
};
})();
