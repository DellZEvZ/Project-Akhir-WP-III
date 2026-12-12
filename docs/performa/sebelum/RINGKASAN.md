# Hasil Fase 0: kondisi awal website produksi

Diukur 9 Desember 2026 dari laptop pengembang ke `https://barbershop.seretia.link`.
Data mentah: `ttfb.csv`, `header.txt`, `lighthouse-*.report.html` (buka di peramban) dan `.json`.
Lighthouse 12.8.2, mode mobile, simulasi jaringan 4G lambat, **satu kali jalan per halaman** (angka bisa bergeser antar jalan).

## 1. Waktu respons server (TTFB, detik)

Lantai jaringan (`/robots.txt`, dilayani cache Cloudflare): **±0,5 dtk** dari laptop ini.

| Halaman | Permintaan pertama | Permintaan ke-2 dan ke-3 |
|---|---|---|
| `/` | 4,48 | 0,73 dan 1,03 |
| `/layanan` | 5,97 | 1,27 dan 0,80 |
| `/layanan/31` | 4,93 | 0,62 dan 0,82 |
| `/barber` | 4,63 | 0,51 dan 0,75 |
| `/galeri` | 4,69 | 0,50 dan 0,48 |
| `/produk` | 4,89 | 0,64 dan 0,63 |
| `/produk/7` | 4,71 | 0,81 dan 0,48 |
| `/katalog` | 4,56 | 0,70 dan 0,47 |
| `/api/barber` | 4,68 | 0,54 dan 0,79 |
| `/api/galeri` | 4,51 | 0,83 dan 1,06 |
| `/login`, `/backend/login` (tanpa data katalog) | 0,70 dan 0,77 | 0,5 sampai 1,25 |

**Temuan 1.** Saat cache ada, server menjawab dalam 0,5 sampai 1,3 dtk, hanya 0 sampai 0,8 dtk di atas lantai jaringan. Saat cache kosong, jawabannya **4,5 sampai 6 dtk**. Halaman login yang tidak mengambil katalog tidak punya lonjakan itu. Ini cocok dengan dugaan database yang jauh (±1 dtk per query).
Cache katalog di kode hanya berumur **10 menit** (`FrontController::ingat`) dan **5 menit** untuk API (`CatalogApiController::CACHE_TTL`). Jadi tiap beberapa menit ada pengunjung yang menunggu 4 sampai 6 detik. Cache juga kosong setiap kontainer dimulai ulang atau saat admin mengubah data.

**Temuan 2.** Halaman HTML dikirim dengan `Cache-Control: no-cache, private` dan `cf-cache-status: DYNAMIC`, jadi Cloudflare tidak menyimpannya. Kompresi Brotli sudah aktif (dari Cloudflare).

## 2. Lighthouse (mobile)

| Halaman | Skor | FCP | LCP | Total unduhan | Gambar |
|---|---|---|---|---|---|
| Beranda | **66** | 2,4 dtk | **85,6 dtk** | **19.209 KB** | 19 berkas, 18.891 KB |
| Layanan | 76 | 2,8 dtk | 4,6 dtk | 2.766 KB | 2.448 KB |
| Produk | 70 | 2,7 dtk | 16,1 dtk | 2.857 KB | 2.539 KB |
| Detail produk | 93 | 2,3 dtk | 2,7 dtk | 2.149 KB | 1.832 KB |

Waktu respons server di Lighthouse hanya 344 sampai 529 ms; JavaScript hanya 54 KB; CLS nyaris nol.

**Temuan 3 (terbesar). Masalah utama halaman adalah gambar yang sangat besar, bukan PHP.**

| Berkas | Ukuran | Dipakai di |
|---|---|---|
| `hero-slide-2.jpg` | 2.811 KB | beranda |
| `section-galeri-bg.jpg` | 2.753 KB | beranda |
| `section-layanan-bg.jpg` | 2.750 KB | beranda |
| `hero-slide-1.jpg`, `hero-slide-3.jpg` | 2.211 dan 2.161 KB | beranda |
| `header-layanan.jpg` | 1.781 KB | layanan |
| `header-produk.jpg` | 2.166 KB | produk |
| `makarizo-barber-daily-gel.png` | 1.592 KB | detail produk |

- Lima gambar hero beranda saja sekitar 12 MB. Gambar di luar layar yang bisa ditunda: ±2,7 MB.
- Estimasi Lighthouse bila diubah ke format modern: hemat 1,0 sampai 1,4 MB per halaman; bila ukurannya disesuaikan layar: hemat 0,3 sampai 1,8 MB.
- Beberapa gambar sudah memakai `loading="lazy"`, tetapi gambar latar dan hero tidak terbantu.
- CSS menghambat render (120 sampai 510 ms), tiga font memakan ±200 KB, dan 9 sampai 21 berkas tidak punya masa simpan cache yang panjang.

## 3. Yang belum terukur

- [ ] Jumlah query per halaman (butuh MySQL lokal; **tidak dinyalakan** karena memori laptop sempat habis dan ada catatan untuk tidak menyalakannya tanpa diminta).
- [ ] Latensi satu query ke database produksi secara langsung (tidak ada akses langsung; hanya disimpulkan dari selisih cache kosong dan cache ada).
- [ ] Pengukuran dari jaringan lain (hotspot HP) untuk membandingkan dengan pengguna nyata.

## 4. Kesimpulan untuk keputusan migrasi

1. **Penyebab lambat nomor satu adalah ukuran gambar** (beranda 19 MB). Itu bisa diperbaiki di Laravel dalam beberapa jam (kompres, ubah ke WebP, beberapa ukuran, lazy load) tanpa Next.js.
2. **Penyebab nomor dua adalah cache kosong** yang membuat satu pengunjung menunggu 4 sampai 6 detik. Perbaikannya: umur cache lebih panjang dengan penghapusan saat data berubah (sudah ada), pemanasan cache setelah deploy, dan cache di Cloudflare. Next.js dengan ISR memberi efek yang sama.
3. **Next.js tetap bermanfaat** (`next/image`, ISR, lazy load komponen, streaming), tetapi hasil terbesar muncul dari dua perbaikan di atas. Urutan yang disarankan: perbaiki gambar dan cache dulu (Fase 1), ukur ulang, baru putuskan seberapa besar migrasi masih dibutuhkan.

Target awal yang diusulkan (setelah optimasi): skor Lighthouse mobile 90 ke atas di empat halaman, beranda di bawah 1,5 MB, LCP di bawah 2,5 dtk, TTFB di bawah 300 ms untuk halaman yang di-cache, dan tidak ada permintaan pertama yang lebih dari 1,5 dtk.
