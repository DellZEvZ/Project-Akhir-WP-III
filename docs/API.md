# Dokumentasi API BarberFlow

Dasar: `https://barbershop.seretia.link/api`. Balasan JSON: `{ "success": bool, "data": ..., "message": "..." }`.
Rute terproteksi memakai header `Authorization: Bearer <token Sanctum>`. Perubahan API harus **kompatibel mundur** dengan APK yang sudah terpasang; kontrak dijaga oleh `tests/Feature/*`.

Jalankan tes: `DB_CONNECTION=mysql DB_DATABASE=<db lokal> php artisan test` (MySQL lokal harus menyala).

## Publik

| Metode | Rute | Keterangan |
|---|---|---|
| GET | `/layanan`, `/layanan/{id}` | Layanan aktif. Item: `id, nama, harga, durasi, deskripsi, gambar` |
| GET | `/produk`, `/produk/{id}` | Produk aktif. Item: `id, nama, harga, stok, berat, kategori, deskripsi, gambar` |
| GET | `/barber` | `id, nama, spesialisasi, pengalaman, gambar` |
| GET | `/galeri` | `id, judul, tipe, keterangan, gambar` |
| GET | `/booking-slots?tanggal=YYYY-MM-DD&barber_id=` | `data.taken`: jam terisi (`["09:00"]`). Batas 60 permintaan/menit |

### Pagination dan filter (opsional, `/layanan` dan `/produk`)

| Parameter | Arti |
|---|---|
| `per_page` | 1 sampai 100. Bila diisi, balasan memuat `meta` |
| `page` | Mulai 1; di luar batas dijepit ke halaman terakhir |
| `kategori` | Hanya `/produk`; nama kategori persis (tanpa pembeda huruf besar/kecil) |
| `search` | Pencarian nama (tidak di-cache) |

Tanpa `per_page` balasan sama seperti sebelumnya (tanpa `meta`). Contoh:

```
GET /api/produk?per_page=2&page=1
{ "success": true, "data": [ {...}, {...} ], "message": "OK",
  "meta": { "page": 1, "per_page": 2, "total": 13, "last_page": 7 } }
```

Daftar katalog di-cache 6 jam dan dibuat usang otomatis saat admin mengubah data.

## Akun (batas percobaan `throttle:auth-api`)

`POST /register`, `POST /login`, `POST /login/google`, `POST /password/forgot`, `POST /password/status`.

## Terproteksi (Bearer)

| Metode | Rute | Keterangan |
|---|---|---|
| POST | `/logout` | |
| GET/POST/DELETE | `/me` | profil, ubah, hapus akun |
| POST | `/me/password` | ganti password |
| GET | `/booking` | riwayat (tanpa status `pending`) |
| POST | `/booking` | booking layanan: `layanan_ids[], barber_id, tanggal_booking, jam_booking, catatan`. Bentrok jadwal per barber → 422 |
| POST | `/booking/produk` | pesanan produk, lihat di bawah |
| GET/PUT/DELETE | `/booking/{id}` | detail, ubah jadwal, batalkan |
| POST | `/booking/{id}/pay` | `metode_bayar` (`transfer/ewallet/cash`), `kanal_bayar` |
| GET/POST/PUT/DELETE | `/ulasan`, `/ulasan/{id}` | ulasan |
| GET | `/shipping/search?search=` | cari tujuan (RajaOngkir) |
| POST | `/shipping/cost` | `destination, weight, courier` |

### `POST /booking/produk`

Body: `items[{produk_id, qty}], alamat_kirim, kota_tujuan_id, kota_tujuan_label, kurir, layanan_ongkir, biaya_ongkir, total_berat, catatan?, estimasi_ongkir?`.

Aturan server (tidak mempercayai klien):
- `total_berat` dihitung dari berat produk × qty; nilai kiriman diabaikan.
- `biaya_ongkir` dihitung ulang lewat RajaOngkir untuk `kurir` + `layanan_ongkir` (kolom `service`); bila tidak cocok atau RajaOngkir gagal → 422.
- Stok diperiksa dan dikurangi dalam satu transaksi; stok kurang → 422 dan stok tidak berubah.

### `POST /booking/{id}/pay`

Hanya pesanan berstatus `pending/confirmed`; pesanan batal atau yang sudah `lunas` → 422.

## Catatan perubahan (Fase 6)

- Data pesanan (`format()` di `/booking`, `/booking/{id}`, dst.) menambah `dibuat_pada` (`"d M Y H:i"`). Aditif: klien lama tidak terpengaruh.
- `POST /booking` hanya menerima `layanan_ids` dengan status `aktif` dan `barber_id` dengan status `aktif`; `POST /booking/produk` hanya produk `status = 1`. Selainnya 422. Katalog publik sudah hanya menampilkan yang aktif, jadi klien yang benar tidak terpengaruh.
