# Deploy dan rollback Next.js (ringkas)

## Cara yang dipakai: Next.js di dalam kontainer Laravel yang sama (semua pengunjung, sejak 2026-12-12)

Next.js ikut di image Laravel (`project-akhir-wp-ii`), sehingga **tidak perlu kontainer, compose, atau aturan proxy baru** dari pemilik server; Watchtower yang sudah ada memasang pembaruannya. **Situs pelanggan Blade lama sudah dihapus**; arsipnya ada di tag git `blade-terakhir` dan di backup lokal (lihat bawah).

- `docker-entrypoint.sh` menjalankan Next di `127.0.0.1:3000` (latar belakang, diulang bila berhenti); Apache tetap proses utama.
- `docker/apache-next.conf` mengarahkan `/_next/*`, `/api/slot`, `/api/ongkir/*` dan semua halaman pelanggan (`/`, `/layanan`, `/produk`, `/barber`, `/galeri`, `/katalog`, `/login`, `/lupa-password`, `/akun`, `/keranjang`, `/checkout`, `/pembayaran/*`, `/struk/*`, `/sesi-berakhir`) ke Next. Laravel hanya melayani `/backend/*`, `/api/*`, `/storage/*`, `/image/*`.
- **Alamat lama** dialihkan 301: `/booking*` -> `/keranjang`, `/register` dan `/auth/google/*` -> `/login`, `/akun/update` -> `/akun`.
- **Next mati/restart:** Apache menampilkan `public/pemeliharaan.html` (503), bukan galat mentah; halamannya memuat ulang otomatis.
- Rahasia revalidasi dibuat otomatis tiap start; alamat publik default `https://barbershop.seretia.link` (ubah dengan env `NEXT_SITE_URL`).
- CI (`docker-image.yml`) membangun image, **menguji** Laravel dan Next hidup bersama, baru mendorong ke registry; uji gagal = image produksi tidak berubah.
- **Rollback ke situs Blade:** `git revert` commit "Hapus situs pelanggan Blade" lalu push (Watchtower menarik image lama), atau pulihkan dari tag `blade-terakhir`. Backup lengkap di komputer pengembang: `Documents/Backup Web Blade BarberFlow 2026-12-12/` (`repo-lengkap.bundle` berisi seluruh riwayat git; `berkas-dihapus/` berisi salinan berkas yang dihapus).

Bagian di bawah (kontainer Next terpisah) tetap berlaku bila suatu saat ingin memisahkannya.

## Tahap pengiriman (tiap tahap bisa berhenti di sini)

1. **Laravel saja** (Fase 1, 2, dan penghubung revalidasi): gambar kecil, cache 6 jam, API baru, perbaikan celah checkout. Aman dikirim tanpa Next.js: `NEXT_REVALIDATE_URL` kosong berarti tidak ada panggilan keluar.
2. **Image Next.js terbit di registry** (otomatis saat `web/**` berubah di `main`). Belum berjalan di server sampai pemilik server menambahkannya.
3. **Next.js berjalan di samping Laravel**, dicoba lewat subdomain atau alamat sementara. Pengunjung belum diarahkan.
4. **Pengalihan jalur** (Fase 8): halaman publik diarahkan ke Next.js, sisanya tetap ke Laravel.

## Variabel lingkungan

| Variabel | Di mana | Isi |
|---|---|---|
| `API_BASE_URL` | Next (build dan jalan) | `https://barbershop.seretia.link/api` atau alamat internal Laravel |
| `IMAGE_BASE_URL` | Next | alamat publik gambar bila beda dari host `API_BASE_URL` |
| `REVALIDATE_SECRET` | Next | string acak panjang |
| `ALLOWED_ORIGINS` | Next | domain publik bila proxy mengubah header Host (Server Action menolak asal yang berbeda) |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Next (saat build) | ID klien Google (publik); kosong = tombol Google tidak tampil. Harus SAMA dengan `GOOGLE_CLIENT_ID` di `.env` Laravel (backend mencocokkan audience token). Keputusan: pakai ID lama (yang dipakai Blade/produksi); Web client baru "Barbershop" (dibuat 2026-12-11) disimpan sebagai cadangan. Origin `https://barbershop.seretia.link` harus terdaftar di client yang dipakai. |
| `COOKIE_SECURE` | Next | kosongkan di produksi (bawaan true); `false` hanya untuk uji lokal tanpa HTTPS |
| `NEXT_REVALIDATE_URL` | Laravel | `http://<host-next>:3000/api/revalidate` |
| `NEXT_REVALIDATE_SECRET` | Laravel | sama persis dengan `REVALIDATE_SECRET` |

