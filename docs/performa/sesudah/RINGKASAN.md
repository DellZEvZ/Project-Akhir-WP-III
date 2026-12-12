# Hasil Fase 1: percepatan di Laravel (belum di-deploy)

Dikerjakan 10 Desember 2026 di cabang `nextjs-migration`. **Belum ada commit, belum ada push, produksi belum disentuh.**
Perbandingan lokal: versi lama (folder cadangan) dan versi baru dijalankan berdampingan, diukur dengan Lighthouse yang sama (mobile, simulasi 4G lambat, satu kali jalan per halaman, jadi angka bisa bergeser).

## Hasil lokal

| Halaman | Versi | Skor | LCP | Unduhan |
|---|---|---|---|---|
| Beranda | lama | 61 | 90,3 dtk | 19.194 KB |
| Beranda | baru | 70–73 | 7,8 dtk | **2.413 KB** |
| Layanan | lama | 70 | 14,5 dtk | 2.751 KB |
| Layanan | baru | 76 | 5,9 dtk | 1.039 KB |
| Produk | lama | 71 | 15,6 dtk | 2.846 KB |
| Produk | baru | **91** | 3,2 dtk | 794 KB |
| Detail produk | lama | 73 | 10,7 dtk | 2.128 KB |
| Detail produk | baru | 72 | 9,9 dtk | 2.008 KB |

Data: `perbandingan-lokal.txt`, `lighthouse-*.json`, dan `lokal-lama/`.
Tampilan beranda dibandingkan lewat tangkapan layar desktop dan mobile: sama; semua latar yang ditunda tetap termuat setelah digulir, dan tidak ada galat di konsol maupun permintaan yang gagal.

## Perubahan

| # | Perubahan | Berkas |
|---|---|---|
| 1 | 13 gambar banner dikecilkan (24,4 MB menjadi 2,9 MB): lebar maksimal 1600 px (1280 px untuk yang potret), JPEG progresif, nama berkas sama sehingga tampilan tidak perlu diubah | `public/image/Assets/*.jpg` |
| 2 | Logo 129 KB menjadi 9 KB (tampil hanya setinggi 50 px) | `public/image/logos/logo.png` |
| 3 | Slide hero 2 sampai 5 dan latar section di beranda dimuat setelah halaman selesai atau saat mendekati layar (lazy load); gambar hero pertama di-preload | `v_beranda/index.blade.php` |
| 4 | Cache halaman publik dari 10 menit menjadi 6 jam, dengan **penghapusan otomatis saat admin mengubah data** (nomor versi cache) | `FrontController.php`, `AppServiceProvider.php` |
| 5 | Cache API publik dari 5 menit menjadi 6 jam (penghapusan saat data berubah sudah ada sebelumnya) | `CatalogApiController.php` |
| 6 | Perintah `php artisan katalog:panaskan` mengisi cache 38 halaman; dijalankan otomatis di latar belakang saat kontainer mulai (sebagai `www-data`) | `PanaskanCache.php`, `docker-entrypoint.sh` |
| 7 | Masa simpan cache untuk gambar, font, CSS, JS (30 dan 7 hari) | `public/.htaccess`, `Dockerfile` (`mod_expires`) |
| 8 | `preconnect` ke CDN dan font | `v_layouts/app.blade.php` |
| 9 | Opsi koneksi database persisten, **mati secara bawaan** (`DB_PERSISTENT`) | `config/database.php`, `docker-compose.yml` |

## Pengujian yang sudah dilakukan

- Jumlah query per halaman (MySQL lokal): **0 sampai 4 query**; dengan cache terisi **0 query**. Ini menunjukkan lambatnya di produksi bukan karena banyaknya query: halaman `/barber` (1 query) dan beranda (4 query) sama-sama 4,5 dtk di produksi, sehingga biaya terbesar kemungkinan **membuka koneksi ke database yang jauh**. Detail di `../sebelum/query-lokal.txt`.
- Perintah pemanasan: 38 halaman, 0 gagal, 0,6 dtk dari cache kosong; kedua kalinya 0,2 dtk.
- Penghapusan cache: mengubah satu layanan menaikkan nomor versi dari 1 ke 2.
- `php artisan test` lulus (2 tes bawaan; proyek ini hampir tidak punya tes otomatis).
- Sintaks PHP dan `entrypoint` diperiksa.

## Belum teruji (butuh server sungguhan)

- [ ] **Aturan `.htaccess` (`mod_expires`) dan pemanasan di entrypoint belum dicoba di Docker/Apache**; server lokal PHP tidak membaca `.htaccess`. Periksa setelah deploy: `curl -I https://barbershop.seretia.link/image/Assets/hero-slide-1.jpg` harus menampilkan `cache-control: max-age=2592000`, dan permintaan pertama ke `/produk` sesudah restart harus di bawah 1 detik.
- [ ] **Koneksi persisten** (`DB_PERSISTENT=true`): hipotesis yang belum terbukti. Uji di server: ukur `/barber` pertama sebelum dan sesudah.
- [ ] **Jaringan lain** (hotspot HP) dan **Lighthouse terhadap produksi** setelah deploy.

## Yang belum diselesaikan

- **Foto produk lama di storage** (misalnya `makarizo-barber-daily-gel.png`, 1,6 MB) masih besar. Berkasnya ada di volume server, bukan di Git. Perbaikan yang masuk akal: unggah ulang dalam ukuran kecil, atau `next/image` di fase Next.js.
- **Latar belakang karena biaya koneksi database**: perlu bantuan teman pemilik server (database lebih dekat, atau `skip-name-resolve` di server database bila dugaan penyebabnya pencarian nama).
- **Font** (±200 KB), **CSS Bootstrap dari CDN** yang menghambat render, dan `sweetalert2` di `<head>` belum disentuh.
- HTML belum di-cache oleh Cloudflare (`Cache-Control: no-cache, private`); perlu aturan cache di Cloudflare atau header dari aplikasi.

## Catatan untuk commit

Jangan ikut mengkomit `config/services.php` (milik pengguna) dan dua berkas Flutter yang hanya berubah akhir baris.
