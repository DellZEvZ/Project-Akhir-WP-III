<?php

use Database\Seeders\KatalogProdukSeeder;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /** Mengisi katalog produk di server (entrypoint menjalankan migrate --force). */
    public function up(): void
    {
        (new KatalogProdukSeeder())->run();
    }

    public function down(): void
    {
        // Data katalog sengaja dipertahankan: produk bisa sudah dipakai pada pesanan.
    }
};
