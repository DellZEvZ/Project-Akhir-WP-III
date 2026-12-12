# Rencana Migrasi Website BarberFlow: Laravel (Blade) ke Next.js

Status: **rencana, belum dikerjakan.** Dibuat 9 Desember 2026.
Cara pakai: centang `[x]` setiap butir yang selesai. Fase dikerjakan berurutan; **gerbang** (🚦) adalah titik berhenti untuk memutuskan.

---

## Catatan alur kerja (ditetapkan pemilik proyek)

1. Migrasi diuji **di lokal dulu** untuk mencari bagian yang rusak atau anomali (fungsi, tampilan, kecepatan).
2. Setelah bagian itu selesai, **audit ulang** seluruh perubahan.
3. Setelah audit selesai, **langsung push ke production** (tanpa menunggu persetujuan terpisah, selama langkah 1 dan 2 lulus).
4. Catatan: aturan lama "jangan sentuh produksi sebelum presentasi Mobile Programming II" tetap perlu dicek tanggalnya sebelum push.

---

## 1. Temuan awal (hasil pengukuran, bukan dugaan)

Waktu tunggu pertama (TTFB) ke server produksi, diukur 9 Des 2026 dari laptop pengembang:

| Halaman | TTFB | Catatan |
|---|---|---|
| `/` (beranda) | 5,0 dtk, ulang 2,5 dtk | HTML 60 KB |
| `/produk` | 5,0 dtk, ulang 7,9 dtk | HTML 53 KB |
| `/layanan` | 4,9 dtk | |
| `/api/layanan` | 5,0 dtk | balasan hanya 1,9 KB |
| `/api/produk` | 6,3 dtk, ulang 1,6 dtk | |
| `/backend/login` | 0,8 dtk | halaman tanpa data katalog |

Yang bisa disimpulkan:

1. **Lambatnya di sisi server, bukan di tampilan.** Balasan API sekecil 1,9 KB pun butuh 5 detik. Memperkecil gambar atau JavaScript tidak akan menyembuhkan itu.
2. **Penyebab terkuat: database berada di server terpisah (±1 detik per query).** Halaman yang menjalankan beberapa query (beranda, katalog) lambat; halaman login yang nyaris tanpa query cepat.
3. **Sebagian optimasi sudah ada**, jadi anggapan "tidak dioptimasi di mana-mana" kurang tepat: session dan cache sudah memakai berkas lokal (`docker-compose.yml`), OPcache aktif (`Dockerfile`), katalog di-cache di `FrontController`, dan cache dikosongkan otomatis saat admin mengubah data.
4. **Pengukuran ini mungkin ikut menangkap cache dingin** karena server baru saja memperbarui image. Ukur ulang di Fase 0 sebelum mengambil keputusan.

**Konsekuensi untuk rencana:** berpindah ke Next.js saja tidak membuat database lebih dekat. Keuntungan nyata datang dari **halaman yang dibuat sekali lalu disajikan dari cache (ISR/SSG)** sehingga pengunjung tidak menunggu database. Itu sebabnya fase optimasi (Fase 9) dan pengukuran sebelum dan sesudah (Fase 0) adalah bagian terpenting dari rencana ini.

---

## 2. Keputusan arsitektur

**Opsi A (disarankan): Laravel menjadi API, Next.js menjadi tampilan.**

- Laravel tetap memegang database, autentikasi, dan 30 endpoint yang **sudah dipakai aplikasi Flutter**.
- Next.js menggantikan halaman Blade untuk pelanggan (17 view) dan memanggil API yang sama.
- Panel admin (62 view Blade) tetap di Laravel; dimigrasi belakangan atau tidak sama sekali (Fase 10).
- Risiko rendah dan bisa dipindah bertahap, halaman demi halaman.

**Opsi B: tulis ulang seluruhnya (Next.js + ORM + database langsung).** Berarti menulis ulang 30 endpoint, autentikasi, panel admin, log aktivitas, dan memastikan aplikasi Flutter tetap kompatibel. Jauh lebih besar dan tidak menyelesaikan masalah database yang jauh. **Tidak disarankan** kecuali ada alasan di luar kecepatan.

Rencana di bawah memakai Opsi A.

### Aturan keras (tidak boleh dilanggar)

