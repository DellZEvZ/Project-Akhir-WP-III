<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use App\Models\Layanan;
use App\Models\Barber;
use App\Models\Galeri;
use App\Models\Produk;
use App\Models\Kategori;

class FrontController extends Controller
{
    /** Umur cache halaman publik (detik). Penghapusan saat data berubah ditangani lewat versi (lihat lupakan()). */
    private const CACHE_TTL = 21600; // 6 jam

    /** Key penyimpan nomor versi cache halaman publik. */
    private const KEY_VERSI = 'front:versi';

    /**
     * Cache data katalog publik selama 6 jam.
     *
     * Database berada di server terpisah dan koneksinya lambat: permintaan yang
     * harus membuka koneksi ke database bisa memakan 4-6 detik (hasil ukur Fase 0,
     * docs/performa/sebelum/RINGKASAN.md), sedangkan halaman yang cache-nya terisi
     * dilayani kurang dari 1 detik. Karena itu umur cache dibuat panjang.
     *
     * Data tidak menjadi usang: saat Layanan/Produk/Barber/Galeri/Kategori berubah,
     * AppServiceProvider memanggil lupakan() yang menaikkan nomor versi, sehingga
     * semua key lama otomatis tidak terpakai (file store tidak mendukung hapus per pola).
     *
     * Hanya dipakai untuk tampilan default; hasil pencarian/filter TIDAK
     * di-cache karena kombinasinya banyak dan jarang berulang.
     */
    private function ingat(string $key, \Closure $fn)
    {
        $versi = (int) Cache::get(self::KEY_VERSI, 1);

        return Cache::remember("front:v{$versi}:{$key}", now()->addSeconds(self::CACHE_TTL), $fn);
    }

    /**
     * Buat seluruh cache halaman publik usang (dipanggil saat data katalog berubah).
     * Kegagalan cache tidak boleh menggagalkan penyimpanan data di panel admin.
     */
    public static function lupakan(): void
    {
        try {
            Cache::forever(self::KEY_VERSI, (int) Cache::get(self::KEY_VERSI, 1) + 1);
        } catch (\Throwable $e) {
            report($e);
        }
    }

    // Homepage
    public function index()
    {
        $data = $this->ingat('front:beranda', fn () => [
            'layananUnggulan' => Layanan::where('status', 'aktif')->latest()->take(6)->get(),
            'barbers'         => Barber::where('status', 'aktif')->take(4)->get(),
            'galeris'         => Galeri::latest()->take(8)->get(),
            'produkUnggulan'  => Produk::where('status', 1)->latest()->take(4)->get(),
        ]);

        return view('frontend.v_beranda.index', $data);
    }

    // Semua layanan + pencarian
    public function layanan(Request $request)
    {
        $ambil = fn () => Layanan::where('status', 'aktif')
            ->when($request->filled('search'), fn ($q) => $q->where('nama_layanan', 'like', '%' . $request->search . '%'))
            ->orderBy('harga')
            ->paginate(9)
            ->withQueryString();

        $layanans = $request->filled('search')
            ? $ambil()
            : $this->ingat('front:layanan:p' . $request->integer('page', 1), $ambil);

        return view('frontend.v_layanan.index', [
            'layanans' => $layanans,
            'search'   => $request->search,
        ]);
    }

    // Detail layanan
    public function layananDetail($id)
    {
        $key  = "front:layanan:detail:{$id}";
        $data = $this->ingat($key, fn () => [
            'layanan' => Layanan::where('status', 'aktif')->find($id),
            'lainnya' => Layanan::where('status', 'aktif')->where('id', '!=', $id)->take(3)->get(),
        ]);

        if (! $data['layanan']) {
            Cache::forget($key); // jangan simpan hasil "tidak ditemukan"
            abort(404);
        }

        return view('frontend.v_layanan.detail', $data);
    }

    // Tim barber
    public function barber()
    {
        $barbers = $this->ingat(
            'front:barber',
            fn () => Barber::where('status', 'aktif')->orderBy('nama')->get()
        );

        return view('frontend.v_barber.index', compact('barbers'));
    }

    // Galeri
    public function galeri(Request $request)
    {
        $ambil = fn () => Galeri::query()
            ->when($request->filled('tipe'), fn ($q) => $q->where('tipe', $request->tipe))
            ->latest()
            ->paginate(12)
            ->withQueryString();

        $galeris = $request->filled('tipe')
            ? $ambil()
            : $this->ingat('front:galeri:p' . $request->integer('page', 1), $ambil);

        return view('frontend.v_galeri.index', [
            'galeris' => $galeris,
            'tipe'    => $request->tipe,
        ]);
    }

    // Katalog produk
    public function produk(Request $request)
    {
        $adaFilter = $request->filled('search') || $request->filled('kategori');

        $ambil = fn () => Produk::where('status', 1)
            ->when($request->filled('search'), fn ($q) => $q->where('nama_produk', 'like', '%' . $request->search . '%'))
            ->when($request->filled('kategori'), fn ($q) => $q->where('kategori_id', $request->kategori))
            ->latest()
            ->paginate(9)
            ->withQueryString();

        $produks = $adaFilter
            ? $ambil()
            : $this->ingat('front:produk:p' . $request->integer('page', 1), $ambil);

        $kategoris = $this->ingat('front:kategori', fn () => Kategori::all());

        return view('frontend.v_produk.index', [
            'produks'   => $produks,
            'kategoris' => $kategoris,
            'search'    => $request->search,
        ]);
    }

    // Detail produk
    public function produkDetail($id)
    {
        $key  = "front:produk:detail:{$id}";
        $data = $this->ingat($key, fn () => [
            'produk'  => Produk::where('status', 1)->find($id),
            'lainnya' => Produk::where('status', 1)->where('id', '!=', $id)->take(4)->get(),
        ]);

        if (! $data['produk']) {
            Cache::forget($key); // jangan simpan hasil "tidak ditemukan"
            abort(404);
        }

        return view('frontend.v_produk.detail', $data);
    }

    // Katalog gabungan: layanan + produk dalam satu halaman
    public function catalog(Request $request)
    {
        $search = $request->search;
        $tab    = $request->get('tab', 'layanan');

        $ambilLayanan = fn () => Layanan::where('status', 'aktif')
            ->when($search, fn ($q) => $q->where('nama_layanan', 'like', "%{$search}%"))
            ->orderBy('harga')
            ->get();

        $ambilProduk = fn () => Produk::where('status', 1)
            ->when($search, fn ($q) => $q->where('nama_produk', 'like', "%{$search}%"))
            ->latest()
            ->get();

        $layanans = $search ? $ambilLayanan() : $this->ingat('front:catalog:layanan', $ambilLayanan);
        $produks  = $search ? $ambilProduk()  : $this->ingat('front:catalog:produk', $ambilProduk);

        return view('frontend.v_catalog.index', compact('layanans', 'produks', 'search', 'tab'));
    }
}
