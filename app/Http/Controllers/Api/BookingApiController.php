<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Layanan;
use App\Models\Produk;
use App\Models\Barber;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\Rule;

class BookingApiController extends Controller
{

    /**
     * Jam yang sudah terisi pada satu tanggal (opsional untuk satu barber).
     * Logikanya sama dengan BookingController@slots (web). Publik: hanya jam, tanpa data pelanggan.
     * Path memakai /booking-slots agar tidak bentrok dengan /booking/{id}.
     */
    public function slots(Request $request)
    {
        $data = $request->validate([
            'tanggal'   => 'required|date_format:Y-m-d',
            'barber_id' => 'nullable|integer',
        ]);

        $q = Order::where('jenis', 'booking')
            ->whereIn('status', ['confirmed', 'done'])
            ->whereDate('tanggal_booking', $data['tanggal']);

        if (!empty($data['barber_id'])) {
            $q->where('barber_id', $data['barber_id']);
        }

        $taken = $q->pluck('jam_booking')
            ->map(fn ($j) => $j ? \Carbon\Carbon::parse($j)->format('H:i') : null)
            ->filter()->unique()->values();

        return response()->json(['success' => true, 'data' => ['taken' => $taken], 'message' => 'OK']);
    }

    /**
     * Catat aktivitas dari konteks API mobile/customer dengan aman.
     *
     * ActivityLogger::log() bawaan mengisi 'user_id' dari Auth::id() (guard
     * staff/admin) dan kolom itu punya FOREIGN KEY ke tabel `user`. Customer
     * TIDAK ada di tabel itu, jadi memanggilnya langsung dari controller ini
     * akan memicu SQLSTATE 23000 (constraint violation). Sebagai gantinya,
     * 'user_id' selalu dikosongkan (null) dan identitas customer disimpan di
     * kolom 'properties' (JSON, tanpa constraint).
     */
    private function logCustomerActivity(string $actionType, string $description, ?Order $order, array $extra = []): void
    {
        \App\Models\ActivityLog::create([
            'user_id'      => null,
            'action_type'  => $actionType,
            'module'       => 'booking',
            'subject_type' => $order ? Order::class : null,
            'subject_id'   => $order?->id,
            'description'  => $description,
            // Snapshot identitas customer: user_id dipakai admin, jadi nama customer
            // disimpan di properties agar kolom "Oleh" di panel admin bisa menampilkannya.
            'properties'   => array_merge([
                'customer_id'    => $order?->customer_id,
                'customer_nama'  => request()->user()?->nama,
                'customer_email' => request()->user()?->email,
            ], $extra),
            'ip_address'   => $this->clientIp(),
            'user_agent'   => request()->userAgent(),
        ]);
    }

    /**
     * IP asli pengguna. Di balik Cloudflare, request()->ip() berisi IP edge
     * Cloudflare; IP klien ada di CF-Connecting-IP. Hanya dipakai untuk log
     * (bukan keputusan keamanan), jadi header dipakai bila berisi IP valid.
     */
    private function clientIp(): ?string
    {
        $cf = request()->header('CF-Connecting-IP');

        return ($cf && filter_var($cf, FILTER_VALIDATE_IP)) ? $cf : request()->ip();
    }

    public function index(Request $request)
    {
        $orders = Order::with('orderItems.layanan', 'orderItems.produk', 'barber')
            ->where('customer_id', $request->user()->id)
            ->where('status', '!=', 'pending')
            ->whereNull('hidden_at')
            ->latest()
            ->get()
            ->map(fn ($o) => $this->format($o));

        return response()->json(['success' => true, 'data' => $orders]);
    }