- [ ] Jalur `/api/*` tetap melayani aplikasi Flutter di alamat `https://barbershop.seretia.link/api`. APK yang sudah terpasang memakai alamat itu, jadi **tidak boleh berubah**.
- [ ] Jalur `/backend/*` dan `/storage/*` tetap di Laravel.
- [ ] Pekerjaan dilakukan di cabang terpisah (`nextjs-migration`) dan folder `web/`; **produksi tidak disentuh sebelum presentasi Mobile Programming II selesai.**
- [ ] Tidak ada perubahan skema database tanpa kebutuhan jelas; migration hanya dengan `--path` ke berkas tertentu.
- [ ] Tidak ada rahasia (`.env`, `secrets.dart`, `config/services.php`, kunci API) di repositori atau di layar.
- [ ] Push hanya saat diminta pemilik proyek.

---

## 3. Yang perlu dikonfirmasi sebelum mulai

- [ ] Teman pemilik server: apakah di depan kontainer ada reverse proxy (nginx/Traefik/Caddy) yang bisa mengarahkan per jalur (`/api`, `/backend`, `/storage` ke Laravel; sisanya ke Next.js)? Kalau tidak, Cloudflare bisa dipakai untuk pemisahan jalur.
- [ ] Teman pemilik server: bersedia menjalankan satu kontainer Node tambahan (memori ±200 MB)? Alternatifnya Next.js di Vercel.
- [ ] Domain atau subdomain untuk Next.js bila tidak memakai pemisahan jalur.
- [ ] Cakupan: hanya website pelanggan (disarankan), atau panel admin juga?
- [ ] Tenggat yang diinginkan, supaya fase bisa dipotong sesuai waktu.
- [ ] Gaya tampilan: **pertahankan desain sekarang** (disarankan, agar fokus ke kecepatan) atau desain ulang.

---

## 4. Fase kerja

Ukuran: **S** = kecil (beberapa jam), **M** = sedang (sekitar sehari), **L** = besar (beberapa hari).

### Fase 0: Baseline dan keputusan (S)

Tanpa angka awal, hasil optimasi tidak bisa dibuktikan.

Legenda: `[x]` selesai, `[~]` sebagian atau belum teruji di server. Hasil lengkap: `docs/performa/sebelum/RINGKASAN.md`; hasil Fase 1: `docs/performa/sesudah/RINGKASAN.md`. **Temuan utama: gambar sangat besar (beranda 19 MB) dan cache kosong yang membuat permintaan pertama 4 sampai 6 dtk. Kecepatan server dengan cache hanya 0,5 sampai 1,3 dtk.**

- [x] Ukur TTFB 16 URL, tiga kali tiap URL (`ttfb.csv`, `header.txt`).
- [x] Jalankan Lighthouse mode mobile untuk beranda, layanan, produk, detail produk (`lighthouse-*.report.html`).
- [x] Hitung jumlah query per halaman (0 sampai 4 query; `docs/performa/sebelum/query-lokal.txt`).
- [ ] Ukur latensi satu query ke database produksi (tidak ada akses langsung; disimpulkan dari selisih cache kosong dan ada).
- [x] Catat ukuran HTML, CSS, JS, dan gambar tiap halaman (di ringkasan dan laporan Lighthouse).
- [x] Tetapkan **target** (di `RINGKASAN.md` bagian 4; sesuaikan bila perlu).
- [ ] Ukur ulang dari jaringan lain (hotspot HP).

### 🚦 Gerbang 1: pilih jalur dengan data

Bandingkan hasil Fase 0 dan Fase 1. Kalau setelah Fase 1 halaman publik sudah di bawah ±1 detik, migrasi bisa ditunda atau dikecilkan. Kalau tetap lambat, atau migrasi memang tujuan tersendiri (belajar Next.js, tampilan lebih interaktif), lanjut ke Fase 2.

### Fase 1: Percepatan cepat di Laravel (S sampai M), dikerjakan sebelum migrasi

Biayanya kecil dan hasilnya terukur. Hasilnya tetap berguna karena API ini akan dipanggil Next.js.

**Prioritas dari hasil Fase 0 (kerjakan dua butir ini dulu):**

