# PRD — ArenaFlow: Sistem Booking Lapangan Olahraga

> **Status Dokumen:** DRAF MENUNGGU PERSETUJUAN (`OKE TERAPKAN`)  
> **Konteks:** Proyek Kelompok Praktikum Sistem Informasi Manajemen (Statistika UII)  
> **Model Usaha:** Satu pemilik usaha (Owner) dengan beberapa venue/cabang; tiap venue memiliki beberapa lapangan dan kasir sendiri.

---

# ZONA ATAS: SPESIFIKASI KEBUTUHAN PRODUK (BLUEPRINT AWAL)

## 1. Nama Projek & Problem Statement
- **Nama Aplikasi:** **ArenaFlow** *(tag: Sports Court Booking)*
- **Masalah yang Diselesaikan:**
  1. Pemesanan lewat chat rawan jadwal bentrok (*double booking*).
  2. Pembayaran DP sering tidak tercatat rapi dan sulit diverifikasi.
  3. Pemilik usaha (Owner) tidak memiliki data terpusat tentang jam ramai, lapangan yang sepi, dan pendapatan per jam tersedia untuk mengambil keputusan bisnis.
  4. Tampilan direktori venue yang ada sering terasa "hampa" tanpa arah pencarian cepat dan status slot kosong langsung di kartu venue.
- **Sasaran Utama:**
  - Pelanggan dapat mencari venue, melihat slot kosong secara langsung, melakukan booking, dan mengunggah bukti DP tanpa chat manual.
  - Tidak ada *double booking* (dikunci secara atomik di sisi backend).
  - Tiga peran (**Pelanggan**, **Kasir**, **Owner**) memiliki halaman dan otorisasi terpisah yang diverifikasi ketat di backend.
  - Owner memiliki dashboard statistik lengkap (okupansi, jam ramai, pendapatan per jam, pembatalan, tidak hadir, pelanggan berulang).
  - Pengalaman visual memadukan **Hero sinematik ala AERIS** (full-viewport photography dengan animasi zoom/parallax halus, tipografi editorial, floating white cards, dan vertical ruler) dengan katalog **Bootstrap 5** yang hidup dan mudah digunakan.
- **Bukan Sasaran (Versi Ini):** Payment gateway otomatis, refund DP otomatis, ulasan & rating pelanggan, notifikasi WhatsApp/Email otomatis, multi-owner marketplace, dan aplikasi mobile native (cukup website responsif HP & PC).

---

## 2. Peran Pengguna & Matriks Hak Akses

| Fitur | Pelanggan | Kasir | Owner |
|---|---|---|---|
| Cari venue & lihat slot kosong | Ya | Ya | Ya |
| Booking online + upload bukti DP | Ya | Tidak | Ya |
| Lihat riwayat & e-ticket QR | Milik sendiri | Semua di venue-nya | Semua |
| Input booking walk-in | Tidak | Ya (venue-nya) | Ya |
| Verifikasi / tolak bukti pembayaran | Tidak | Ya (venue-nya) | Ya |
| Check-in & terima pelunasan | Tidak | Ya (venue-nya) | Ya |
| Tutup slot sementara | Tidak | Ya (venue-nya) | Ya |
| Kelola venue, lapangan, harga | Tidak | Tidak | Ya |
| Kelola akun kasir & lihat pelanggan | Tidak | Tidak | Ya |
| Dashboard statistik & laporan CSV | Tidak | Ringkasan hari ini (venue-nya) | Semua venue + filter |
| Monitoring sistem & log aktivitas | Tidak | Tidak | Ya |
| Pengaturan website & maintenance mode | Tidak | Tidak | Ya |
| Backup data ke Google Drive | Tidak | Tidak | Ya |

**Aturan Akun:**
- **Pelanggan** mendaftar mandiri melalui `register.html`.
- **Kasir** dibuat oleh Owner dan selalu terikat pada satu `id_venue`.
- **Owner** dibuat langsung di Google Sheets saat instalasi awal (tidak bisa mendaftar melalui website).
- Seluruh hak akses wajib divalidasi di backend Google Apps Script menggunakan token sesi di setiap permintaan (bukan hanya disembunyikan di UI).

---

