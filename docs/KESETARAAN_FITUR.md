# Kesetaraan fitur: situs pelanggan lama (Blade) dan baru (Next.js)

Sumber daftar lama: `routes/web.php` (rute non-`backend`). Status diperiksa dengan uji ujung ke ujung (Puppeteer) di lokal.

| Rute lama (Blade) | Padanan Next.js | Status |
|---|---|---|
| `/` | `/` | Ada |
| `/layanan`, `/layanan/{id}` | sama | Ada |
| `/produk`, `/produk/{id}` | sama | Ada |
| `/barber`, `/galeri`, `/katalog` | sama | Ada |
| `GET/POST /login`, `POST /register` | `/login` (tab Login dan Daftar) | Ada |
| `POST /logout` | tombol Keluar (aksi server) | Ada |
| `/auth/google/redirect`, `/callback` | Google Identity Services di `/login` | Ada (cara beda: tanpa pengalihan) |
| (tidak ada di Blade) lupa password | `/lupa-password` | Baru, mengikuti API yang sudah ada |
| `/akun` ubah nama, HP, alamat | `/akun` | Ada |
| `/akun` ubah **foto profil** | – | **Belum ada** (lihat catatan) |
| `/akun` ganti password, hapus akun | `/akun` | Ada (di Blade tidak ada; mengikuti API) |
| `/akun` riwayat + Bayar + Struk | `/akun` | Ada |
| `/booking` keranjang, `/booking/add/{id}`, `add-produk`, `update`, `remove` | `/keranjang` (di peramban) | Ada (cara beda: tanpa pesanan `pending` di database) |
| `/booking/checkout`, `/booking/slots`, `/booking/confirm` | `/checkout`, `/api/slot` | Ada |
| `/booking/shipping`, `shipping/update`, `shipping/search`, `shipping/cost` | bagian dari `/checkout`, `/api/ongkir/cari`, `/api/ongkir/biaya` | Ada (satu halaman) |
| `/pembayaran/{id}`, `POST`, `/gateway`, `/konfirmasi` | `/pembayaran/{id}`, `/pembayaran/{id}/gateway` | Ada |
| `/struk/{id}` | `/struk/{id}` | Ada |
| `POST /produk/{id}/beli` | tombol "Beli Sekarang" (keranjang) | Ada |
| (tidak ada di Blade) ubah jadwal, batal, ulasan dari web | `/akun` | Baru, mengikuti API |

## Catatan

- **Foto profil**: Blade mengizinkan unggah foto dari `/akun`. API `POST /me` tidak punya kolom foto (aplikasi mobile juga tidak memakainya), jadi Next.js belum bisa. Bila dibutuhkan, perlu endpoint unggah baru di Laravel (dengan batas ukuran dan tipe berkas). Keputusan di tangan pemilik proyek.
- **Perbedaan perilaku yang disengaja**: layanan 1 sesi per item; pilihan transfer atau e-wallet tercatat saat "Bayar Sekarang"; tunai berakhir di struk "Belum Dibayar"; QR struk dibuat di server.
- **Rute Blade yang tetap ada**: semua rute lama dibiarkan di Laravel sebagai jalan mundur (rollback) sampai Next.js stabil.