- [x] **Gambar:** kecilkan gambar hero, latar, dan header di `public/image/Assets` (lebar maksimal sekitar 1920 px, format WebP/JPEG berkualitas 75 sampai 80, beberapa ukuran dengan `srcset`), kecilkan `makarizo-barber-daily-gel.png`, dan pastikan gambar di luar layar memakai `loading="lazy"`. Target: beranda dari 19 MB menjadi di bawah 1,5 MB.
- [x] **Cache kosong:** perpanjang umur cache katalog (penghapusan saat data berubah sudah ada), panaskan cache setelah deploy, dan pertimbangkan cache halaman publik di Cloudflare, supaya tidak ada pengunjung yang menunggu 4 sampai 6 dtk.
- [~] Beri masa simpan cache panjang (`Cache-Control: max-age`) untuk gambar, font, CSS, dan JS; kurangi atau tunda font (±200 KB) dan CSS yang menghambat render.

**Lainnya:**

- [x] ~~Kurangi jumlah query pada beranda dan katalog~~ (tidak perlu: hanya 0 sampai 4 query per halaman; yang mahal adalah membuka koneksi database): gabungkan, gunakan `with()` (eager loading), pilih hanya kolom yang dipakai.
- [ ] Tambahkan index pada kolom yang sering dipakai di `where` dan `orderBy` (`status`, `created_at`, kolom relasi) lewat migration baru.
- [x] Cache seluruh balasan GET publik (`/api/layanan`, `/api/produk`, `/api/barber`, `/api/galeri`) dan pastikan cache terisi ulang saat data berubah.
- [ ] Tambahkan header `Cache-Control` dan `ETag` pada GET publik.
- [x] ~~Aktifkan kompresi~~ (sudah aktif lewat Cloudflare: `content-encoding: br`); masa simpan cache statis sudah ditambahkan dan header cache untuk berkas statis di Apache.
- [ ] Pertimbangkan cache halaman penuh untuk halaman publik di Laravel atau aturan cache Cloudflare.
- [ ] Tanyakan ke teman pemilik server: apakah database bisa dipindah atau direplikasi dekat server aplikasi? Ini perbaikan terbesar dan tidak butuh kode.
- [~] Ukur ulang dan bandingkan dengan Fase 0 (lokal selesai, lihat `docs/performa/sesudah/RINGKASAN.md`; produksi menunggu deploy).

### Fase 2: Menyiapkan API untuk Next.js (M)

Website pelanggan sekarang memakai session dan keranjang berbasis pesanan `pending` di database. Next.js sebaiknya memakai API yang sama dengan aplikasi Flutter.

- [ ] Inventaris rute pelanggan di `routes/web.php` (±25 rute) dan petakan masing-masing ke endpoint API:

  | Fungsi web | Endpoint API yang ada | Perlu dibuat |
  |---|---|---|
  | Katalog layanan, produk, barber, galeri | `GET /layanan`, `/produk`, `/barber`, `/galeri` | pagination dan filter kategori |
  | Login, registrasi, akun | `/login`, `/register`, `/me` | |
  | Login Google (web) | `/login/google` (menerima `id_token`) | uji dengan Google Identity Services untuk web |
  | Booking dan riwayat | `/booking` (CRUD) | |
  | Slot jam tersedia | tidak ada (hanya rute web `/booking/slots`) | **`GET /api/booking/slots`** |
  | Keranjang | tidak ada | keranjang disimpan di sisi klien, dikirim saat checkout |
  | Ongkir | `/shipping/search`, `/shipping/cost` | |
  | Pembayaran dan struk | `/booking/{id}/pay`, `/booking/{id}` | |

- [~] Buat endpoint slot dengan logika yang sama dengan `BookingController@slots`: dibuat sebagai `GET /api/booking-slots?tanggal=YYYY-MM-DD&barber_id=` (bukan `/booking/slots`, karena bentrok dengan `/booking/{id}`). Diuji lokal dengan MySQL (lulus).
- [x] Tambahkan parameter pagination dan filter pada `/api/produk` dan `/api/layanan` (opsional, kompatibel mundur; diuji lokal).
- [x] (diuji lokal, 4 tes di `tests/Feature/BookingApiSecurityTest.php`; format balasan RajaOngkir asli belum dicoba, hanya dengan `Http::fake`) Perbaiki celah yang ditemukan saat meninjau kode (bagian 6 `PANDUAN_KODE_MOBILE_II.md`): ongkir dihitung ulang di server, stok diperiksa dan dikurangi, pesanan batal tidak bisa dibayar. Ini juga mencegah penyalahgunaan dari web baru.
- [x] (`docs/API.md`) Dokumentasikan setiap endpoint (contoh permintaan dan balasan) agar Next.js dan Flutter punya acuan yang sama.
- [x] (`tests/Feature/CatalogApiContractTest.php`; 14 tes lulus) Tulis uji kontrak (kontrak balasan tidak berubah) supaya perubahan API tidak merusak aplikasi Flutter.
- [~] Pastikan semua perubahan API **kompatibel mundur** (parameter baru opsional, rute baru; belum dicoba dengan APK di perangkat) dengan APK yang sudah terpasang.

