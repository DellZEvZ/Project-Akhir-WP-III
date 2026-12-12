# Next.js (Fase 4), pengukuran lokal

Lighthouse mobile (simulasi 4G lambat), satu kali jalan per halaman, Next.js standalone + Laravel lokal. Angka bisa bergeser antar jalan.

| Halaman | Laravel Fase 1 (lokal) | Next.js Fase 4 (lokal) | Unduhan Next |
|---|---|---|---|
| Beranda | 70-73 | 78 | ±1,4 MB |
| Layanan | 76 | 88 | ±0,5 MB |
| Produk | 91 | 88 | ±0,5 MB |
| Detail produk | 72 | 87 | ±0,4 MB |

Catatan:
- Produk turun sedikit dibanding Laravel Fase 1 (91 menjadi 88); selisih ada pada kisaran antar jalan.
- Permintaan pertama untuk tiap gambar dan ukuran lambat karena `next/image` mengubah ukuran dan format saat itu (hasilnya lalu di-cache). Perlu pemanasan setelah deploy (Fase 9).
- Halaman yang membaca `searchParams` (layanan, produk, galeri, katalog) memakai Suspense dengan tinggi minimum agar tidak ada loncatan tata letak (CLS 0).
- Detail produk lama masih memuat foto asli yang besar dari server (sekarang dikecilkan oleh `next/image`).
- Belum diuji di produksi: angka di atas dari jaringan lokal.
