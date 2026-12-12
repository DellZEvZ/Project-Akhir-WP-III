<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;

/**
 * SEMENTARA: mengukur dari mana jeda ~4,5 detik pada permintaan yang membuka koneksi keluar
 * (database, Google). Hanya mengembalikan waktu dalam milidetik; tidak ada host database,
 * kredensial, atau data pengguna. HAPUS setelah penyebabnya ketemu.
 */
class DiagWaktuController extends Controller
{
    private function ukur(callable $fn): array
    {
        $t = microtime(true);
        try {
            $hasil = $fn();
            return ['ms' => (int) round((microtime(true) - $t) * 1000), 'hasil' => $hasil];
        } catch (\Throwable $e) {
            return ['ms' => (int) round((microtime(true) - $t) * 1000), 'galat' => class_basename($e)];
        }
    }

    private function curlGoogle(bool $ipv4): array
    {
        $ch = curl_init('https://oauth2.googleapis.com/tokeninfo?id_token=diag');
        curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15, CURLOPT_CONNECTTIMEOUT => 10]);
        if ($ipv4) curl_setopt($ch, CURLOPT_IPRESOLVE, CURL_IPRESOLVE_V4);
        curl_exec($ch);
        $i = curl_getinfo($ch);
        $err = curl_errno($ch);
        curl_close($ch);
        $ms = fn ($k) => (int) round(($i[$k] ?? 0) * 1000);

        return ['dns' => $ms('namelookup_time'), 'connect' => $ms('connect_time'), 'tls' => $ms('appconnect_time'),
                'mulai_terima' => $ms('starttransfer_time'), 'total' => $ms('total_time'), 'kode' => $i['http_code'] ?? 0, 'curl_err' => $err];
    }

    public function __invoke()
    {
        $c = config('database.connections.mysql');
        $host = (string) ($c['host'] ?? '');
        $port = (int) ($c['port'] ?? 3306);

        $resolv = @file_get_contents('/etc/resolv.conf') ?: '';
        $out = [
            'sementara' => true,
            'db_host_adalah_ip' => (bool) filter_var($host, FILTER_VALIDATE_IP),
            'resolv' => [
                'jumlah_nameserver' => preg_match_all('/^nameserver\s/m', $resolv),
                'docker_dns' => str_contains($resolv, '127.0.0.11'),
                'opsi' => trim(implode(' | ', array_map('trim', preg_grep('/^(options|search)\s/', explode("\n", $resolv))))),
            ],
            'persisten_aktif' => (bool) ($c['options'][\PDO::ATTR_PERSISTENT] ?? false),
        ];

        // 1) Resolusi nama
        $out['dns_ms'] = [
            'db' => $this->ukur(fn () => $host !== '' ? gethostbyname($host) !== $host || filter_var($host, FILTER_VALIDATE_IP) : null),
            'google_oauth' => $this->ukur(fn () => gethostbyname('oauth2.googleapis.com') !== 'oauth2.googleapis.com'),
            'komerce' => $this->ukur(fn () => gethostbyname('rajaongkir.komerce.id') !== 'rajaongkir.komerce.id'),
            'publik' => $this->ukur(fn () => gethostbyname('barbershop.seretia.link') !== 'barbershop.seretia.link'),
            'google_oauth_lagi' => $this->ukur(fn () => gethostbyname('oauth2.googleapis.com') !== 'oauth2.googleapis.com'),
        ];

        // 2) TCP ke database saja (tanpa handshake MySQL)
        $out['tcp_db_ms'] = $this->ukur(function () use ($host, $port) {
            $s = @fsockopen($host, $port, $errno, $errstr, 8);
            if ($s) { fclose($s); return 'tersambung'; }
            return 'gagal:' . $errno;
        });

        // 3) Koneksi MySQL penuh dan satu query, lalu koneksi kedua (apakah lebih cepat?)
        foreach (['pdo_1', 'pdo_2'] as $k) {
            $out[$k] = $this->ukur(function () use ($c, $host, $port) {
                $t = microtime(true);
                $pdo = new \PDO("mysql:host={$host};port={$port};dbname={$c['database']}", $c['username'], $c['password'], [\PDO::ATTR_TIMEOUT => 12]);
                $sambung = (int) round((microtime(true) - $t) * 1000);
                $t = microtime(true);
                $pdo->query('SELECT 1')->fetchAll();

                return ['sambung_ms' => $sambung, 'query_ms' => (int) round((microtime(true) - $t) * 1000)];
            });
        }

        // 4) Panggilan HTTPS ke Google: rincian tahap, dengan dan tanpa IPv6
        $out['google_default'] = $this->curlGoogle(false);
        $out['google_ipv4'] = $this->curlGoogle(true);

        return response()->json($out);
    }
}