### Fase 3: Menyiapkan proyek Next.js (M)

- [x] Buat folder `web/` dengan Next.js (App Router) dan TypeScript.
- [~] (ESLint ada dan lulus; Prettier belum; `.env.example` ada) Atur ESLint, Prettier, dan variabel lingkungan (`API_BASE_URL` dipakai di server, bukan diekspos ke peramban).
- [x] Buat satu klien API (`lib/api.ts`) yang menambahkan header, menangani error, dan batas waktu, sebagai padanan `api_service.dart`.
- [x] (`web/src/lib/types.ts`) Definisikan tipe TypeScript untuk Layanan, Produk, Barber, Booking, Ulasan, supaya salah nama kolom ketahuan saat kompilasi.
- [~] (warna dan font sudah; komponen menyusul di Fase 4) Salin gaya dari website sekarang (warna, font, komponen) sebagai token desain agar tampilan tetap sama.
- [x] Konfigurasi gambar dari `/storage/...` (`images.remotePatterns`).
- [~] (standalone teruji dengan `node server.js`; Dockerfile belum dibangun karena Docker tidak ada di mesin ini) Siapkan `output: 'standalone'` dan Dockerfile untuk Next.js.
- [~] (`.github/workflows/web-image.yml`, belum pernah jalan) Tambahkan job GitHub Actions untuk membangun image Next.js (terpisah dari image Laravel).
- [~] (`docker-compose.web.yml`, belum diuji) Siapkan `docker-compose` lokal: Laravel + Next.js berjalan bersama.

### Fase 4: Halaman publik, hanya baca (M)

Halaman yang tidak butuh login; di sinilah keuntungan terbesar didapat.

- [x] Layout dasar: navbar, footer, metadata, favicon (belum ada sitemap/Open Graph).
- [x] Beranda (termasuk CTA bawah) (layanan unggulan, barber, produk unggulan).
- [x] Daftar layanan (cari + halaman) dan detail layanan.
- [x] Barber dan galeri (filter tipe + halaman).
- [x] Daftar produk (cari, kategori, halaman), detail produk, katalog (tab Layanan/Produk). Tombol keranjang/beli di katalog belum ada: menunggu Fase 5-6.
- [x] (data di-cache dengan `use cache` + tag; detail memakai `generateStaticParams`) Atur strategi data tiap halaman: halaman katalog memakai **ISR** (`revalidate` 60 detik atau lewat revalidasi sesuai permintaan), detail memakai `generateStaticParams`.
- [x] (`POST /api/revalidate` di Next, `App\Support\NextRevalidator` di Laravel; diuji ujung ke ujung lokal) Hubungkan penghapusan cache: saat admin mengubah data, Laravel memanggil endpoint revalidasi di Next.js (dengan rahasia bersama).
- [~] (`not-found.tsx` dan `error.tsx` ada; memakai Suspense per halaman, bukan `loading.tsx`) Halaman `loading.tsx` dan `not-found.tsx` serta halaman error yang ramah.
- [~] (dibandingkan lewat tangkapan layar Puppeteer: beranda, produk, detail; urutan item bisa beda karena Blade mengurutkan `created_at` yang kembar) Bandingkan visual dengan versi Blade (tangkapan layar dengan Puppeteer, yang sudah dipakai di proyek ini).

### Pengurangan risiko sebelum Fase 5 (selesai)

