<?php

// Uji kontrak: bentuk balasan katalog publik yang dipakai aplikasi Flutter dan Next.js.

it('layanan: tanpa parameter tetap daftar lengkap tanpa meta', function () {
    $r = $this->getJson('/api/layanan')->assertOk()
        ->assertJsonStructure(['success', 'data', 'message']);
    expect($r->json())->not->toHaveKey('meta');
    if ($r->json('data')) {
        expect($r->json('data.0'))->toHaveKeys(['id', 'nama', 'harga', 'durasi', 'deskripsi', 'gambar']);
    }
});

it('produk: bentuk item sesuai kontrak', function () {
    $r = $this->getJson('/api/produk')->assertOk();
    expect($r->json())->not->toHaveKey('meta');
    if ($r->json('data')) {
        expect($r->json('data.0'))->toHaveKeys(['id', 'nama', 'harga', 'stok', 'berat', 'kategori', 'deskripsi', 'gambar']);
    }
});

it('produk: per_page membatasi data dan memberi meta', function () {
    $total = count($this->getJson('/api/produk')->json('data'));
    $r = $this->getJson('/api/produk?per_page=2&page=1')->assertOk();
    expect(count($r->json('data')))->toBe(min(2, $total));
    expect($r->json('meta'))->toMatchArray(['page' => 1, 'per_page' => 2, 'total' => $total]);
});

it('produk: halaman di luar batas dijepit dan per_page dibatasi 100', function () {
    $r = $this->getJson('/api/produk?per_page=1000&page=999')->assertOk();
    expect($r->json('meta.per_page'))->toBe(100);
    expect($r->json('meta.page'))->toBe($r->json('meta.last_page'));
});

it('produk: filter kategori hanya mengembalikan kategori itu', function () {
    $semua = $this->getJson('/api/produk')->json('data');
    if (!$semua) { expect(true)->toBeTrue(); return; }
    $kat = $semua[0]['kategori'];
    $r = $this->getJson('/api/produk?kategori=' . urlencode($kat))->assertOk();
    foreach ($r->json('data') as $p) expect($p['kategori'])->toBe($kat);
});

it('barber dan galeri memiliki bentuk kontrak', function () {
    $this->getJson('/api/barber')->assertOk()->assertJsonStructure(['success', 'data', 'message']);
    $this->getJson('/api/galeri')->assertOk()->assertJsonStructure(['success', 'data', 'message']);
});
