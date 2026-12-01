# Barber Flow

**Barber Flow** adalah sistem manajemen barbershop yang terdiri dari tiga bagian yang saling terhubung:

1. **Aplikasi Android pelanggan** (Flutter): booking layanan, beli produk, bayar, beri ulasan, kelola akun.
2. **Website pelanggan** (Laravel): katalog, booking, keranjang, dan pembayaran lewat browser.
3. **Panel admin** (Laravel): mengelola barber, layanan, produk, galeri, pesanan, ulasan, dan memantau
   setiap aksi pelanggan secara realtime.

Aplikasi dan website memakai **REST API** yang sama, sehingga setiap aksi pelanggan di HP (daftar, login,
booking, bayar, ulasan, ubah profil, hapus akun) langsung tercatat dan terlihat di panel admin.

> Proyek akhir mata kuliah **Web Programming III** dan **Mobile Programming II**, Program Studi Sistem Informasi,
> Universitas Bina Sarana Informatika.

---

## Fitur utama

### Aplikasi Android (`barber_flow/`)
- Registrasi dan login dengan email/password (login Google tersedia bila client ID Android dikonfigurasi).
- Katalog layanan, produk, barber, dan galeri dari API.
- **Booking**: pilih layanan, barber, tanggal, dan jam; server menolak jadwal yang bentrok.
  Booking dapat **diubah** (jadwal/catatan) dan **dibatalkan** selama belum lunas.
- **Pembelian produk** dengan keranjang dan ongkos kirim.
- **Pembayaran** (simulasi transfer bank / e-wallet) dan struk dengan kode QR.
- **Ulasan**: beri, ubah, dan hapus ulasan (bintang 1-5 + komentar) untuk booking yang sudah selesai.
- **Akun**: ubah profil, ubah password, **hapus akun** (data pribadi dianonimkan, riwayat pesanan tetap ada).
- **Lupa password dengan persetujuan admin**: pelanggan mengajukan dari aplikasi, admin memverifikasi dan menyetujui,
  password sementara tampil di aplikasi, lalu pelanggan wajib membuat password baru.

### Panel admin (`/backend`)
- Dashboard ringkasan dan **Booking Terbaru**.
- CRUD barber, layanan, produk (dengan foto), kategori, galeri.
- **Manajemen booking**: ubah status (dikonfirmasi, selesai, dibatalkan), verifikasi pembayaran, statistik pendapatan.
- **Traffic & Aktivitas**: log semua aksi pelanggan dan admin (siapa, apa, IP, waktu, nilai sebelum/sesudah).
- **Ulasan**: moderasi ulasan pelanggan dan rata-rata rating.
- **Reset Password**: daftar permintaan lupa password, setujui/tolak, riwayat dengan detail penelusuran.
- **API Tester** (khusus Super Admin): menembak endpoint API langsung dari browser, plus daftar *Resource API*
  (jumlah record, jumlah hit, dan skema tabel tiap resource).
- **Live**: tombol di navbar untuk memperbarui Dashboard, Booking, Traffic, Ulasan, dan Reset Password secara
  otomatis tanpa memuat ulang halaman.
- Manajemen user dengan role & permission, absensi pegawai, inventaris aset, laporan, dan backup database.

### Website pelanggan (`/`)
Katalog layanan/produk/barber/galeri, akun pelanggan (termasuk login Google), keranjang booking, checkout,
pembayaran, cek ongkos kirim (RajaOngkir), dan struk.

---

## Teknologi

| Bagian | Teknologi |
|---|---|
| Backend & panel admin | PHP 8.2, Laravel 12, Laravel Sanctum (token API), MySQL/MariaDB |
| Tampilan admin | Blade, Bootstrap (template Matrix Admin), SweetAlert2 |
| Aplikasi mobile | Flutter (Dart 3), paket `http`, `shared_preferences`, `google_sign_in`, `qr_flutter` |
| Deploy | Docker, GitHub Actions, registry privat, Cloudflare |

## Arsitektur