Build di CI memanggil API produksi (GET publik). Bila produksi mati saat build, build gagal dan image lama tetap dipakai.

## Cuplikan compose untuk server (diterapkan pemilik server)

```yaml
  web:
    image: dkr-reg.serenetia.com/dellzevz/project-akhir-wp-ii-web:latest
    restart: unless-stopped
    ports: ["3000:3000"]
    environment:
      API_BASE_URL: http://app/api          # alamat Laravel dari dalam jaringan compose
      IMAGE_BASE_URL: https://barbershop.seretia.link
      REVALIDATE_SECRET: ${REVALIDATE_SECRET}
```

Saat start, kontainer memanaskan cache gambar di latar belakang (`scripts/panaskan.mjs`, sekitar satu menit).

## Pemeriksaan setelah tiap tahap

- Laravel: `curl -I https://barbershop.seretia.link/image/logos/logo.png` harus memuat `max-age=2592000`; `/produk` pertama sesudah restart di bawah 1 detik; aplikasi Flutter masih bisa login, melihat katalog, dan checkout.
- Next.js: `node scripts/smoke.mjs <alamat-next>` harus "Semua pemeriksaan lulus".
- Revalidasi: ubah nama satu layanan di panel admin, halaman Next.js berubah dalam hitungan detik.

## Rollback

| Masalah | Tindakan | Waktu |
|---|---|---|
| Halaman Next.js bermasalah setelah pengalihan | Hapus aturan pengalihan jalur di Cloudflare/proxy; semua kembali ke Laravel (Blade tidak dihapus) | menit |
| Next.js mati | Pengunjung otomatis tidak terpengaruh bila pengalihan dilepas; Laravel tetap melayani | menit |
| Perubahan Laravel bermasalah | Tarik image Laravel sebelumnya (tag `sha-...` lama) | menit |
| Cache Laravel/Next salah isi | `php artisan cache:clear` dan `php artisan katalog:panaskan`; restart kontainer Next | menit |

Blade dan seluruh rute lama sengaja dipertahankan sampai Next.js terbukti stabil.

## Login dan pengalihan jalur

Login Next.js (cookie `bf_token`) dan login Blade (session Laravel) tidak saling mengenal, jadi jalur pelanggan dipindah **sekaligus** (tahap B), tidak satu per satu:

- **Tahap A** (publik): `/`, `/layanan`, `/produk`, `/barber`, `/galeri`, `/katalog`, dan `/_next/*`.
- **Tahap B** (pelanggan, Fase 6 sudah siap): `/login`, `/lupa-password`, `/akun`, `/keranjang`, `/checkout`, `/pembayaran/*`, `/struk/*`, dan `/api/slot`, `/api/ongkir/*`. Login Google di Next memakai Google Identity Services, jadi `/auth/google/*` milik Blade tidak lagi dipakai.
- **Tetap di Laravel**: `/backend/*` (admin), `/api/*` (aplikasi mobile dan Next), `/storage/*`, `/image/*` yang dipakai Blade.

Hati-hati dengan bentrok jalur: `/api/slot` dan `/api/ongkir/*` milik **Next** berada di bawah `/api/`, sedangkan `/api/*` lainnya milik Laravel. Aturan proxy harus mencocokkan jalur Next yang spesifik lebih dulu, atau memakai `/api/slot` dan `/api/ongkir/*` sebagai pengecualian sebelum aturan `/api/*`. Rute Blade lama (`/booking/*`, `/pembayaran/*` versi Blade) sengaja dibiarkan di Laravel tetapi tidak lagi dijangkau setelah tahap B; pesanan yang sudah dibuat tetap terbaca karena data sama.

Keranjang Blade yang tersimpan sebagai pesanan `pending` di database tidak dimigrasikan (tidak tampil di riwayat); pelanggan cukup mengisi ulang keranjang.

Next.js hanya boleh dijangkau lewat Cloudflare: IP pengunjung diambil dari `CF-Connecting-IP` dan diteruskan ke Laravel untuk batas percobaan login. Bila Next.js terbuka langsung ke internet, header itu bisa dipalsukan (Laravel sudah punya sifat yang sama).
