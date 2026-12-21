/** Backend portofolio: Google Apps Script + Google Sheets + Drive.
 *  Fitur: pengaturan beranda, karya (+harga & promo), skill, keranjang/checkout, voucher, tanya, testimoni, unggah gambar.
 *  PENTING: ganti ADMIN_KEY dengan kunci Anda yang lama (yang dipakai untuk login admin). */
const ADMIN_KEY = 'GANTI_DENGAN_KUNCI_RAHASIA_ANDA';
const VERSION = 5; // naikkan bila Code.gs berubah; dicek oleh panel admin
const LIMIT = 1000;
const DEF = {
  projects:  { n: 'Projects',  c: ['id', 'title', 'category', 'image', 'link', 'description', 'createdAt', 'price', 'promoType', 'promoValue', 'promoEnds', 'promoLabel'] },
  skills:    { n: 'Skills',    c: ['id', 'name', 'icon', 'createdAt'] },
  orders:    { n: 'Orders',    c: ['id', 'name', 'contact', 'type', 'budget', 'message', 'status', 'createdAt', 'items', 'subtotal', 'discount', 'total', 'voucher'] },
  vouchers:  { n: 'Vouchers',  c: ['id', 'code', 'type', 'value', 'minTotal', 'maxUses', 'used', 'expires', 'active', 'createdAt'] },
  inquiries: { n: 'Inquiries', c: ['id', 'name', 'contact', 'question', 'status', 'createdAt'] },
  reviews:   { n: 'Reviews',   c: ['id', 'name', 'rating', 'text', 'project', 'status', 'createdAt'] }
};
const PUBLIC_ADD = { orders: 1, inquiries: 1, reviews: 1 };
const WRITES = { add: 1, update: 1, remove: 1, checkout: 1, saveSettings: 1 }; // hanya aksi tulis yang memakai kunci antrean

function sheetByName_(name, cols) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, sh.getMaxRows(), cols.length).setNumberFormat('@'); // teks, agar nomor 08xx tidak kehilangan 0
    sh.appendRow(cols); sh.setFrozenRows(1);
  } else if (sh.getLastColumn() < cols.length) { // sheet lama: tambahkan kolom baru di kanan
    const have = Math.max(sh.getLastColumn(), 1);
    sh.getRange(1, have + 1, sh.getMaxRows(), cols.length - have).setNumberFormat('@');
    sh.getRange(1, have + 1, 1, cols.length - have).setValues([cols.slice(have)]);
  }
  return sh;
}
const sh_ = kind => sheetByName_(DEF[kind].n, DEF[kind].c);
const out_ = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
const clip_ = v => String(v == null ? '' : v).slice(0, LIMIT);