    /**
     * Booking layanan (potong rambut, dll). Wajib pilih barber.
     * Validasi bentrok jadwal per-barber, sama seperti versi web.
     */
    public function store(Request $request)
    {
        $request->validate([
            'layanan_ids'     => 'required|array|min:1',
            // Hanya layanan dan barber yang aktif (sama seperti katalog dan versi web).
            'layanan_ids.*'   => ['integer', Rule::exists('layanans', 'id')->where('status', 'aktif')],
            'barber_id'       => ['required', 'integer', Rule::exists('barbers', 'id')->where('status', 'aktif')],
            'tanggal_booking' => 'required|date|after_or_equal:today',
            'jam_booking'     => 'required',
            'catatan'         => 'nullable|string|max:500',
        ]);

        // Cegah tabrakan jadwal: barber yang sama tidak boleh dibooking dobel pada tanggal+jam yang
        // sama. Barber lain tetap boleh jam yang sama. Baris barber dikunci selama pemeriksaan dan
        // pembuatan, supaya dua permintaan bersamaan tidak sama-sama lolos pemeriksaan (balapan).
        $order = DB::transaction(function () use ($request) {
            Barber::whereKey($request->barber_id)->lockForUpdate()->first();

            $bentrok = Order::where('jenis', 'booking')
                ->whereIn('status', ['confirmed', 'done'])
                ->where('barber_id', $request->barber_id)
                ->where('tanggal_booking', $request->tanggal_booking)
                ->where('jam_booking', $request->jam_booking)
                ->exists();
            if ($bentrok) {
                return null;
            }

            $order = Order::create([
                'customer_id'     => $request->user()->id,
                'status'          => 'confirmed',
                'jenis'           => 'booking',
                'barber_id'       => $request->barber_id,
                'tanggal_booking' => $request->tanggal_booking,
                'jam_booking'     => $request->jam_booking,
                'catatan'         => $request->catatan,
                'total_harga'     => 0,
            ]);

            $total = 0;
            foreach ($request->layanan_ids as $id) {
                $l = Layanan::find($id);
                $order->orderItems()->create([
                    'layanan_id' => $l->id,
                    'qty'        => 1,
                    'harga'      => $l->harga,
                ]);
                $total += $l->harga;
            }
            $order->update(['total_harga' => $total]);

            return $order;
        });

        if (!$order) {
            $barberNama = Barber::find($request->barber_id)->nama ?? 'Barber ini';
            return response()->json([
                'success' => false,
                'message' => "{$barberNama} sudah dibooking pada jam {$request->jam_booking} tanggal {$request->tanggal_booking}. Silakan pilih jam lain atau barber lain.",
            ], 422);
        }

        $this->logCustomerActivity('create', 'Mobile Booking Created', $order);

        return response()->json([
            'success' => true,
            'data'    => $this->format($order->load('orderItems.layanan', 'barber')),
            'message' => 'Booking berhasil dibuat',
        ], 201);
    }