- [x] Build produksi disimulasikan di luar Docker (`npm ci`, build tanpa flag lokal, dengan data dari API produksi) dan dijalankan sebagai standalone: semua halaman 200, URL ngawur 404 (dengan `noindex`), gambar produksi dikecilkan, host gambar asing ditolak (400).
- [x] Pemanasan cache Next (`web/scripts/panaskan.mjs`, dipasang di `CMD` Dockerfile): 22 halaman dan 327 varian gambar tanpa gagal; gambar hangat 6 ms.
- [x] Uji asap `npm run smoke` (10 pemeriksaan).
- [x] Prettier terpasang dan seluruh berkas sudah terformat.
- [x] Uji kontrak autentikasi (`tests/Feature/AuthApiContractTest.php`): bentuk balasan register, login, me, logout yang dipakai Flutter dikunci sebelum Fase 5 menyentuh alur akun.
- [x] Jumlah varian gambar dikurangi (`deviceSizes` 4 ukuran) dan cache gambar 7 hari.
- [x] `docs/DEPLOY_NEXTJS.md`: tahap pengiriman, variabel, pemeriksaan, rollback.
- [ ] Belum bisa diuji di mesin ini: build Docker/Actions (Docker tidak terpasang), Lighthouse di produksi, pengalihan jalur di Cloudflare.

### Fase 5: Autentikasi dan akun (M)

- [x] (Server Actions di `web/src/app/actions.ts`; cookie `bf_token` httpOnly, Secure di produksi, SameSite=Lax; diuji di peramban sungguhan) Login dan registrasi; **token Sanctum disimpan di cookie `httpOnly`, `Secure`, `SameSite`**, bukan di `localStorage`.
- [x] (`web/src/proxy.ts` untuk pemeriksaan awal, keabsahan token diperiksa di halaman; token dicabut/kedaluwarsa diarahkan ke `/sesi-berakhir` agar tidak berputar) Middleware (di Next 16 disebut Proxy) untuk melindungi halaman yang butuh login.
- [~] (tombol Google Identity Services + aksi server selesai; BELUM diuji karena butuh `NEXT_PUBLIC_GOOGLE_CLIENT_ID` dan domain terdaftar di Google Cloud) Login Google untuk web.
- [x] Halaman akun: ubah profil, ganti password, hapus akun, riwayat pesanan (hanya baca; ubah jadwal/batal/bayar/ulasan di Fase 6).
- [x] Penanganan password sementara (wajib ganti) sesuai `EnsurePasswordChanged`.
- [x] Alur lupa password (permintaan, status dicek tiap 5 detik, password sementara tampil sekali; token permintaan di cookie httpOnly).
- [x] Logout dan penanganan token kedaluwarsa (401 mengarahkan ke login).
- [x] Batas percobaan login tetap bekerja di balik dua lapis proxy: Next meneruskan IP asli lewat `CF-Connecting-IP`; diuji: IP A terkena batas 429 sementara IP B tidak.


**Temuan penting untuk Fase 8 (pengalihan jalur):** login Next.js memakai token di cookie, sedangkan halaman booking/checkout Laravel masih memakai session. Pengguna yang login di Next.js akan terlihat belum login di halaman booking Laravel. Karena itu `/login`, `/akun`, dan `/lupa-password` Next.js **tidak boleh dialihkan sebelum Fase 6 selesai**. Urutan yang aman: tahap A hanya halaman publik; tahap B login, akun, booking, dan checkout sekaligus.

Uji ujung ke ujung (Puppeteer, 29 pemeriksaan): daftar, login salah, konfirmasi password, cookie httpOnly, ubah profil, ganti password, logout, `next` berbahaya diabaikan, token dicabut tanpa putaran, hapus akun, lupa password sampai password sementara dan paksa ganti, batas percobaan per IP.

### Fase 6: Booking dan checkout (L)

Bagian dengan logika terbanyak. **Selesai di lokal (belum di-commit, belum di-deploy).**