## 3. Arsitektur & Lingkungan Kerja (Modular)

| Lapisan | Teknologi | Tugas |
|---|---|---|
| Frontend | HTML5, **Bootstrap 5**, Bootstrap Icons, Custom Editorial CSS, Vanilla JS (ES6), Chart.js, QRCode.js, html5-qrcode (opsional scan manual/input) | Halaman pelanggan, kasir, owner, grafik, e-ticket QR |
| Hosting Frontend | **GitHub Pages** | Menyajikan seluruh file statis secara gratis & online |
| Backend / API | **Google Apps Script** (Web App: *Execute as: Me*, *Who has access: Anyone*) | `doGet`/`doPost`, autentikasi SHA-256 + token 8 jam, RBAC, `LockService`, validasi anti-bentrok, trigger otomatis, logging |
| Database | **Google Sheets** (8 tab PascalCase tanpa underscore) | Penyimpanan seluruh data transaksional & konfigurasi |
| Penyimpanan File | **Google Drive** | Folder `Bukti Pembayaran` (JPG/PNG/PDF, maks 2 MB, dikirim base64) & folder `Backup` (salinan spreadsheet bertanggal) |

**Pola Komunikasi & Keamanan Koneksi:**
- Frontend memanggil Web App Apps Script via `fetch(API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) })` agar bebas preflight CORS yang tidak didukung Apps Script.
- URL Web App disimpan terpusat di `js/config.js` (mudah diganti saat deploy).
- **Safe Preview / Dual-Mode:** Tanpa URL Apps Script aktif, halaman tetap aman terbuka tanpa crash (menampilkan banner konfigurasi API URL, tidak menyisipkan data dummy hardcoded di HTML).

**Struktur Folder Repositori (Modular — Siap GitHub Pages + Apps Script):**
```text
arenaflow/
├── index.html              # Beranda (Hero sinematik ala AERIS + pencarian + kategori + masih kosong malam ini + venue)
├── venue.html              # Detail venue (galeri, fasilitas, grid slot berwarna, sticky summary)
├── checkout.html           # Ringkasan booking, pilih DP/Lunas, rekening tujuan, upload bukti, countdown
├── akun.html               # Riwayat booking, e-ticket QR, batal (menunggu_bayar), ubah profil
├── login.html              # Login tunggal untuk semua peran (redirect otomatis sesuai role)
├── register.html           # Registrasi khusus pelanggan
├── kasir.html              # Dashboard kasir (jadwal venue-nya, verifikasi, walk-in, check-in, tutup slot)
├── owner.html              # Dashboard owner (statistik, venue/lapangan, booking, user, laporan CSV, monitoring, backup)
├── css/
│   ├── theme.css           # Design tokens ArenaFlow (Emerald #0f766e, Amber #f59e0b, Midnight #0d1420), tipografi & micro-interactions
│   └── hero.css            # Styling khusus full-viewport hero sinematik ala AERIS, ruler, floating cards & loader
├── js/
│   ├── config.js           # Konstanta API_URL, nama aplikasi, helper format rupiah/tanggal
│   ├── api.js              # Wrapper fetch() text/plain, spinner global, token handler, in-memory cache + invalidation
│   ├── auth.js             # Guard halaman kasir/owner/akun, simpan/hapus sesi, logout
│   ├── hero.js             # Kontrol chapter, animasi zoom/parallax halus, floating cards, height/slot ruler & loader
│   ├── home.js             # Logika beranda (search, filter olahraga, masih kosong malam ini, kartu venue)
│   ├── venue.js            # Galeri, pilihan lapangan, grid slot berurutan, hitung DP/total
│   ├── checkout.js         # Countdown batas bayar, kompres/konversi base64 maks 2 MB, upload bukti
│   ├── akun.js             # Riwayat, render QR e-ticket, batalkan booking, update profil
│   ├── kasir.js            # Logika panel kasir (venue-scoped)
│   └── owner.js            # Chart.js, heatmap HTML, CRUD venue/lapangan, laporan CSV, monitoring & backup
├── apps-script/
│   ├── setup.gs            # Safe Migration 8 tab PascalCase, seed 3 venue + lapangan trending (Futsal, Basket, Padel, Badminton, Mini Soccer), akun owner awal, buat trigger
│   └── code.gs             # Backend controller (doGet/doPost, COL mapping, RBAC, LockService, trigger, Drive upload & backup)
├── prd.md                  # Dokumen ini (Single Source of Truth)
├── revisi.md               # Workspace perencanaan revisi pasca-rilis
└── ZettBOT.md              # Dongle aktivasi ZettBOT
```

