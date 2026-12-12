<?php

namespace App\Support;

use Illuminate\Support\Facades\Http;

/**
 * Memberi tahu situs Next.js bahwa data katalog berubah, supaya cache-nya dihapus
 * saat itu juga. Gagal diam-diam: kegagalan Next.js tidak boleh menggagalkan
 * penyimpanan data di panel admin (cache Next tetap kedaluwarsa sendiri dalam 6 jam).
 */
class NextRevalidator
{
    /** @param string[] $tags salah satu dari: layanan, produk, barber, galeri */
    public static function kirim(array $tags): void
    {
        $url    = config('next.revalidate_url');
        $secret = config('next.revalidate_secret');
        if (!$url || !$secret || !$tags) {
            return;
        }

        try {
            Http::withToken($secret)->acceptJson()
                ->timeout(2)->connectTimeout(1)
                ->post($url, ['tags' => array_values(array_unique($tags))]);
        } catch (\Throwable $e) {
            report($e);
        }
    }

    /** Tag Next.js untuk model tertentu. */
    public static function tagUntuk(string $modelClass): array
    {
        return match (class_basename($modelClass)) {
            'Layanan'          => ['layanan'],
            'Produk', 'Kategori' => ['produk'],
            'Barber'           => ['barber'],
            'Galeri'           => ['galeri'],
            default            => [],
        };
    }
}
