<?php

namespace App\Console\Commands;

use App\Models\Layanan;
use App\Models\Produk;
use Illuminate\Console\Command;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;

/**
 * Memanaskan cache halaman dan API publik.
 *
 * Permintaan pertama yang harus membuka koneksi ke database bisa memakan 4-6 detik
 * (lihat docs/performa/sebelum/RINGKASAN.md). Perintah ini mengisi cache lebih dulu
 * (dipanggil entrypoint saat kontainer mulai) supaya pengunjung pertama tidak menunggu.
 */
class PanaskanCache extends Command
{
    protected $signature = 'katalog:panaskan {--maks=60 : Batas jumlah halaman detail}';

    protected $description = 'Isi cache halaman dan API publik agar pengunjung pertama tidak menunggu database';

    public function handle(Kernel $kernel): int
    {
        // Jangan menulis berkas session untuk setiap permintaan pemanasan.
        config(['session.driver' => 'array']);

        $url = ['/', '/layanan', '/barber', '/galeri', '/produk', '/katalog',
                '/api/layanan', '/api/produk', '/api/barber', '/api/galeri'];

        $maks = max(0, (int) $this->option('maks'));
        foreach (Layanan::where('status', 'aktif')->limit($maks)->pluck('id') as $id) {
            $url[] = "/layanan/{$id}";
        }
        foreach (Produk::where('status', 1)->limit($maks)->pluck('id') as $id) {
            $url[] = "/produk/{$id}";
        }

        $mulai = microtime(true);
        $gagal = 0;
        foreach ($url as $u) {
            try {
                $respons = $kernel->handle(Request::create($u, 'GET'));
                if ($respons->getStatusCode() >= 400) {
                    $gagal++;
                    $this->warn("{$u} -> {$respons->getStatusCode()}");
                }
            } catch (\Throwable $e) {
                $gagal++;
                $this->warn("{$u} -> {$e->getMessage()}");
            }
        }

        $this->info(sprintf('Cache dipanaskan: %d halaman, %d gagal, %.1f detik.', count($url), $gagal, microtime(true) - $mulai));

        return self::SUCCESS;
    }
}