> **Catatan Deployment:** Saat dipush ke GitHub Pages, folder `apps-script/` cukup disalin ke editor Google Apps Script (hanya 2 file: `code.gs` dan `setup.gs`), sedangkan seluruh file HTML/CSS/JS di root langsung tayang online di GitHub Pages.

---

## 4. Alur Kerja Aplikasi & Status Booking

**6 Status Booking:**
`menunggu_bayar` → `menunggu_verifikasi` → `terkonfirmasi` → `selesai`  
Cabang gagal/batal: `dibatalkan` dan `tidak_hadir`.

| Kejadian | Status Booking | Status Slot |
|---|---|---|
| Pelanggan pilih slot berurutan (min 1 jam) & klik Booking | `menunggu_bayar` (`batas_bayar = sekarang + 60 menit`) | `ditahan` |
| Pelanggan upload bukti bayar sebelum batas | `menunggu_verifikasi` | `ditahan` |
| Lewat batas bayar tanpa bukti, atau pelanggan batal sendiri | `dibatalkan` | `tersedia` |
| Kasir/Owner menyatakan bukti valid | `terkonfirmasi` | `dibooking` |
| Kasir/Owner menolak bukti (**wajib alasan**) | kembali `menunggu_bayar` (batas bayar baru +60 menit) | `ditahan` |
| Hari H pelanggan datang & check-in (pelunasan dicatat bila DP) | `selesai` | `dibooking` |
| 30 menit setelah jam mulai tidak datang, kasir tandai | `tidak_hadir` (DP hangus) | `dibooking` |
| Kasir/Owner membatalkan booking terkonfirmasi | `dibatalkan` | `tersedia` |
| Walk-in di kasir (bayar lunas di tempat) | `terkonfirmasi` | `dibooking` |

**Alur Utama Pengguna:**
1. Pelanggan membuka `index.html` → melewati *loader* tipis elegan → disambut Hero sinematik ArenaFlow → scroll / klik cari → filter berdasarkan olahraga (`Futsal`, `Basket`, `Padel`, `Badminton`, `Mini Soccer`), lokasi (kecamatan), tanggal, dan jam.
2. Klik kartu venue → `venue.html?id=...` → pilih lapangan & beberapa slot jam berurutan (prime time disorot aksen Amber) → klik **Booking**.
3. Jika belum login → diarahkan ke `login.html` lalu kembali. Jika sudah → `checkout.html` → pilih bayar **DP (50%)** atau **Lunas** → lihat nomor rekening → upload bukti (JPG/PNG/PDF ≤ 2 MB) sebelum hitung mundur habis.
4. Setelah Kasir/Owner verifikasi → e-ticket **QR code** (berisi `kode_booking`) muncul di `akun.html`.
5. Saat check-in di lokasi, Kasir mencari `kode_booking` / memindai QR, mencatat pelunasan sisa DP jika ada, dan mengubah status ke `selesai`.

---

## 5. Desain Basis Data (Google Sheets — 8 Tab PascalCase Tanpa Underscore)

Seluruh backend wajib membaca/menulis berdasarkan konstanta **Indeks Kolom 0-based (`COL`)** dan menggunakan `getDisplayValues()` + `SpreadsheetApp.flush()` agar kebal terhadap perubahan teks header dan distorsi timezone.

### 1. Tab `Users`
`id_user (0)`, `nama (1)`, `email (2)`, `no_hp (3)`, `password_hash (4)`, `role (5: pelanggan|kasir|owner)`, `id_venue (6)`, `token (7)`, `token_kedaluwarsa (8)`, `aktif (9: TRUE|FALSE)`, `dibuat_pada (10)`

### 2. Tab `Venue`
`id_venue (0)`, `nama_venue (1)`, `alamat (2)`, `kecamatan (3)`, `kota (4)`, `jam_buka (5)`, `jam_tutup (6)`, `fasilitas (7, dipisah koma)`, `foto_url (8)`, `deskripsi (9)`, `aktif (10)`