- [x] Keranjang di sisi klien (`localStorage`, `src/lib/cart.ts`): bertahan saat muat ulang dan setelah login, badge di navbar, layanan dan produk tidak boleh dicampur (aturan versi lama), qty produk dibatasi stok. Tidak ada tulis ke database sebelum pesanan dibuat (keranjang "pending" di Blade tidak dipakai lagi).
- [x] Form booking: tanggal, jam, barber, dengan pemeriksaan jam penuh lewat `/api/slot` (diteruskan ke `/booking-slots`); formulir menolak kirim saat jam penuh.
- [x] Checkout layanan dan ringkasan (`/checkout`).
- [x] Pembelian produk: alamat (diisi dari profil), pencarian kecamatan/kota, pilihan kurir dan ongkir (RajaOngkir lewat Laravel). Alamat dan ongkir digabung dalam satu halaman checkout (versi lama dua halaman).
- [x] Pembayaran: transfer bank, e-wallet, bayar di tempat; halaman gateway simulasi (VA, hitung mundur); halaman `/pembayaran/{id}` dan `/pembayaran/{id}/gateway`.
- [x] Struk (`/struk/{id}`) dengan QR dibuat di server (SVG, tanpa skrip CDN) dan tombol cetak.
- [x] Riwayat di `/akun`: bayar, lihat struk, ubah jadwal, batalkan, ulasan (kirim, ubah, hapus).
- [x] Setiap aksi tercatat di log aktivitas lewat API yang sama dengan aplikasi (diperiksa: booking, bayar, ubah jadwal, batal, ulasan).
- [x] Celah API ditutup: `POST /booking` hanya menerima layanan dan barber aktif, `POST /booking/produk` hanya produk aktif (sebelumnya hanya dicek ada atau tidak; versi web lama memeriksa status). Tes ditambahkan.
- [x] API: `dibuat_pada` ditambahkan ke data pesanan (aditif, untuk tanggal struk).

Uji ujung ke ujung (Puppeteer, 50 pemeriksaan): keranjang (tahan muat ulang, tolak campuran, badge), checkout tanpa login dialihkan lalu kembali setelah daftar, booking + gateway BCA + struk lunas + QR, slot bentrok ditolak, booking tunai, ubah jadwal, batal, ulasan (kirim dan hapus), pembelian produk (qty, tujuan, ongkir RajaOngkir sungguhan, GoPay, total dan berat dihitung server, stok berkurang), struk dan pembayaran milik orang lain 404, endpoint ongkir/slot menolak akses tanpa sesi atau data salah, tanpa galat JavaScript.

Perbedaan yang disengaja dari versi Blade: (1) layanan selalu 1 sesi per item (API membuat qty 1); (2) pilihan metode transfer/e-wallet baru tercatat saat "Bayar Sekarang" di gateway, bukan saat memilih; (3) pembayaran tunai berakhir di halaman struk "Belum Dibayar", bukan di `/akun`; (4) QR struk dibuat di server.

### Fase 7: Pengujian kesetaraan dan keamanan (M)

- [x] Daftar kesetaraan fitur: `docs/KESETARAAN_FITUR.md`. Satu kekurangan: unggah **foto profil** belum ada di Next.js (API tidak mendukungnya).
- [x] Uji ujung ke ujung (Puppeteer) untuk alur utama: daftar, login, booking, ubah, batal, bayar, ulasan, hapus akun (Fase 5 dan 6: 29 + 50 pemeriksaan).
- [x] Kontrak API terhadap Laravel (20 tes). Aplikasi Flutter diperiksa secara statis (rute dan kolom yang dikirim tetap diterima; perubahan Fase 6 hanya memperketat input yang memang tidak valid dan menambah `dibuat_pada`).
- [x] Header keamanan di Next (`next.config.ts`): CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, HSTS, COOP; `X-Powered-By` dimatikan. Diuji di Chrome: 11 halaman x 2 lebar layar tanpa pelanggaran CSP dan tombol Google tetap tampil.
- [x] Tidak ada rahasia di peramban: bundel klien dipindai (tidak ada `REVALIDATE_SECRET`, alamat API, kunci, token); satu-satunya nilai `NEXT_PUBLIC_*` adalah ID klien Google (publik).
- [x] Akses tanpa login ke halaman terlindungi: `/akun`, `/checkout`, `/pembayaran/*`, `/struk/*` mengalihkan ke login; `/api/ongkir/*` 401; pesanan milik akun lain 404.
- [x] Tampilan di lebar 375 px (emulasi) tanpa meluap ke samping.
- [ ] Uji di HP nyata (Android) dan peramban lain (butuh perangkat; dilakukan pemilik proyek).
- [x] Uji ujung ke ujung diulang dengan header CSP aktif (akun 29, reset password, pesanan 51 pemeriksaan termasuk tanpa pelanggaran CSP dan HTML akun tanpa token), tes Laravel 20 lulus.
- Keputusan foto profil: tidak dimigrasikan (opsi 1, default) kecuali pemilik proyek meminta endpoint unggah.