```
 Aplikasi Flutter ──┐
                    ├──►  REST API Laravel (/api, token Bearer Sanctum)  ──►  MySQL
 Website pelanggan ─┘              │
                                   └──► activity_logs ──► Panel admin (/backend)
```

Setiap endpoint yang mengubah data menulis ke tabel `activity_logs`, sehingga admin bisa melihat dan menelusuri
aksi pelanggan dari aplikasi.

---

## Struktur repository

```
app/Http/Controllers/        Controller panel admin dan website
app/Http/Controllers/Api/    Controller REST API untuk aplikasi (Catalog, Customer, Booking, Ulasan)
app/Http/Middleware/         Middleware (wajib ganti password, penghitung hit API, dll.)
config/api_catalog.php       Daftar endpoint untuk API Tester
config/api_resources.php     Daftar resource untuk kartu Resource API
database/migrations/         Skema database
resources/views/backend/     Tampilan panel admin
resources/views/frontend/    Tampilan website pelanggan
routes/api.php               Rute REST API
routes/web.php               Rute website dan panel admin
barber_flow/                 Source aplikasi Flutter
.github/workflows/           CI: build dan push image Docker
```

## Ringkasan API

Semua respons berbentuk JSON. Endpoint bertanda 🔒 membutuhkan header `Authorization: Bearer <token>`.

| Metode | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/layanan`, `/api/produk`, `/api/barber`, `/api/galeri` | Katalog publik |
| POST | `/api/register`, `/api/login`, `/api/login/google` | Daftar dan masuk (dibatasi 10 percobaan/menit) |
| POST | `/api/password/forgot`, `/api/password/status` | Lupa password (persetujuan admin) |
| GET/POST/DELETE 🔒 | `/api/me` | Lihat, ubah, hapus akun |
| POST 🔒 | `/api/me/password`, `/api/logout` | Ganti password, keluar |
| GET/POST/PUT/DELETE 🔒 | `/api/booking`, `/api/booking/{id}` | CRUD booking |
| POST 🔒 | `/api/booking/produk`, `/api/booking/{id}/pay` | Beli produk, bayar |
| GET/POST/PUT/DELETE 🔒 | `/api/ulasan`, `/api/ulasan/{id}` | CRUD ulasan |
| GET/POST 🔒 | `/api/shipping/search`, `/api/shipping/cost` | Cek ongkos kirim |

Daftar lengkap beserta contoh body bisa dicoba langsung di menu **API Tester** panel admin.

---

## Menjalankan secara lokal

### Backend (Laravel)

Prasyarat: PHP 8.2+, Composer, MySQL (misalnya lewat Laragon/XAMPP), Node.js (opsional untuk aset).

```bash
composer install
cp .env.example .env          # lalu isi koneksi database
php artisan key:generate
php artisan migrate --seed
php artisan storage:link
php artisan serve             # http://127.0.0.1:8000
```

Panel admin: `http://127.0.0.1:8000/backend/login`.

### Aplikasi Flutter

Prasyarat: Flutter SDK 3.x dan perangkat/emulator Android.

```bash
cd barber_flow
flutter pub get

# Memakai server produksi (default)
flutter run

# Memakai server lokal: teruskan port HP ke laptop, lalu arahkan BASE_URL
adb reverse tcp:8000 tcp:8000
flutter run --dart-define=BASE_URL=http://127.0.0.1:8000/api

# Membuat APK
flutter build apk --release
```

---

## Deploy

Setiap push ke branch `main` menjalankan GitHub Actions yang membangun image Docker dan mendorongnya ke registry
privat. Server menarik image tersebut lewat `docker-compose.yml`; saat container start, `docker-entrypoint.sh`
menjalankan migrasi dan menyimpan cache konfigurasi, rute, dan view.

Variabel rahasia (kredensial database, `APP_KEY`, kunci API pihak ketiga) diisi lewat environment server,
bukan disimpan di repository.

---

## Tim

Proyek kelompok 2 orang: pengembangan teknis (backend, API, aplikasi) dan penyusunan laporan serta pengelolaan server.
