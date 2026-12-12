<?php

use App\Models\Customer;
use App\Models\Order;
use App\Models\Produk;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Http;
use Laravel\Sanctum\Sanctum;

uses(DatabaseTransactions::class);

function buatProduk(int $stok = 5): Produk
{
    $p = new Produk();
    $p->forceFill([
        'nama_produk' => 'Uji ' . uniqid(), 'harga' => 50000, 'stok' => $stok, 'berat' => 200,
        'status' => 1, 'detail' => 'x', 'foto' => 'x.jpg',
        'kategori_id' => \App\Models\Kategori::query()->value('id') ?? 1,
        'user_id' => \App\Models\User::query()->value('id') ?? 1,
    ]);
    $p->save();
    return $p;
}

function payloadProduk(Produk $p, int $qty, array $ganti = []): array
{
    return array_merge([
        'items' => [['produk_id' => $p->id, 'qty' => $qty]],
        'alamat_kirim' => 'Jl. Uji 1', 'kota_tujuan_id' => '123', 'kota_tujuan_label' => 'Kota Uji',
        'kurir' => 'jne', 'layanan_ongkir' => 'REG', 'biaya_ongkir' => 1, 'total_berat' => 1,
    ], $ganti);
}

function fakeOngkir(): void
{
    Http::fake(['*' => Http::response(['data' => [
        ['code' => 'jne', 'service' => 'REG', 'cost' => 15000, 'etd' => '2-3 day'],
    ]])]);
}

function pelangganUji(): Customer
{
    $c = Customer::create(['nama' => 'Uji', 'email' => uniqid() . '@uji.test', 'password' => bcrypt('rahasia123')]);
    Sanctum::actingAs($c);
    return $c;
}

it('memakai ongkir dan berat dari server, bukan dari klien', function () {
    pelangganUji(); fakeOngkir();
    $p = buatProduk(5);

    $res = $this->postJson('/api/booking/produk', payloadProduk($p, 2))->assertCreated();

    expect($res->json('data.biaya_ongkir'))->toBe(15000);
    $o = Order::find($res->json('data.id'));
    expect((float) $o->total_berat)->toBe(400.0);
    expect($p->fresh()->stok)->toBe(3);
});

it('menolak pesanan bila stok kurang dan tidak mengubah stok', function () {
    pelangganUji(); fakeOngkir();
    $p = buatProduk(1);

    $this->postJson('/api/booking/produk', payloadProduk($p, 2))->assertStatus(422);
    expect($p->fresh()->stok)->toBe(1);
});

it('menolak bila ongkir tidak bisa diverifikasi', function () {
    pelangganUji();
    Http::fake(['*' => Http::response(['data' => []])]);
    $p = buatProduk(5);

    $this->postJson('/api/booking/produk', payloadProduk($p, 1))->assertStatus(422);
    expect($p->fresh()->stok)->toBe(5);
});

it('pesanan batal tidak bisa dibayar dan pesanan lunas tidak dibayar dua kali', function () {
    $c = pelangganUji(); fakeOngkir();
    $p = buatProduk(5);
    $id = $this->postJson('/api/booking/produk', payloadProduk($p, 1))->json('data.id');

    $this->postJson("/api/booking/$id/pay", ['metode_bayar' => 'transfer', 'kanal_bayar' => 'BCA'])->assertOk();
    $this->postJson("/api/booking/$id/pay", ['metode_bayar' => 'transfer', 'kanal_bayar' => 'BCA'])->assertStatus(422);

    $batal = Order::create(['customer_id' => $c->id, 'status' => 'batal', 'jenis' => 'produk', 'total_harga' => 1000]);
    $this->postJson("/api/booking/{$batal->id}/pay", ['metode_bayar' => 'transfer', 'kanal_bayar' => 'BCA'])->assertStatus(422);
});

