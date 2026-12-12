<?php

// Kontrak autentikasi yang dipakai aplikasi Flutter. Jangan ubah bentuk balasan tanpa memperbarui aplikasi.

use App\Models\Customer;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Cache;

uses(DatabaseTransactions::class);

beforeEach(fn () => Cache::flush());

function emailUji(): string
{
    return 'kontrak-' . uniqid() . '@uji.test';
}

it('register: 201 dengan token dan data customer', function () {
    $r = $this->postJson('/api/register', ['nama' => 'Uji Kontrak', 'email' => emailUji(), 'password' => 'rahasia123'])
        ->assertStatus(201)
        ->assertJsonStructure(['success', 'data' => ['token', 'customer' => ['id', 'nama', 'email', 'no_hp', 'must_change_password']], 'message']);
    expect($r->json('data.customer.must_change_password'))->toBeFalse();
});

it('register: email ganda dan password pendek ditolak 422', function () {
    $email = emailUji();
    $this->postJson('/api/register', ['nama' => 'A', 'email' => $email, 'password' => 'rahasia123'])->assertStatus(201);
    $this->postJson('/api/register', ['nama' => 'B', 'email' => $email, 'password' => 'rahasia123'])->assertStatus(422);
    $this->postJson('/api/register', ['nama' => 'C', 'email' => emailUji(), 'password' => '123'])->assertStatus(422);
});

it('login: berhasil dengan token, salah password ditolak tanpa token', function () {
    $email = emailUji();
    $this->postJson('/api/register', ['nama' => 'Uji', 'email' => $email, 'password' => 'rahasia123']);

    $this->postJson('/api/login', ['email' => $email, 'password' => 'rahasia123'])
        ->assertOk()->assertJsonStructure(['success', 'data' => ['token', 'customer' => ['id', 'email']], 'message']);

    // Gagal login memakai format validasi Laravel: 422 dengan errors.email (dibaca aplikasi Flutter).
    $this->postJson('/api/login', ['email' => $email, 'password' => 'salahsalah'])
        ->assertStatus(422)
        ->assertJsonStructure(['message', 'errors' => ['email']]);
});

it('rute terproteksi menolak permintaan tanpa token', function () {
    $this->getJson('/api/me')->assertStatus(401);
    $this->getJson('/api/booking')->assertStatus(401);
    $this->postJson('/api/booking/produk', [])->assertStatus(401);
});

it('me dan logout bekerja dengan token Bearer', function () {
    $email = emailUji();
    $token = $this->postJson('/api/register', ['nama' => 'Uji', 'email' => $email, 'password' => 'rahasia123'])->json('data.token');

    $this->withHeader('Authorization', "Bearer $token")->getJson('/api/me')
        ->assertOk()->assertJsonPath('data.email', $email);

    $this->withHeader('Authorization', "Bearer $token")->postJson('/api/logout')->assertOk();
    expect(Customer::where('email', $email)->first()->tokens()->count())->toBe(0);
});
