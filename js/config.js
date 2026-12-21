// ====== EDIT BAGIAN INI ======
// PENTING untuk Vercel / GitHub Pages: tempel link Apps Script (berakhiran /exec) di bawah ini, lalu commit ke GitHub.
// Tanpa ini website berjalan dalam MODE DEMO (data contoh): link yang Anda simpan lewat halaman login hanya
// tersimpan di browser Anda sendiri, sehingga tidak ikut ke GitHub/Vercel dan tidak terlihat oleh pengunjung.
const DEFAULT_API_URL = '';
// Pintasan (hanya untuk browser Anda): buka  /login.html?api=LINK_EXEC  sekali untuk menghubungkan browser ini.
(function () {
  try {
    const q = new URLSearchParams(location.search).get('api') || '';
    if (/^https:\/\/script\.google\.com\/.+\/exec$/.test(q)) { localStorage.setItem('portfolio_api_url', q); history.replaceState(null, '', location.pathname + location.hash); }
  } catch (e) {}
})();
const savedApi = (() => { try { return localStorage.getItem('portfolio_api_url') || ''; } catch (e) { return ''; } })();
window.CONFIG = {
  API_URL: savedApi || DEFAULT_API_URL, // kosong = mode demo (data tersimpan di browser)
  DEMO_KEY: 'admin', // kunci admin untuk mode demo (saat API_URL kosong)
  WA_NUMBER: '6281234567890', // format internasional tanpa + atau 0 di depan
  WA_MESSAGE_ORDER: 'Halo Digyizz, saya tertarik memesan website seperti yang ada di portofolio Anda. Bisa diskusi?',
  WA_MESSAGE_HELLO: 'Halo Digyizz, saya melihat portofolio Anda dan ingin berdiskusi.',
  profile: {
    hello: 'Halo, saya',
    name: 'Digyizz',
    role: 'Mahasiswa Teknik Informatika · Web & Creative Developer',
    tagline: 'Saya membuat website dan karya digital yang cepat, rapi, dan enak dilihat.',
    about: 'Saya mahasiswa Teknik Informatika di Universitas Muhammadiyah Maumere. Saya suka mengubah ide menjadi website dan desain yang berfungsi dengan baik, mulai dari tugas kuliah, proyek kelompok, hingga pesanan klien.',
    facts: [
      { t: 'Pendidikan', d: 'Teknik Informatika, Universitas Muhammadiyah Maumere' },
      { t: 'Lokasi', d: 'Maumere, Nusa Tenggara Timur' },
      { t: 'Fokus', d: 'Web development, UI/UX, konten visual' }
    ],
    socials: [
      { type: 'instagram', url: 'https://instagram.com/' },
      { type: 'github', url: 'https://github.com/' },
      { type: 'linkedin', url: 'https://linkedin.com/' },
      { type: 'youtube', url: 'https://youtube.com/' }
    ]
  }
};