function rows_(kind) {
  const c = DEF[kind].c;
  return sh_(kind).getDataRange().getValues().slice(1).filter(r => r[0])
    .map(r => Object.fromEntries(c.map((k, i) => [k, r[i]])));
}
function find_(sh, id) {
  const n = sh.getLastRow(); if (n < 2) return 0;
  const ids = sh.getRange(2, 1, n - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return 0;
}
const settingsSheet_ = () => sheetByName_('Settings', ['key', 'value']);
function settings_() {
  const o = {};
  settingsSheet_().getDataRange().getValues().slice(1).forEach(r => { if (r[0]) o[r[0]] = String(r[1]); });
  return o;
}

const dstr_ = v => v instanceof Date ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd') : String(v == null ? '' : v).slice(0, 10);
const approved_ = () => rows_('reviews').filter(r => r.status === 'Disetujui')
  .map(r => ({ id: r.id, name: r.name, rating: r.rating, text: r.text, project: r.project, createdAt: r.createdAt }));

/** Harga efektif karya = harga normal dikurangi promo yang masih berlaku (aturan sama dengan dataService.js di browser). */
function effPrice_(p) {
  const base = Number(p.price) || 0, type = String(p.promoType || ''), val = Number(p.promoValue) || 0, ends = dstr_(p.promoEnds);
  const on = base > 0 && (type === 'percent' || type === 'fixed') && val > 0 && (!ends || new Date(ends + 'T23:59:59') >= new Date());
  const off = !on ? 0 : (type === 'percent' ? Math.round(base * Math.min(100, val) / 100) : Math.min(base, val));
  return { base: base, price: base - off };
}

/** Validasi voucher di server (kode tidak pernah dikirim ke pengunjung). */
function voucher_(code, subtotal) {
  code = String(code || '').trim().toUpperCase();
  const sh = sh_('vouchers'), c = DEF.vouchers.c, vals = sh.getDataRange().getValues();
  for (let i = 1; i < vals.length; i++) {
    const v = Object.fromEntries(c.map((k, j) => [k, vals[i][j]]));
    if (String(v.code).toUpperCase() !== code) continue;
    if (String(v.active) === 'false') throw new Error('Voucher tidak aktif');
    if (v.expires && new Date(dstr_(v.expires) + 'T23:59:59') < new Date()) throw new Error('Voucher sudah kedaluwarsa');
    if (Number(v.maxUses) > 0 && Number(v.used) >= Number(v.maxUses)) throw new Error('Kuota voucher habis');
    if (subtotal < Number(v.minTotal || 0)) throw new Error('Minimal belanja Rp ' + Number(v.minTotal).toLocaleString('id-ID'));
    let d = v.type === 'percent' ? Math.round(subtotal * Math.min(100, Number(v.value)) / 100) : Number(v.value);
    d = Math.max(0, Math.min(subtotal, d || 0));
    return { sh: sh, row: i + 1, used: Number(v.used) || 0, code: String(v.code).toUpperCase(), type: v.type, value: Number(v.value), minTotal: Number(v.minTotal) || 0, discount: d };
  }
  throw new Error('Kode voucher tidak ditemukan');
}

function doGet(e) {
  try {
    const a = e.parameter.action;
    if (a === 'ping') return out_({ ok: true, data: { version: VERSION } });
    if (a === 'bootstrap') return out_({ ok: true, data: { settings: settings_(), projects: rows_('projects'), skills: rows_('skills'), reviews: approved_() } }); // 1 panggilan untuk seluruh halaman publik
    if (a === 'settings') return out_({ ok: true, data: settings_() });
    if (a === 'projects' || a === 'skills') return out_({ ok: true, data: rows_(a) });
    if (a === 'reviews') return out_({ ok: true, data: approved_() }); // publik: hanya yang sudah disetujui admin
    throw new Error('Aksi tidak dikenal');
  } catch (err) { return out_({ ok: false, error: String(err.message || err) }); }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const b = JSON.parse(e.postData.contents), a = b.action, kind = b.kind, d = b.data || {};
    const admin = b.key === ADMIN_KEY;
    const open = (a === 'add' && PUBLIC_ADD[kind]) || a === 'checkout' || a === 'checkVoucher';
    if (!admin && !open) return out_({ ok: false, error: 'Kunci admin salah' });
    if (a === 'verify') return out_({ ok: true, data: true });
    if (!admin && d.hp) return out_({ ok: true, data: { id: 'x', subtotal: 0, discount: 0, total: 0 } }); // honeypot anti-bot
    if (['list', 'add', 'update', 'remove'].indexOf(a) > -1 && !DEF[kind]) throw new Error('Jenis data tidak dikenal');
    if (a === 'adminData') { // 1 panggilan untuk seluruh panel admin (jauh lebih cepat daripada 7 panggilan)
      return out_({ ok: true, data: { orders: rows_('orders'), projects: rows_('projects'), skills: rows_('skills'), settings: settings_(), inquiries: rows_('inquiries'), reviews: rows_('reviews'), vouchers: rows_('vouchers') } });
    }
    if (WRITES[a]) lock.waitLock(10000);

    if (a === 'list') return out_({ ok: true, data: rows_(kind) });

    if (a === 'add') {
      const rec = { id: Utilities.getUuid(), createdAt: new Date().toISOString() };
      DEF[kind].c.forEach(c => { if (!(c in rec)) rec[c] = clip_(d[c]); });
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
        rec.code = rec.code.toUpperCase().replace(/\s+/g, '');
        if (!rec.code) throw new Error('Kode voucher wajib diisi');
        if (rows_('vouchers').some(v => String(v.code).toUpperCase() === rec.code)) throw new Error('Kode voucher sudah ada');
        rec.used = '0'; rec.active = rec.active === 'false' ? 'false' : 'true'; rec.type = rec.type === 'fixed' ? 'fixed' : 'percent';
      }
      sh_(kind).appendRow(DEF[kind].c.map(c => rec[c]));
      return out_({ ok: true, data: rec });
    }

    if (a === 'update') {
      const sh = sh_(kind), row = find_(sh, b.id);
      if (!row) throw new Error('Data tidak ditemukan');
      if (kind === 'vouchers' && 'code' in d) d.code = String(d.code).toUpperCase().replace(/\s+/g, '');
      DEF[kind].c.forEach((c, i) => {
        if (c !== 'id' && c !== 'createdAt' && c in d) sh.getRange(row, i + 1).setValue(clip_(d[c]));
      });
      return out_({ ok: true, data: true });
    }

    if (a === 'remove') {
      const sh = sh_(kind), row = find_(sh, b.id);
      if (!row) throw new Error('Data tidak ditemukan');
      sh.deleteRow(row);
      return out_({ ok: true, data: true });
    }

    if (a === 'checkVoucher') {
      const r = voucher_(d.code, Number(d.subtotal) || 0);
      return out_({ ok: true, data: { code: r.code, type: r.type, value: r.value, minTotal: r.minTotal, discount: r.discount } });
    }

    if (a === 'checkout') { // harga & promo dibaca dari sheet Projects, bukan dari pengunjung
      if (!d.name || !d.contact) throw new Error('Nama dan kontak wajib diisi');
      const projects = rows_('projects'), items = [];
      (d.items || []).slice(0, 20).forEach(it => {
        const p = projects.filter(x => String(x.id) === String(it.id))[0], qty = Math.max(1, Math.min(99, parseInt(it.qty) || 1));
        if (!p) return;
        const e = effPrice_(p);
        items.push({ id: p.id, title: String(p.title).slice(0, 60), price: e.price, base: e.base, qty: qty });
      });
      if (!items.length) throw new Error('Keranjang kosong atau karya tidak ditemukan');
      const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0), quote = items.some(i => !i.base);
      let discount = 0, vcode = '';
      if (d.voucher) {
        if (subtotal <= 0) throw new Error('Voucher hanya berlaku untuk item yang sudah memiliki harga');
        const v = voucher_(d.voucher, subtotal);
        discount = v.discount; vcode = v.code;
        v.sh.getRange(v.row, DEF.vouchers.c.indexOf('used') + 1).setValue(String(v.used + 1));
      }
      const rec = { id: Utilities.getUuid(), createdAt: new Date().toISOString(), name: clip_(d.name), contact: clip_(d.contact), type: 'Keranjang', budget: quote ? 'Sebagian harga menyusul' : '', message: clip_(d.message), status: 'Baru', items: JSON.stringify(items), subtotal: subtotal, discount: discount, total: subtotal - discount, voucher: vcode };
      sh_('orders').appendRow(DEF.orders.c.map(c => rec[c]));
      return out_({ ok: true, data: rec });
    }

    if (a === 'saveSettings') {
      const sh = settingsSheet_();
      const keys = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(r => r[0]) : [];
      Object.keys(d).forEach(k => {
        if (!/^[a-z0-9_]{1,30}$/.test(k)) return;
        const v = String(d[k]).slice(0, k === 'socials' ? 8000 : 3000), i = keys.indexOf(k);
        if (i > -1) sh.getRange(i + 2, 2).setValue(v); else { sh.appendRow([k, v]); keys.push(k); }
      });
      return out_({ ok: true, data: settings_() });
    }

    if (a === 'upload') {
      const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(d.dataUrl || '');
      if (!m) throw new Error('Format gambar tidak valid');
      const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], 'portofolio-' + Date.now());
      const it = DriveApp.getFoldersByName('Portofolio Uploads');
      const folder = it.hasNext() ? it.next() : DriveApp.createFolder('Portofolio Uploads');
      const f = folder.createFile(blob);
      f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      return out_({ ok: true, data: 'https://lh3.googleusercontent.com/d/' + f.getId() });
    }
    throw new Error('Aksi tidak dikenal');
  } catch (err) { return out_({ ok: false, error: String(err.message || err) }); }
  finally { try { lock.releaseLock(); } catch (x) {} }
}