### 3. Tab `Lapangan`
`id_lapangan (0)`, `id_venue (1)`, `nama_lapangan (2)`, `jenis_olahraga (3: Futsal|Basket|Padel|Badminton|Mini Soccer)`, `harga_per_jam (4)`, `harga_prime_time (5)`, `foto_url (6)`, `status (7: aktif|perbaikan)`

### 4. Tab `JadwalSlot`
`id_slot (0)`, `id_lapangan (1)`, `tanggal (2: yyyy-MM-dd)`, `jam_mulai (3: HH:mm)`, `jam_selesai (4: HH:mm)`, `harga (5)`, `status (6: tersedia|ditahan|dibooking|ditutup)`, `id_booking (7)`

### 5. Tab `Booking`
`id_booking (0)`, `kode_booking (1: BK-YYMMDD-XXXX)`, `id_venue (2)`, `id_pelanggan (3)`, `id_kasir (4)`, `nama_pemesan (5)`, `no_hp_pemesan (6)`, `sumber (7: online|walk-in)`, `jenis_bayar (8: DP|lunas)`, `total_harga (9)`, `batas_bayar (10)`, `status (11)`, `dibuat_pada (12)`, `checkin_pada (13)`

### 6. Tab `Pembayaran`
`id_pembayaran (0)`, `id_booking (1)`, `jenis (2: DP|pelunasan|lunas)`, `metode (3: transfer|QRIS|tunai)`, `jumlah (4)`, `bukti_url (5)`, `status (6: menunggu_verifikasi|valid|ditolak)`, `diverifikasi_oleh (7)`, `waktu_bayar (8)`, `waktu_verifikasi (9)`, `catatan (10)`

### 7. Tab `LogAktivitas`
`id_log (0)`, `waktu (1)`, `id_user (2)`, `role (3)`, `aksi (4)`, `tipe (5: info|error)`, `keterangan (6)`

### 8. Tab `Pengaturan`
`kunci (0)`, `nilai (1)` — Nilai awal:
- `maintenance`: `OFF`
- `persen_dp`: `50`
- `batas_bayar_menit`: `60`
- `prime_mulai`: `17`
- `prime_selesai`: `22`
- `hari_booking_ke_depan`: `14`
- `rekening_tujuan`: `BCA 1234567890 a.n. ArenaFlow Sports`
- `terakhir_backup`: `(otomatis)`
- `versi`: `1.0.0`
- `tanggal_update`: `(otomatis)`

**Relasi:**
- 1 `Venue` → banyak `Lapangan` → banyak `JadwalSlot`.
- 1 `Venue` → banyak Kasir (`Users` dengan `role = kasir`).
- 1 Pelanggan → banyak `Booking`.
- 1 `Booking` → 1 sampai beberapa `JadwalSlot` (berurutan, 1 lapangan) → maksimal 2 `Pembayaran` (`DP` + `pelunasan`, atau 1 `lunas`).

**Data Awal Dummy (Hanya Diisi Oleh `setup.gs` Saat Tab Kosong):**
3 venue berbeda kecamatan (misal Sleman/Yogyakarta) dengan 3–4 lapangan per venue mencakup olahraga trending: **Futsal, Basket, Padel, Badminton, dan Mini Soccer**, lengkap dengan foto berkualitas tinggi, slot jadwal hari ini s.d. H+14, 1 akun Owner, 3 akun Kasir (1 per venue), dan 1 akun Pelanggan demo.

---

## 6. Aturan Validasi, Rumus & Logika Khusus

