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
- Sesi login disimpan di memori: tetap masuk selama aplikasi hidup (termasuk di latar belakang), dan harus login
  lagi setelah aplikasi dipaksa berhenti atau digeser dari daftar aplikasi terbaru.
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

## Tampilan aplikasi

> Data pada gambar adalah data contoh.

### Masuk

| Selamat datang | Login | Lupa password | Menunggu persetujuan admin |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/01-welcome.jpg" width="220" alt="Selamat datang"> | <img src="docs/screenshots/02-login.jpg" width="220" alt="Login"> | <img src="docs/screenshots/14-lupa-password.jpg" width="220" alt="Lupa password"> | <img src="docs/screenshots/15-menunggu-persetujuan.jpg" width="220" alt="Menunggu persetujuan admin"> |

### Katalog

| Beranda | Layanan | Produk | Galeri |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/03-beranda.jpg" width="220" alt="Beranda"> | <img src="docs/screenshots/04-layanan.jpg" width="220" alt="Layanan"> | <img src="docs/screenshots/05-produk.jpg" width="220" alt="Produk"> | <img src="docs/screenshots/06-galeri.jpg" width="220" alt="Galeri"> |

### Booking dan pembayaran

| Detail layanan | Form pemesanan | Riwayat pesanan | Struk |
|:---:|:---:|:---:|:---:|
| <img src="docs/screenshots/07-detail-layanan.jpg" width="220" alt="Detail layanan"> | <img src="docs/screenshots/08-form-booking.jpg" width="220" alt="Form pemesanan"> | <img src="docs/screenshots/09-riwayat.jpg" width="220" alt="Riwayat pesanan"> | <img src="docs/screenshots/12-struk.jpg" width="220" alt="Struk"> |

### Ubah data (CRUD) dan akun

| Ubah booking | Ubah ulasan | Akun dan profil |
|:---:|:---:|:---:|
| <img src="docs/screenshots/10-ubah-booking.jpg" width="220" alt="Ubah booking"> | <img src="docs/screenshots/11-ulasan.jpg" width="220" alt="Ubah ulasan"> | <img src="docs/screenshots/13-akun.jpg" width="220" alt="Akun dan profil"> |

### Pembelian produk dan ongkos kirim

Ongkos kirim dihitung lewat layanan RajaOngkir berdasarkan tujuan dan kurir yang dipilih; total bayar = harga barang + ongkir.

| Detail produk | Keranjang | Cek ongkos kirim |
|:---:|:---:|:---:|
| <img src="docs/screenshots/16-detail-produk.jpg" width="220" alt="Detail produk"> | <img src="docs/screenshots/17-keranjang.jpg" width="220" alt="Keranjang"> | <img src="docs/screenshots/18-ongkos-kirim.jpg" width="220" alt="Cek ongkos kirim"> |

| Layanan kurir dipilih | Ringkasan dan total |
|:---:|:---:|
| <img src="docs/screenshots/19-ongkir-dipilih.jpg" width="220" alt="Layanan kurir dipilih"> | <img src="docs/screenshots/20-ringkasan-pesanan.jpg" width="220" alt="Ringkasan dan total"> |

### Metode pembayaran

> Pembayaran bersifat simulasi: tidak ada transaksi uang sungguhan.

| Transfer bank | E-wallet | Bayar di tempat |
|:---:|:---:|:---:|
| <img src="docs/screenshots/21-transfer-bank.jpg" width="220" alt="Transfer bank"> | <img src="docs/screenshots/22-ewallet.jpg" width="220" alt="E-wallet"> | <img src="docs/screenshots/23-bayar-di-tempat.jpg" width="220" alt="Bayar di tempat"> |

| Virtual account | Gateway e-wallet | Pembayaran berhasil |
|:---:|:---:|:---:|
| <img src="docs/screenshots/24-gateway-bank.jpg" width="220" alt="Virtual account"> | <img src="docs/screenshots/25-gateway-ewallet.jpg" width="220" alt="Gateway e-wallet"> | <img src="docs/screenshots/26-pembayaran-berhasil.jpg" width="220" alt="Pembayaran berhasil"> |

### Reset password dengan persetujuan admin

Pelanggan mengajukan dari aplikasi, admin memverifikasi lalu menyetujui, dan password sementara tampil sekali di aplikasi pemohon (disamarkan pada gambar).

| 1. Menunggu admin | 3. Password sementara | 4. Wajib buat password baru |
|:---:|:---:|:---:|
| <img src="docs/screenshots/15-menunggu-persetujuan.jpg" width="220" alt="1. Menunggu admin"> | <img src="docs/screenshots/27-password-sementara.jpg" width="220" alt="3. Password sementara"> | <img src="docs/screenshots/28-buat-password-baru.jpg" width="220" alt="4. Wajib buat password baru"> |

**2a. Panel admin: permintaan menunggu persetujuan**

<img src="docs/screenshots/admin-1-permintaan-reset.jpg" width="900" alt="2a. Panel admin: permintaan menunggu persetujuan">

**2b. Panel admin: reset disetujui**

<img src="docs/screenshots/admin-2-reset-disetujui.jpg" width="900" alt="2b. Panel admin: reset disetujui">

**2c. Panel admin: detail penelusuran permintaan**

<img src="docs/screenshots/admin-3-detail-reset.jpg" width="900" alt="2c. Panel admin: detail penelusuran permintaan">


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
web/                         Website pelanggan (Next.js); Laravel hanya API dan admin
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