### Temuan 2026-12-12: DNS kontainer 4 detik per lookup

Diagnostik sementara di produksi menunjukkan SETIAP penerjemahan nama host di dalam kontainer menunggu ±4,0 detik (DNS bawaan Docker `127.0.0.11`), sedangkan TCP, handshake MySQL, dan query cepat (koneksi MySQL 4,0 dtk hampir seluruhnya DNS). Itu penyebab utama jeda 4,5 detik pada login, booking, dan ongkir (dan "5 detik lebih" yang dikeluhkan dosen). Perbaikan: `docker-entrypoint.sh` memetakan host yang dipakai (database, Google, RajaOngkir, domain sendiri) ke `/etc/hosts` dan menyegarkannya tiap 5 menit. Hasil di produksi: login 4,6 -> 0,6 dtk, login Google 4,5 -> 0,8 dtk, `booking-slots` 4,5 -> 0,35 dtk, DNS 4009 -> 0 ms, MySQL 4012 -> 2 ms. `DB_PERSISTENT` tidak lagi diperlukan. Host tambahan yang kena masalah serupa bisa ditambahkan lewat env `PIN_DNS_EXTRA` (dipisah spasi).

### Status Fase 8 (2026-12-12): selesai, Blade pelanggan dihapus

Next.js menjadi satu-satunya situs pelanggan di produksi. Kode Blade pelanggan (`FrontController`, `FrontCustomerController`, `BookingController`, `RajaOngkirController`, middleware `IsCustomer`, `resources/views/frontend`, rute pelanggan di `routes/web.php`) dihapus. Arsip: tag git `blade-terakhir` dan backup lokal di komputer pengembang. Panel admin (`/backend/*`) dan API tidak berubah (22 halaman admin dan seluruh tes lulus setelah penghapusan).

### Fase 8: Deploy bertahap (M)

- [ ] Pasang reverse proxy dengan pemisahan jalur (lihat Aturan Keras).
- [ ] Jalankan Next.js di **subdomain percobaan** dahulu dan uji bersama teman pemilik server.
- [ ] Pindahkan trafik bertahap: halaman publik lebih dulu, lalu akun, lalu booking.
- [ ] Siapkan **rencana mundur**: satu perubahan konfigurasi proxy mengembalikan semua rute ke Blade.
- [ ] Pantau error dan waktu respons beberapa hari.
- [ ] Setelah stabil, nonaktifkan rute Blade pelanggan (jangan hapus kodenya dulu).

### Fase 9: Optimasi (M) 🎯

Dikerjakan **setelah** migrasi berjalan, dan tiap butir diukur dengan Lighthouse (sebelum dan sesudah).

**Target awal (boleh disesuaikan di Fase 0):**

| Metrik | Target |
|---|---|
| TTFB halaman publik (cache hangat) | di bawah 300 ms |
| LCP (mobile, 4G) | di bawah 2,5 dtk |
| CLS | di bawah 0,1 |
| Skor Lighthouse Performance (mobile) | 90 ke atas |
| JavaScript awal | tidak lebih dari ±200 KB terkompresi |

**Gambar**

- [ ] Ganti semua `<img>` dengan `next/image` (WebP/AVIF otomatis, ukuran sesuai layar).
- [ ] **Lazy loading** untuk gambar di bawah lipatan layar; gambar utama (LCP) diberi `priority`.
- [ ] Isi `width`, `height`, dan `sizes` supaya tata letak tidak bergeser.
- [ ] Gunakan `placeholder="blur"` atau warna latar sementara.
- [ ] Manfaatkan varian kecil yang sudah dibuat server (`thumb_sm_`, `thumb_md_`, `thumb_lg_`) atau biarkan optimizer Next.js yang membuatnya.

**Kode dan pemuatan**