1. **Anti-Bentrok (`LockService`):** Setiap pembuatan booking (online/walk-in) dan penutupan slot wajib menggunakan `LockService.getScriptLock()`, membaca ulang status terbaru semua `id_slot` yang diminta, dan menolak transaksi jika ada satu saja slot bukan `tersedia` dengan pesan `"Slot baru saja diambil orang lain"`.
2. **Penomoran Kode Unik Sekuensial:** `BK-YYMMDD-XXXX` dihitung dari **MAX + 1** pada tanggal berjalan di tab `Booking` (bukan `rowCount + 1`), di dalam blok `LockService`.
3. **Durasi & Kontinuitas Slot:** Minimal 1 jam; beberapa slot wajib berasal dari `id_lapangan` yang sama dan berurutan tanpa celah jam.
4. **Harga & Prime Time:** Slot dengan `jam_mulai >= prime_mulai` dan `< prime_selesai` (17:00–22:00) menggunakan `harga_prime_time`. Harga disimpan di setiap baris `JadwalSlot` saat slot dibuat; Owner punya tombol *"Perbarui harga slot tersedia"* untuk menyinkronkan harga pada slot yang belum dibooking.
5. **Rumus DP:**
   $$\text{DP} = \left\lceil \frac{\frac{\text{persen\_dp}}{100} \times \text{total\_harga}}{1000} \right\rceil \times 1000$$
   (dibulatkan ke atas ke ribuan terdekat). Sisa dibayar saat check-in.
6. **Rumus Dashboard Owner:**
   - $\text{Okupansi} = \frac{\text{slot terpakai}}{\text{slot tersedia (tidak ditutup)}} \times 100\%$ *(slot terpakai = milik booking `terkonfirmasi`, `selesai`, atau `tidak_hadir`)*
   - $\text{Pendapatan per jam tersedia} = \frac{\text{total pembayaran valid}}{\text{jumlah slot tersedia}}$
   - $\text{Tingkat batal} = \frac{\text{booking dibatalkan}}{\text{seluruh booking}} \times 100\%$
   - $\text{Tingkat tidak hadir} = \frac{\text{booking tidak\_hadir}}{\text{terkonfirmasi} + \text{selesai} + \text{tidak\_hadir}} \times 100\%$
   - $\text{Pelanggan berulang} = \frac{\text{pelanggan dengan} \ge 2 \text{ booking pada periode}}{\text{seluruh pelanggan pada periode}} \times 100\%$
7. **Trigger Otomatis (Apps Script):**
   - **Harian (malam):** Generate slot untuk hari ke-14 ke depan (`hari_booking_ke_depan`) bagi semua lapangan berstatus `aktif`. Owner juga dapat memicu manual.
   - **Setiap 10 menit:** Batalkan booking `menunggu_bayar` yang melewati `batas_bayar` dan kembalikan slotnya ke `tersedia`. Booking `menunggu_verifikasi` **tidak** dibatalkan.
   - **Mingguan:** Salin spreadsheet ke folder Drive `Backup` dengan nama bertanggal & update `terakhir_backup`.
8. **Keamanan & Sanitasi:**
   - Password di-hash menggunakan `Utilities.computeDigest(SHA_256)`.
   - Token dibuat dengan `Utilities.getUuid()`, berlaku 8 jam, disimpan di `Users` dan `localStorage` browser.
   - Setiap aksi Kasir divalidasi: `id_venue` booking/slot harus sama dengan `id_venue` milik Kasir.
   - Setiap fungsi backend dibungkus `try/catch`; error dicatat ke `LogAktivitas` (`tipe: error`).
   - Upload bukti base64 divalidasi ukuran ≤ 2 MB dan ekstensi JPG/PNG/PDF sebelum disimpan ke Drive `Bukti Pembayaran`.
   - Format waktu resmi: `Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HH:mm:ss')`.
9. **Kualitas Rekayasa Frontend:**
   - **Client-Side In-Memory Cache + Invalidasi Otomatis** saat mutasi data, plus tombol **Refresh Data**.
   - **Search, Filter & Pagination di Backend** untuk daftar booking, log aktivitas, dan katalog.
   - **Anti-Freeze UI:** `event.preventDefault()`, tombol disable dengan `.catch()` yang selalu mengembalikan status tombol, modal & toast kustom (tanpa `alert()`/`confirm()`), `data-id` untuk event binding dinamis (tanpa string interpolation raw di `onclick`).
   - **Zero Nested Template Literals** & **Anti-Dummy di HTML/JS**.

---

## 7. Rencana Antarmuka & Design System (ArenaFlow)

