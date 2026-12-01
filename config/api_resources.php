<?php

/**
 * Daftar "Resource API" untuk dashboard di halaman API Tester (panel admin, Super Admin).
 *
 * - path   : alamat resource di bawah /api
 * - table  : tabel database penyimpan datanya (null = bukan tabel tunggal)
 * - desc   : keterangan singkat
 * - auth   : butuh token Bearer atau publik
 * - tester : [metode, path] endpoint yang dipilih tombol "Coba di Tester"
 * - segments : segmen URL pertama setelah /api yang dihitung sebagai hit resource ini
 */
return [
    // Kolom yang tidak pernah ditampilkan di skema (rahasia atau internal).
    'sensitive_columns' => [
        'password', 'remember_token', 'google_id', 'must_change_password',
        'password_temp_expires_at', 'temp_password_enc', 'token_hash',
    ],

    'resources' => [
        ['path' => '/layanan', 'table' => 'layanans',  'auth' => false, 'desc' => 'Katalog layanan', 'tester' => ['GET', '/layanan'], 'segments' => ['layanan']],
        ['path' => '/produk',  'table' => 'produk',    'auth' => false, 'desc' => 'Katalog produk',  'tester' => ['GET', '/produk'],  'segments' => ['produk']],
        ['path' => '/barber',  'table' => 'barbers',   'auth' => false, 'desc' => 'Daftar barber',   'tester' => ['GET', '/barber'],  'segments' => ['barber']],
        ['path' => '/galeri',  'table' => 'galeris',   'auth' => false, 'desc' => 'Galeri foto',     'tester' => ['GET', '/galeri'],  'segments' => ['galeri']],
        ['path' => '/booking', 'table' => 'orders',    'auth' => true,  'desc' => 'Booking dan pesanan customer', 'tester' => ['GET', '/booking'], 'segments' => ['booking']],
        ['path' => '/ulasan',  'table' => 'ulasans',   'auth' => true,  'desc' => 'Ulasan layanan',  'tester' => ['GET', '/ulasan'],  'segments' => ['ulasan']],
        ['path' => '/me',      'table' => 'customers', 'auth' => true,  'desc' => 'Akun customer (profil, ganti password, hapus akun)', 'tester' => ['GET', '/me'], 'segments' => ['me']],
        ['path' => '/auth',    'table' => null,        'auth' => false, 'desc' => 'Registrasi, login, login Google, logout, lupa password', 'tester' => ['POST', '/login'], 'segments' => ['register', 'login', 'logout', 'password']],
        ['path' => '/shipping', 'table' => null,       'auth' => true,  'desc' => 'Pencarian tujuan dan ongkos kirim', 'tester' => ['GET', '/shipping/search'], 'segments' => ['shipping']],
    ],
];