- [ ] **Lazy load komponen berat** dengan `next/dynamic` (peta, kalender, dialog, QR) dan muat hanya saat dibutuhkan.
- [ ] Pecah kode per rute (otomatis di App Router) dan periksa dengan `@next/bundle-analyzer`.
- [ ] Gunakan Server Components sebanyak mungkin; Client Components hanya untuk bagian interaktif.
- [ ] Buang pustaka yang tak terpakai (Bootstrap JS penuh, jQuery bila ada); impor hanya yang dipakai.
- [ ] `next/font` untuk font (tanpa permintaan ke Google Fonts), dengan `display: swap`.
- [ ] Skrip pihak ketiga (analitik, widget) dimuat dengan `next/script` strategi `lazyOnload`.

**Data dan cache**

- [ ] ISR dengan `revalidate` yang wajar untuk semua halaman katalog.
- [ ] **Streaming dan Suspense**: tampilkan kerangka halaman dulu, data menyusul (`loading.tsx`, `<Suspense>`).
- [ ] Ambil data paralel (`Promise.all`), jangan berurutan.
- [ ] Prefetch tautan penting (`<Link>` bawaan) dan prefetch data yang hampir pasti dibuka.
- [ ] Cache di Cloudflare untuk aset statis (`/_next/static/*` dengan `immutable`) dan gambar.
- [ ] `stale-while-revalidate` pada balasan API publik.
- [ ] Kompresi Brotli aktif di proxy atau Cloudflare.

**Pengalaman pengguna**

- [ ] Skeleton loading untuk daftar produk dan layanan.
- [ ] Halaman yang tetap bisa dipakai saat jaringan lambat (batas waktu dan tombol coba lagi).
- [ ] Penerapan `Web Vitals` ke log sederhana untuk memantau pengguna sungguhan.
- [ ] Ukur ulang dan simpan laporan di `docs/performa/sesudah/` bersama tabel perbandingan.

### Fase 10: Panel admin (opsional, L)

Bukan prioritas karena yang menunggu lama adalah pengunjung, bukan admin.

- [ ] Putuskan: tetap Blade (disarankan) atau pindah.
- [ ] Bila tetap Blade: terapkan perbaikan kecepatan Fase 1 (query, index, pagination).
- [ ] Bila pindah: butuh API admin baru dengan izin per peran (`CheckPermission`), log realtime, API Tester, laporan PDF, absensi. Jadikan proyek terpisah.

### Fase 11: Penutup (S)

- [ ] Perbarui `README.md` (arsitektur baru, cara menjalankan, diagram).
- [ ] Perbarui `docker-compose.yml` dan dokumentasi deploy untuk dua kontainer.
- [ ] Perbarui `PANDUAN_KODE_MOBILE_II.md` dan laporan bila dipakai untuk penilaian.
- [ ] Hapus view Blade pelanggan yang tidak dipakai setelah masa pemantauan.
- [ ] Tulis ringkasan hasil: tabel sebelum dan sesudah, pelajaran yang didapat.

---

## 5. Risiko

| Risiko | Dampak | Pencegahan |
|---|---|---|
| Alamat `/api` berubah dan aplikasi Flutter tidak bisa terhubung | tinggi | pemisahan jalur di proxy; aturan keras di bagian 2 |
| Migrasi tidak mempercepat karena database tetap jauh | tinggi | Fase 0 dan 1; andalkan ISR dan cache; minta database didekatkan |
| Data lama (katalog) tampil usang karena cache | sedang | revalidasi saat admin mengubah data |
| Token tercuri lewat XSS | tinggi | cookie `httpOnly`, CSP |
| Pekerjaan terlalu besar sebelum tenggat | sedang | kerjakan per fase; Fase 4 sudah memberi hasil nyata |
| Server hanya mengizinkan satu kontainer | sedang | tanyakan di awal; alternatif Vercel |
| Celah API (ongkir, stok, bayar) terbuka lebih lebar lewat web baru | sedang | perbaiki di Fase 2 sebelum web baru dipakai |
| Tampilan berbeda dari yang sekarang | rendah | tangkapan layar pembanding di Fase 4 |

## 6. Urutan yang disarankan bila waktu terbatas

1. Fase 0 dan Fase 1 (cepat, terukur, hampir tanpa risiko).
2. Fase 2, 3, 4 (halaman publik lewat Next.js dengan ISR): ini sudah memberi sebagian besar peningkatan kecepatan.
3. Fase 9 untuk bagian yang menyangkut gambar dan lazy load.
4. Fase 5, 6, 7, 8 (akun dan booking) bila waktu masih ada.
5. Fase 10 hanya bila ada alasan khusus.