- **Identitas Visual:**
  - **Primary (Hijau Lapangan / Emerald Gelap):** `#0f766e` (hover `#0d625b`)
  - **Accent (Amber Prime Time):** `#f59e0b` (soft tint `#fef3c7`)
  - **Hero Midnight Backdrop:** `#0d1420`
  - **Surface Light (Konten Utama):** `#f8fafc` / `#ffffff`, Border `#e2e8f0`, Teks `#0f172a` & `#475569`
  - **Tipografi:** **Marcellus** (wordmark `ARENAFLOW` elegan), **Poppins** (headline editorial, label chapter, UI, tombol, angka tabular).
  - **Ikon:** Bootstrap Icons & ikon SVG minimalis tajam (bebas emoji norak).
- **Hero Sinematik Ala AERIS (di `index.html`):**
  - *Loader* full-screen `#0d1420` dengan wordmark `ARENAFLOW` dan garis progres tipis 160 px yang memudar mulus.
  - Full-viewport photography showcase yang menampilkan cabang olahraga trending (**Futsal, Basket, Padel, Badminton, Mini Soccer**) dengan animasi *smooth zoom/parallax* (halus, menghormati `prefers-reduced-motion`).
  - Navigasi atas minimalis (kiri: *Cari Venue*, *Cara Booking*; tengah: wordmark **ARENAFLOW** *SPORTS ARENA*; kanan: *E-Ticket / Akun*, *Masuk*).
  - Kiri bawah: label chapter bernomor (misal `01 · PADEL & TENNIS`) + headline editorial 2 baris tajam.
  - Kanan bawah: **2 kartu putih melayang** (radius 20 px, soft shadow, naik 4 px saat hover) — Kartu 1 menampilkan *"NEXT"* cabang/venue populer dengan thumbnail & tombol panah; Kartu 2 menampilkan jumlah **Slot Kosong Malam Ini** secara *live* dari database (angka tabular).
  - Sisi kanan: *vertical ruler* minimalis yang menandai progres 4–5 chapter olahraga.
  - Petunjuk *"SCROLL TO EXPLORE"* di tengah bawah (menghilang saat pertama kali scroll/geser, disembunyikan di layar kecil).
  - Responsif penuh: di mobile (< 768 px), navigasi beralih rapi ke drawer/hamburger, kartu putih menyesuaikan lebar layar dengan teks terbaca utuh.
- **Bagian Bawah Beranda (`index.html`):**
  - Bar pencarian mengambang (*Olahraga, Kecamatan, Tanggal, Jam*), chip kategori olahraga dengan ikon, seksi **"Masih Kosong Malam Ini"** (slot tersedia hari ini ≥ 17:00), Grid Kartu Venue (foto besar, nama, kecamatan, chip olahraga, harga mulai, badge hijau **"N slot kosong hari ini"**), cara booking 3 langkah, dan footer kontak.
  - Banner **Mode Maintenance** otomatis muncul dan tombol booking dimatikan saat `maintenance = ON` (Kasir & Owner tetap bekerja normal).
- **Halaman Lainnya:**
  - `venue.html`: Galeri foto, alamat & fasilitas, pilihan lapangan (lapangan `perbaikan` disembunyikan), **grid slot jam berwarna** (kosong reguler, kosong prime time aksen Amber, terisi/ditutup abu-abu), pilihan multi-jam berurutan, *sticky summary bar* di bawah layar.
  - `checkout.html`: Ringkasan booking, toggle **DP 50% / Lunas**, detail rekening tujuan, upload bukti (drag/pilih file, validasi maks 2 MB), *countdown* batas bayar.
  - `akun.html`: Tabel/kartu riwayat booking, modal **E-Ticket QR Code** (`kode_booking`), tombol batal (hanya `menunggu_bayar`), form ubah profil.
  - `login.html` / `register.html`: Desain split-screen modern, toggle lihat password, pesan error tegas.
  - `kasir.html`: Grid kartu ringkasan hari ini (2–3 kolom), jadwal slot semua lapangan di venue-nya (dengan tombol tutup slot), antrean verifikasi bukti (preview gambar/PDF, tombol Valid / Tolak dengan modal alasan wajib), form Walk-in, tab Check-in (cari kode / input manual / scan).
  - `owner.html`: Sidebar responsif (collapsed ke hamburger di mobile):
    - **Dashboard Statistik:** Filter rentang tanggal & venue, 4 kartu metrik ringkasan, Grafik garis Pendapatan (Chart.js), Grafik batang Okupansi per lapangan (terendah ke tertinggi), **Heatmap Hari × Jam** (tabel HTML berwarna), Grafik batang Jenis olahraga terlaris, Grafik donat Sumber booking (Online vs Walk-in), kartu perbandingan Batal / Tidak Hadir / Pelanggan Berulang.
    - **Venue & Lapangan:** CRUD + toggle status perbaikan + tombol *"Perbarui harga slot tersedia"*.
    - **Booking & Pembayaran:** Semua venue + semua aksi kasir.
    - **Pengguna:** Buat/nonaktifkan akun Kasir + daftar Pelanggan.
    - **Laporan:** Filter tanggal & venue + **Unduh CSV**.
    - **Monitoring Sistem:** Ping database (status + ms), jumlah & 10 error terakhir 24 jam, status `terakhir_backup` + tombol **Backup Sekarang**, versi website & tanggal update, saklar **Mode Maintenance ON/OFF**, dan aktivitas hari ini.