it('hanya menerima layanan, barber, dan produk yang aktif', function () {
    pelangganUji(); fakeOngkir();
    $now = now();
    $layanan = fn (string $status) => \Illuminate\Support\Facades\DB::table('layanans')->insertGetId([
        'nama_layanan' => 'Uji ' . uniqid(), 'harga' => 30000, 'durasi_menit' => 30, 'status' => $status,
        'created_at' => $now, 'updated_at' => $now,
    ]);
    $barber = fn (string $status) => \Illuminate\Support\Facades\DB::table('barbers')->insertGetId([
        'nama' => 'Uji ' . uniqid(), 'spesialisasi' => 'x', 'status' => $status, 'created_at' => $now, 'updated_at' => $now,
    ]);
    $besok = now()->addDay()->toDateString();
    $kirim = fn (int $l, int $b) => $this->postJson('/api/booking', [
        'layanan_ids' => [$l], 'barber_id' => $b, 'tanggal_booking' => $besok, 'jam_booking' => '10:00',
    ]);

    $kirim($layanan('nonaktif'), $barber('aktif'))->assertStatus(422);
    $kirim($layanan('aktif'), $barber('nonaktif'))->assertStatus(422);
    $kirim($layanan('aktif'), $barber('aktif'))->assertCreated();

    $p = buatProduk(5);
    $p->forceFill(['status' => 0])->save();
    $this->postJson('/api/booking/produk', payloadProduk($p, 1))->assertStatus(422);
    expect($p->fresh()->stok)->toBe(5);
});

it('menyembunyikan layanan kargo JTR untuk paket di bawah 10 kg', function () {
    pelangganUji();
    Http::fake(['*' => Http::response(['data' => [
        ['code' => 'jne', 'service' => 'JTR', 'cost' => 90000, 'etd' => '5 day'],
        ['code' => 'jne', 'service' => 'JTR<130', 'cost' => 600000, 'etd' => '5 day'],
        ['code' => 'jne', 'service' => 'REG', 'cost' => 23000, 'etd' => '3 day'],
    ]])]);

    $kecil = $this->postJson('/api/shipping/cost', ['destination' => '1', 'weight' => 240, 'courier' => 'jne'])->assertOk();
    expect(collect($kecil->json('data'))->pluck('service')->all())->toBe(['REG']);

    $besar = $this->postJson('/api/shipping/cost', ['destination' => '1', 'weight' => 12000, 'courier' => 'jne'])->assertOk();
    expect($besar->json('data'))->toHaveCount(3);
});

it('profil memberi tahu apakah akun punya password (akun Google tidak)', function () {
    $c = pelangganUji();
    $this->getJson('/api/me')->assertOk()->assertJsonPath('data.punya_password', true);

    $c->forceFill(['password' => null, 'google_id' => 'g-' . uniqid()])->save();
    $this->getJson('/api/me')->assertOk()->assertJsonPath('data.punya_password', false);

    // Akun Google boleh membuat password tanpa password lama, lalu berubah menjadi akun berpassword.
    $this->postJson('/api/me/password', ['password' => 'rahasia456'])->assertOk()->assertJsonPath('data.punya_password', true);
});

it('menolak booking dan ubah jadwal yang bentrok untuk barber, tanggal, dan jam yang sama', function () {
    $now = now();
    $layanan = \Illuminate\Support\Facades\DB::table('layanans')->insertGetId([
        'nama_layanan' => 'Uji ' . uniqid(), 'harga' => 30000, 'durasi_menit' => 30, 'status' => 'aktif',
        'created_at' => $now, 'updated_at' => $now,
    ]);
    $barber = \Illuminate\Support\Facades\DB::table('barbers')->insertGetId([
        'nama' => 'Uji ' . uniqid(), 'spesialisasi' => 'x', 'status' => 'aktif', 'created_at' => $now, 'updated_at' => $now,
    ]);
    $besok = now()->addDay()->toDateString();
    $isi = fn (string $jam) => ['layanan_ids' => [$layanan], 'barber_id' => $barber, 'tanggal_booking' => $besok, 'jam_booking' => $jam];

    pelangganUji();
    $a = $this->postJson('/api/booking', $isi('10:00'))->assertCreated()->json('data.id');

    pelangganUji(); // pelanggan lain
    $this->postJson('/api/booking', $isi('10:00'))->assertStatus(422);
    $b = $this->postJson('/api/booking', $isi('11:00'))->assertCreated()->json('data.id');

    // Memindahkan booking B ke jam milik A ditolak; ke jam bebas diterima.
    $this->putJson("/api/booking/$b", ['jam_booking' => '10:00'])->assertStatus(422);
    $this->putJson("/api/booking/$b", ['jam_booking' => '12:00'])->assertOk();
    expect(Order::find($b)->jam_booking)->toStartWith('12:00');
    expect(Order::find($a)->jam_booking)->toStartWith('10:00');
});