    /**
     * Checkout pembelian produk (dikirim, perlu alamat & ongkos kirim).
     * items: [{produk_id, qty}], ongkir dikirim terpisah (sudah dihitung
     * lewat endpoint /shipping/cost sebelumnya).
     */
    public function storeProduk(Request $request)
    {
        $request->validate([
            'items'              => 'required|array|min:1',
            'items.*.produk_id'  => ['required', 'integer', Rule::exists('produk', 'id')->where('status', 1)],
            'items.*.qty'        => 'required|integer|min:1',
            'alamat_kirim'       => 'required|string|max:500',
            'kota_tujuan_id'     => 'required|string',
            'kota_tujuan_label'  => 'required|string',
            'kurir'              => 'required|string',
            'layanan_ongkir'     => 'required|string',
            'biaya_ongkir'       => 'required|numeric|min:0',
            'estimasi_ongkir'    => 'nullable|string',
            'total_berat'        => 'required|numeric|min:1',
            'catatan'            => 'nullable|string|max:500',
        ]);

        // Gabungkan item ganda (produk yang sama) agar pemeriksaan stok akurat.
        $qtyPerProduk = [];
        foreach ($request->items as $item) {
            $qtyPerProduk[$item['produk_id']] = ($qtyPerProduk[$item['produk_id']] ?? 0) + (int) $item['qty'];
        }

        // Berat dihitung server dari data produk, bukan dari kiriman klien.
        $produkRows = Produk::whereIn('id', array_keys($qtyPerProduk))->get()->keyBy('id');
        $beratServer = 0;
        foreach ($qtyPerProduk as $pid => $qty) {
            $beratServer += (float) ($produkRows[$pid]->berat ?? 0) * $qty;
        }
        $beratServer = max(1, (int) ceil($beratServer));

        // Ongkir dihitung ulang di server; nilai kiriman klien tidak dipercaya.
        $ongkir = $this->hitungOngkirServer($request->kota_tujuan_id, $beratServer, $request->kurir, $request->layanan_ongkir);
        if ($ongkir === null) {
            return response()->json([
                'success' => false,
                'message' => 'Ongkos kirim tidak dapat diverifikasi. Pilih ulang kurir dan layanan, lalu coba lagi.',
            ], 422);
        }

        try {
            $order = DB::transaction(function () use ($request, $qtyPerProduk, $beratServer, $ongkir) {
                // Kunci baris produk agar dua checkout bersamaan tidak membuat stok minus.
                $produk = Produk::whereIn('id', array_keys($qtyPerProduk))->lockForUpdate()->get()->keyBy('id');

                foreach ($qtyPerProduk as $pid => $qty) {
                    $p = $produk[$pid] ?? null;
                    if (!$p || $p->stok < $qty) {
                        throw new \RuntimeException('Stok ' . ($p->nama_produk ?? 'produk') . ' tidak mencukupi (tersisa ' . ($p->stok ?? 0) . ').');
                    }
                }

                $order = Order::create([
                    'customer_id'       => $request->user()->id,
                    'status'            => 'confirmed',
                    'jenis'             => 'produk',
                    'alamat_kirim'      => $request->alamat_kirim,
                    'kota_tujuan_id'    => $request->kota_tujuan_id,
                    'kota_tujuan_label' => $request->kota_tujuan_label,
                    'kurir'             => strtoupper($request->kurir),
                    'layanan_ongkir'    => $request->layanan_ongkir,
                    'biaya_ongkir'      => $ongkir['biaya'],
                    'estimasi_ongkir'   => $ongkir['estimasi'] ?? $request->estimasi_ongkir,
                    'total_berat'       => $beratServer,
                    'catatan'           => $request->catatan,
                    'total_harga'       => 0,
                ]);

                $total = 0;
                foreach ($qtyPerProduk as $pid => $qty) {
                    $p = $produk[$pid];
                    $order->orderItems()->create(['produk_id' => $p->id, 'qty' => $qty, 'harga' => $p->harga]);
                    $p->decrement('stok', $qty);
                    $total += $p->harga * $qty;
                }
                $order->update(['total_harga' => $total]);

                return $order;
            });
        } catch (\RuntimeException $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 422);
        }

        // Stok berubah lewat query langsung (tanpa event model): hapus cache katalog secara manual.
        \App\Http\Controllers\Api\CatalogApiController::forgetCache();
        \App\Http\Controllers\FrontController::lupakan();
        \App\Support\NextRevalidator::kirim(['produk']);

        $this->logCustomerActivity('create', 'Mobile Product Order Created', $order);