---

## 8. Kriteria Pengujian (Checklist Verifikasi)
- [ ] `setup.gs` dapat dijalankan ulang (*Safe Migration*) tanpa menghapus data atau menduplikasi data dummy.
- [ ] Beranda menampilkan Hero sinematik ArenaFlow, `Slot Kosong Malam Ini` terisi dinamis dari Sheets, dan filter olahraga/kecamatan/tanggal/jam bekerja.
- [ ] 2 browser mencoba booking slot yang sama secara bersamaan → hanya 1 berhasil, lainnya mendapat pesan `"Slot baru saja diambil orang lain"`.
- [ ] DP selalu terhitung 50% dibulatkan ke atas ke ribuan terdekat; jam 17:00–22:00 memakai `harga_prime_time`.
- [ ] Upload bukti bayar > 2 MB atau format selain JPG/PNG/PDF ditolak rapi; upload valid tersimpan ke folder Drive `Bukti Pembayaran`.
- [ ] Penolakan bukti mewajibkan alasan dan memberi batas bayar baru +60 menit.
- [ ] Trigger pembatalan hanya membatalkan `menunggu_bayar` lewat batas waktu, bukan `menunggu_verifikasi`.
- [ ] Kasir Venue A tidak dapat melihat/mengubah booking atau slot milik Venue B (ditolak di backend).
- [ ] Pelanggan tidak bisa mengakses `kasir.html` / `owner.html` (otomatis redirect ke `login.html` dan ditolak backend).
- [ ] E-ticket QR tampil untuk booking `terkonfirmasi` dan berisi `kode_booking`.
- [ ] Dashboard Owner menampilkan grafik Chart.js, heatmap jam ramai, laporan CSV, ping DB, backup Drive, dan saklar Maintenance Mode.
- [ ] Seluruh tampilan proporsional di layar HP maupun Desktop (tidak ada teks penting terpotong ellipsis di tabel/kartu data).

---

# ZONA BAWAH: MASTER CONTEXT & LOGIKA SISTEM TERKINI (LIVING CONTEXT)

