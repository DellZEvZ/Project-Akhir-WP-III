<?php

// Situs pelanggan dilayani Next.js; Laravel hanya melayani API dan panel admin.
test('halaman utama Laravel mengarah ke login admin (situs pelanggan ada di Next.js)', function () {
    $this->get('/')->assertRedirect(route('backend.login'));
});

test('rute situs pelanggan lama sudah dihapus dari Laravel', function () {
    foreach (['/layanan', '/produk', '/katalog', '/akun', '/booking', '/keranjang', '/pembayaran/1', '/struk/1', '/auth/google/redirect'] as $url) {
        $this->get($url)->assertNotFound();
    }
});

test('login admin tetap tersedia', function () {
    $this->get('/backend/login')->assertOk();
});
