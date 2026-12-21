# Portofolio Pribadi

## Struktur
```
portfolio/
├── index.html           ← website publik
├── admin.html           ← panel kontrol (pesanan, beranda, karya, skill)
├── css/style.css, css/admin.css
├── js/
│   ├── config.js        ← edit profil, nomor WA, API_URL
│   ├── dataService.js   ← SATU-SATUNYA file akses database
│   ├── app.js           ← website publik
│   └── admin.js         ← panel admin
├── assets/profile.jpg   ← taruh foto Anda di sini
└── apps-script/Code.gs  ← backend Google Apps Script
```

## Deploy Google Apps Script
1. Buat Google Sheet baru → menu **Ekstensi → Apps Script**.
2. Hapus isi default, tempel isi `apps-script/Code.gs`, ganti `ADMIN_KEY`, lalu simpan.
3. **Deploy → Deployment baru → jenis: Aplikasi web**. Jalankan sebagai: **Saya**. Akses: **Siapa saja**.
4. Izinkan akses saat diminta, lalu salin URL yang berakhiran `/exec`.
5. Tempel URL itu ke `API_URL` di `js/config.js`. Sheet `Projects` dan `Skills` dibuat otomatis.
6. Setelah mengubah Code.gs, buat **versi deployment baru** agar perubahan aktif.

## Menjalankan
Buka folder `portfolio` di VS Code (jadikan root), klik kanan `index.html` → **Open with Live Server**. File juga tetap tampil kalau di-klik dua kali (tanpa server). Untuk online, unggah ke GitHub Pages, Netlify, atau Vercel.

## Panel admin
Buka `admin.html` (atau klik logo "F." 5 kali di website, atau Ctrl+Shift+A). Menu: Ringkasan, Pesanan (ubah status, balas via WA, hapus), Beranda (foto, nama, teks, nomor WA, sosial media), Karya (tambah/edit/hapus + unggah gambar), Skill.
- Mode demo (API_URL kosong): kunci admin `admin`, data tersimpan di browser.
- Mode Sheets: kunci = `ADMIN_KEY` di Code.gs. Unggahan foto disimpan di folder Drive "Portofolio Uploads"; saat pertama kali, Apps Script meminta izin Drive.
- Setelah mengganti Code.gs, **Deploy → Kelola deployment → Edit → Versi baru → Deploy** agar fitur baru aktif.
- Kunci admin hanya pengaman sederhana; jangan memakai kata sandi yang Anda pakai di tempat lain.

## Migrasi database
Buat provider baru di `js/dataService.js` dengan method `list(kind)` dan `add(kind, item, key)`, lalu ganti baris `const provider = ...`. File lain tidak perlu diubah.


## Fitur pemesanan (versi terbaru)
- **Keranjang**: tombol "Pesan seperti ini" di tiap karya (muncul bila karya punya harga). Pengunjung mengatur jumlah, memasukkan kode voucher, lalu mengirim pesanan; lanjut konfirmasi lewat WhatsApp.
- **Harga & total dihitung server** (Code.gs) dari data Karya, jadi tidak bisa dipalsukan dari browser.
- **Voucher**: hanya admin yang membuat (menu Voucher): persen atau nominal, minimal belanja, kuota, tanggal berlaku, aktif/nonaktif.
- **Tanya**: form pertanyaan masuk ke menu Tanya di admin (bisa dijawab via WhatsApp).
- **Testimoni & rating**: pengunjung mengirim, admin menyetujui/menolak (menu Testimoni); hanya yang disetujui tampil di website.
- **Analisis & penjualan**: grafik pendapatan, KPI, penjualan per karya, pemakaian voucher, rekap bulanan, unduh CSV.
- Sheet baru dibuat otomatis: Vouchers, Inquiries, Reviews. Kolom baru ditambahkan otomatis ke Projects (price) dan Orders.
- Setelah menempel Code.gs baru: isi ADMIN_KEY dengan kunci lama Anda, lalu Deploy → Kelola deployment → Edit → Versi baru.


## Pembaruan: harga & promo karya, rekap konsumen, tampilan HP
- **Harga & promo per karya** (menu Karya & harga): harga normal + promo persen/nominal, nama promo, dan tanggal berakhir. Di website tampil harga coret, harga promo, lencana −%, dan masa berlaku. Harga dibaca server saat checkout, jadi tidak bisa dipalsukan.
- **Tombol keranjang di setiap karya**: "Tambah ke keranjang" dan "Beli sekarang". Karya tanpa harga tetap bisa dimasukkan; ditandai "harga menyusul" dan totalnya bisa diatur admin lewat tombol "Atur total" di menu Pesanan.
- **Rekap konsumen** (menu baru): daftar konsumen + item keranjangnya, rincian tiap pesanan, pencarian, dan unduh CSV.
- **Nama & logo tidak lagi berkedip**: data terakhir disimpan di browser (cache) dan halaman ditahan sampai data siap. Admin dan halaman login juga langsung memakai logo/nama terbaru.
- **Lebih cepat**: `Code.gs` versi 5 menyediakan satu panggilan untuk seluruh halaman publik (`bootstrap`) dan seluruh panel admin (`adminData`). Server lama (versi 4) tetap didukung lewat cara lama.
- **Panel admin responsif**: di HP sidebar menjadi laci menu (tombol ☰), kartu & tabel menyesuaikan, grafik mengikuti lebar layar.
- Setelah menempel Code.gs versi 5: **isi ADMIN_KEY dengan kunci lama Anda**, lalu Deploy → Kelola deployment → ikon pensil → Versi baru → Deploy. Kolom promo ditambahkan otomatis ke sheet Projects.


## Deploy ke GitHub + Vercel (baca ini bila tampilan di Vercel tidak sama dengan di komputer)
1. **Struktur repo**: `index.html`, `admin.html`, `login.html`, `vercel.json`, folder `css/`, `js/`, `assets/`, `apps-script/` harus berada di **akar repo** (bukan di dalam folder `portfolio/`). Saat mengunggah, seret ISI folder, bukan folder luarnya.
2. **Timpa semua file** (termasuk `css/` dan `js/`), lalu Commit ke branch yang menjadi *Production Branch* di Vercel (biasanya `main`).
3. Di Vercel buka **Deployments**: pastikan deployment teratas berstatus *Ready* dan commit-nya yang terbaru. Bila ragu, klik titik tiga → **Redeploy** dan **matikan** "Use existing Build Cache".
4. Di browser tekan **Ctrl+Shift+R** (atau buka jendela Incognito).
5. **Hubungkan database untuk semua pengunjung**: link Apps Script yang Anda simpan lewat halaman login hanya tersimpan di browser Anda (localStorage per alamat situs), jadi TIDAK ikut ke GitHub/Vercel. Tempel link `/exec` ke `DEFAULT_API_URL` di `js/config.js` (menu Database di admin menyediakan baris siap salin), commit, tunggu Vercel selesai. Tanpa ini situs berjalan dalam **mode demo** (data contoh).
6. Pemeriksa otomatis: bila ada file CSS/JS yang masih versi lama, muncul pita oranye "File situs belum selaras" yang menyebut file mana. Versi saat ini: `2026.12.21` (bisa dicek dengan membuka `/js/app.js` dan mencari angka itu).