- **Status Proyek:** v2.0.0 aktif (Redesign Editorial Athletic + Showcase Per Lapangan ala `tracewood.aura.build` + DNA `MainYuk_v2.zip` + Perbaikan Menu HP & Pencarian).
- **Arsitektur Aktif:** Modular (GitHub Pages frontend + Apps Script backend):
  - **Halaman HTML (Bootstrap 5):** `index.html`, `venue.html`, `checkout.html`, `akun.html`, `login.html`, `register.html`, `kasir.html`, `owner.html`.
  - **Design System & Visual (`css/`):**
    - `css/theme.css`: Palet `#F5F7F2` (off-white), `#052E1D` (hijau malam), `#0B7A4B` (hijau lapangan), `#F97316`/`#E86230` (oranye prime time), `#F2E4D3` (krem hangat); Font **Barlow Condensed** (heading uppercase), **Barlow** (body), **Instrument Serif Italic** (aksen editorial hero).
    - `css/hero.css`: Fixed adaptive top navbar (`on-hero` transparan → solid saat scroll), panggung chapter per lapangan ala `tracewood.aura.build`, kartu *frosted glass* gelap/krem, dan **floating bottom dock**.
  - **JavaScript (`js/`):** `config.js`, `courts.js` (SVG denah garis lapangan tampak atas: Futsal, Basket, Padel, Badminton, Mini Soccer), `api.js` (POST `text/plain` + in-memory cache + invalidasi otomatis), `auth.js`, `hero.js` (canvas blueprint wireframe + partikel voxel → morph ke foto lapangan nyata), `home.js` (offcanvas handler tutup-lalu-navigasi, bento olahraga, panel gelap malam ini, venue cards), `venue.js` (gallery, tab lapangan horizontal, date strip, slot grid hijau/oranye), `checkout.js`, `akun.js`, `kasir.js`, `owner.js` (Chart.js selaras palet + backdrop klik-luar sidebar HP).
  - **Kotak Pencarian Beranda:** Ringkas 4 filter (**Olahraga**, **Lokasi**, **Tanggal**, **Jam main**) + tombol **Cari**. Input `"Cari Nama / Fasilitas"`, contoh `"Misal: Condongcatur, AC, parkir"`, dan label panjang `"Semua Olahraga"` telah dihapus.
  - **Backend Apps Script:** `apps-script/setup.gs` (*Safe Migration* 8 tab PascalCase) & `apps-script/code.gs` (`COL` mapping, `getDisplayValues()`, `SpreadsheetApp.flush()`, `LockService`, SHA-256, token 8 jam, upload Drive `Bukti Pembayaran`, backup Drive `Backup`, analytics & heatmap).
  - **Aset Visual (`assets/`):** `sport-padel.jpg`, `sport-futsal.jpg`, `sport-basket.jpg`, `sport-badminton.jpg`. *(Mini Soccer memakai fallback `sport-futsal.jpg` + denah SVG `courts.js`).*
- **Nama Tab Sheets Aktif (PascalCase):** `Users`, `Venue`, `Lapangan`, `JadwalSlot`, `Booking`, `Pembayaran`, `LogAktivitas`, `Pengaturan`.
- **Akun Demo Awal (`setup.gs` — ganti setelah deploy):**
  - Owner: `owner@arenaflow.id` / `owner123`
  - Kasir 1–3: `kasir1@arenaflow.id`, `kasir2@arenaflow.id`, `kasir3@arenaflow.id` / `kasir123`
  - Pelanggan: `budi@mail.com` / `user123`
- **Log Pembaruan Resmi:**
  - *2026-12-25:* Inisialisasi `ZettBOT.md` & draf `prd.md` berdasarkan spesifikasi 11 halaman Praktikum SIM UII.
  - *2026-12-25:* Rilis v1.0.0 — seluruh halaman Bootstrap 5, panel Kasir & Owner, serta backend Apps Script selesai dibuat.
  - *2026-12-27:* Rilis **v2.0.0** — redesign total ala **`tracewood.aura.build` (`nihh.mp4`)** + **`MainYuk_v2.zip`** + screenshot Promo (`08-15` krem & `2 JAM` hijau tua), tambah `js/courts.js`, perbaiki bug ID `malam-ini` di `js/home.js`, perbaiki menu garis tiga HP (offcanvas tutup dulu lalu navigasi + fixed adaptive navbar), tambah backdrop sidebar Owner, upgrade `venue.html` (gallery, tab lapangan, date strip), dan bersihkan kotak pencarian.
  - *2026-12-27:* Hotfix **v2.0.1** (Bug mental/loop kembali ke `login.html` setelah login) — perkuat `parseWIBDateTime_` di `apps-script/code.gs` agar kebal terhadap auto-format tanggal/jam locale Google Sheets (`dd/MM/yyyy`, `MM/dd/yyyy`, pemisah `.`, single-digit jam, AM/PM), tambah `setTextCell_` (`setNumberFormat('@')`) saat menulis `token_kedaluwarsa`, `token`, `no_hp`, `batas_bayar`, `dibuat_pada`, samakan parser countdown di `js/checkout.js`, serta tampilkan pesan error sesi di `login.html` (via `sessionStorage` dari `js/auth.js`).
