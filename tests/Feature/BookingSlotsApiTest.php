<?php

it('menolak permintaan slot tanpa tanggal', function () {
    $this->getJson('/api/booking-slots')->assertStatus(422);
});

it('mengembalikan daftar jam terisi dengan bentuk kontrak', function () {
    $this->getJson('/api/booking-slots?tanggal=2030-01-01')
        ->assertOk()
        ->assertJsonStructure(['success', 'data' => ['taken'], 'message']);
});