        return response()->json([
            'success' => true,
            'data'    => $this->format($order->load('orderItems.produk')),
            'message' => 'Pesanan produk berhasil dibuat',
        ], 201);
    }

    public function show(Request $request, $id)
    {
        $order = Order::with('orderItems.layanan', 'orderItems.produk', 'barber')
            ->where('customer_id', $request->user()->id)
            ->find($id);

        if (!$order) {
            return response()->json(['success' => false, 'message' => 'Booking tidak ditemukan'], 404);
        }

        return response()->json(['success' => true, 'data' => $this->format($order)]);
    }

    /**
     * Ubah jadwal booking layanan milik customer yang login (tanggal, jam,
     * barber, catatan). Hanya booking berstatus "confirmed" yang belum lunas.
     */
    public function update(Request $request, $id)
    {
        $order = Order::where('customer_id', $request->user()->id)->find($id);
        if (!$order) {
            return response()->json(['success' => false, 'message' => 'Booking tidak ditemukan'], 404);
        }
        if ($order->jenis !== 'booking') {
            return response()->json(['success' => false, 'message' => 'Hanya booking layanan yang bisa diubah'], 422);
        }
        if ($order->status !== 'confirmed') {
            return response()->json(['success' => false, 'message' => "Booking berstatus {$order->status_label} tidak bisa diubah"], 422);
        }
        if ($order->status_bayar === 'lunas') {
            return response()->json(['success' => false, 'message' => 'Booking yang sudah dibayar tidak bisa diubah. Hubungi admin.'], 422);
        }

        $request->validate([
            'barber_id'       => 'sometimes|integer|exists:barbers,id',
            'tanggal_booking' => 'sometimes|date|after_or_equal:today',
            'jam_booking'     => 'sometimes',
            'catatan'         => 'nullable|string|max:500',
        ]);

        $barberId = $request->input('barber_id', $order->barber_id);
        $tanggal  = $request->input('tanggal_booking', $order->tanggal_booking?->toDateString());
        $jam      = $request->input('jam_booking', $order->jam_booking);

        $sebelum = [
            'barber_id'       => $order->barber_id,
            'tanggal_booking' => $order->tanggal_booking?->toDateString(),
            'jam_booking'     => $order->jam_booking,
            'catatan'         => $order->catatan,
        ];

        // Bentrok jadwal (mengabaikan booking ini sendiri), diperiksa dan disimpan dalam satu
        // transaksi dengan baris barber terkunci agar tidak ada balapan antar permintaan.
        $berhasil = DB::transaction(function () use ($request, $order, $barberId, $tanggal, $jam) {
            Barber::whereKey($barberId)->lockForUpdate()->first();

            $bentrok = Order::where('jenis', 'booking')
                ->whereIn('status', ['confirmed', 'done'])
                ->where('id', '!=', $order->id)
                ->where('barber_id', $barberId)
                ->where('tanggal_booking', $tanggal)
                ->where('jam_booking', $jam)
                ->exists();
            if ($bentrok) {
                return false;
            }

            $order->update([
                'barber_id'       => $barberId,
                'tanggal_booking' => $tanggal,
                'jam_booking'     => $jam,
                'catatan'         => $request->has('catatan') ? $request->catatan : $order->catatan,
            ]);

            return true;
        });

        if (!$berhasil) {
            $barberNama = Barber::find($barberId)->nama ?? 'Barber ini';
            return response()->json([
                'success' => false,
                'message' => "{$barberNama} sudah dibooking pada jam {$jam} tanggal {$tanggal}. Silakan pilih jam lain atau barber lain.",
            ], 422);
        }

        $this->logCustomerActivity('update', 'Mobile Booking Updated', $order, [
            'sebelum' => $sebelum,
            'sesudah' => [
                'barber_id'       => $order->barber_id,
                'tanggal_booking' => $order->tanggal_booking?->toDateString(),
                'jam_booking'     => $order->jam_booking,
                'catatan'         => $order->catatan,
            ],
        ]);

        return response()->json([
            'success' => true,
            'data'    => $this->format($order->load('orderItems.layanan', 'orderItems.produk', 'barber')),
            'message' => 'Booking berhasil diubah',
        ]);
    }

    /**
     * Batalkan booking milik customer yang login. Data tidak dihapus: status
     * menjadi "batal" supaya tetap terlihat di panel admin.
     */
    public function destroy(Request $request, $id)
    {
        $order = Order::where('customer_id', $request->user()->id)->find($id);
        if (!$order) {
            return response()->json(['success' => false, 'message' => 'Booking tidak ditemukan'], 404);
        }
        if (!in_array($order->status, ['pending', 'confirmed'], true)) {
            return response()->json(['success' => false, 'message' => "Pesanan berstatus {$order->status_label} tidak bisa dibatalkan"], 422);
        }
        if ($order->status_bayar === 'lunas') {
            return response()->json(['success' => false, 'message' => 'Pesanan yang sudah dibayar tidak bisa dibatalkan. Hubungi admin.'], 422);
        }

        $order->update(['status' => 'batal']);

        $this->logCustomerActivity('delete', 'Mobile Booking Cancelled', $order, ['jenis' => $order->jenis]);

        return response()->json([
            'success' => true,
            'data'    => $this->format($order->load('orderItems.layanan', 'orderItems.produk', 'barber')),
            'message' => 'Pesanan dibatalkan',
        ]);
    }

    public function pay(Request $request, $id)
    {
        $request->validate([
            'metode_bayar' => 'required|in:transfer,cash,ewallet',
            'kanal_bayar'  => 'nullable|string|max:50',
        ]);

        $order = Order::where('customer_id', $request->user()->id)->find($id);
        if (!$order) {
            return response()->json(['success' => false, 'message' => 'Booking tidak ditemukan'], 404);
        }
        if (!in_array($order->status, ['pending', 'confirmed'], true)) {
            return response()->json(['success' => false, 'message' => "Pesanan berstatus {$order->status_label} tidak bisa dibayar"], 422);
        }
        if ($order->status_bayar === 'lunas') {
            return response()->json(['success' => false, 'message' => 'Pesanan ini sudah dibayar'], 422);
        }

        if ($request->metode_bayar === 'cash') {
            $order->update([
                'metode_bayar' => 'cash',
                'kanal_bayar'  => 'Bayar di Tempat',
                'status_bayar' => 'belum',
            ]);
        } else {
            $order->update([
                'metode_bayar' => $request->metode_bayar,
                'kanal_bayar'  => $request->kanal_bayar,
                'status_bayar' => 'lunas',
                'no_ref'       => 'BF-' . now()->format('ymdHis') . '-' . strtoupper(\Illuminate\Support\Str::random(4)),
                'dibayar_pada' => now(),
            ]);
        }

        $this->logCustomerActivity(
            'update',
            "Mobile Payment Processed via {$order->metode_bayar}",
            $order,
            ['metode_bayar' => $order->metode_bayar, 'no_ref' => $order->no_ref]
        );

        return response()->json([
            'success' => true,
            'data'    => [
                'id'                 => $order->id,
                'metode_bayar'       => $order->metode_bayar,
                'kanal_bayar'        => $order->kanal_bayar,
                'no_ref'             => $order->no_ref,
                'total_harga'        => (int) $order->total_harga,
                'biaya_ongkir'       => (int) $order->biaya_ongkir,
                'total_akhir'        => (int) $order->total_akhir,
                'status_bayar'       => $order->status_bayar,
                'status_bayar_label' => $order->status_bayar_label,
            ],
            'message' => 'Pembayaran tercatat',
        ]);
    }

    /**
     * Proxy pencarian tujuan RajaOngkir (sama seperti web).
     */
    public function searchShipping(Request $request)
    {
        $keyword = $request->input('search');
        if (!$keyword || strlen($keyword) < 3) {
            return response()->json(['success' => true, 'data' => []]);
        }

        $response = Http::timeout(10)->connectTimeout(5)->withHeaders([
            'key' => config('services.rajaongkir.api_key'),
        ])->get(config('services.rajaongkir.base_url') . '/destination/domestic-destination', [
            'search' => $keyword,
            'limit'  => 20,
            'offset' => 0,
        ]);

        $body = $response->json();

        return response()->json(['success' => true, 'data' => $body['data'] ?? []]);
    }

    /**
     * Proxy hitung ongkos kirim RajaOngkir (sama seperti web).
     */
    public function shippingCost(Request $request)
    {
        $request->validate([
            'destination' => 'required',
            'weight'      => 'required|numeric|min:1',
            'courier'     => 'required|string',
        ]);

        $response = Http::asForm()->timeout(10)->connectTimeout(5)->withHeaders([
            'key' => config('services.rajaongkir.api_key'),
        ])->post(config('services.rajaongkir.base_url') . '/calculate/domestic-cost', [
            'origin'      => config('services.rajaongkir.origin'),
            'destination' => $request->input('destination'),
            'weight'      => $request->input('weight'),
            'courier'     => $request->input('courier'),
        ]);

        $body = $response->json();
        $opsi = $body['data'] ?? [];

        // Layanan kargo JNE (JTR, JTR<130, JTR>130, JTR>200) punya tarif minimum untuk barang puluhan
        // kilogram, jadi untuk paket kecil (< 10 kg) hanya menampilkan harga yang menyesatkan.
        if ((float) $request->input('weight') < 10000) {
            $opsi = array_values(array_filter($opsi, fn ($o) => !preg_match('/^JTR/i', (string) ($o['service'] ?? ''))));
        }

        return response()->json(['success' => true, 'data' => $opsi]);
    }

    /**
     * Hitung ulang ongkir lewat RajaOngkir dan kembalikan ['biaya'=>int,'estimasi'=>?string]
     * untuk kurir+layanan yang dipilih. null bila tidak bisa diverifikasi.
     */
    private function hitungOngkirServer($tujuan, int $berat, string $kurir, string $layanan): ?array
    {
        try {
            $res = Http::asForm()->timeout(10)->connectTimeout(5)->withHeaders([
                'key' => config('services.rajaongkir.api_key'),
            ])->post(config('services.rajaongkir.base_url') . '/calculate/domestic-cost', [
                'origin'      => config('services.rajaongkir.origin'),
                'destination' => $tujuan,
                'weight'      => $berat,
                'courier'     => strtolower($kurir),
            ]);
        } catch (\Throwable $e) {
            report($e);
            return null;
        }

        foreach (($res->json('data') ?? []) as $opsi) {
            if (strcasecmp((string) ($opsi['service'] ?? ''), $layanan) === 0
                && (!isset($opsi['code']) || strcasecmp((string) $opsi['code'], $kurir) === 0)) {
                return ['biaya' => (int) ($opsi['cost'] ?? 0), 'estimasi' => $opsi['etd'] ?? null];
            }
        }

        return null;
    }

    private function format(Order $o): array
    {
        return [
            'id'                 => $o->id,
            'jenis'              => $o->jenis,
            'status'             => $o->status,
            'status_label'       => $o->status_label,
            'status_bayar'       => $o->status_bayar,
            'status_bayar_label' => $o->status_bayar_label,
            'metode_bayar'       => $o->metode_bayar,
            'kanal_bayar'        => $o->kanal_bayar,
            'no_ref'             => $o->no_ref,
            'dibayar_pada'       => $o->dibayar_pada?->format('d M Y H:i'),
            'dibuat_pada'        => $o->created_at?->format('d M Y H:i'),
            'tanggal_booking'    => $o->tanggal_booking?->toDateString(),
            'jam_booking'        => $o->jam_booking ? \Carbon\Carbon::parse($o->jam_booking)->format('H:i') : null,
            'barber'             => $o->barber ? ['id' => $o->barber->id, 'nama' => $o->barber->nama] : null,
            'alamat_kirim'       => $o->alamat_kirim,
            'kota_tujuan_label'  => $o->kota_tujuan_label,
            'kurir'              => $o->kurir,
            'layanan_ongkir'     => $o->layanan_ongkir,
            'estimasi_ongkir'    => $o->estimasi_ongkir,
            'biaya_ongkir'       => (int) $o->biaya_ongkir,
            'total_harga'        => (int) $o->total_harga,
            'total_akhir'        => (int) $o->total_akhir,
            'catatan'            => $o->catatan,
            'items'              => $o->orderItems->map(fn ($i) => [
                'nama'  => $i->produk_id ? ($i->produk->nama_produk ?? 'Produk') : ($i->layanan->nama_layanan ?? 'Layanan'),
                'tipe'  => $i->produk_id ? 'produk' : 'layanan',
                'qty'   => $i->qty,
                'harga' => (int) $i->harga,
            ]),
        ];
    }
}
