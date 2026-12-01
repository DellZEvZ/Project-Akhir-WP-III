<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Halaman API Tester (khusus Super Admin). Permintaan ke API dikirim langsung
 * dari browser (fetch ke /api di domain yang sama), BUKAN lewat server ini,
 * sehingga tidak ada risiko server dipakai menembak alamat lain (SSRF).
 */
class ApiTesterController extends Controller
{
    private function otorisasi(): void
    {
        abort_unless(auth()->user()->hasRole('super-admin'), 403, 'Hanya Super Admin.');
    }

    public function index()
    {
        $this->otorisasi();

        return view('backend.v_api_tester.index', [
            'judul'     => 'API Tester',
            'catalog'   => config('api_catalog'),
            'resources' => collect(config('api_resources.resources'))
                ->map(fn ($r) => ['path' => $r['path'], 'desc' => $r['desc'], 'auth' => $r['auth'], 'tester' => $r['tester']])
                ->values(),
        ]);
    }

    /**
     * Statistik tiap resource untuk dashboard: jumlah record, hits, hit terakhir, skema kolom.
     * Hits dibaca langsung dari cache berkas (murah). Jumlah record dan skema memakai query
     * database yang lambat (~1 detik per query), jadi di-cache: record 60 detik, skema 1 jam.
     */
    public function resources()
    {
        $this->otorisasi();

        $file = Cache::store('file');
        $peka = config('api_resources.sensitive_columns');

        $records = $file->remember('apires:records', 60, function () {
            $out = [];
            foreach (config('api_resources.resources') as $r) {
                try {
                    $out[$r['path']] = $r['table'] ? DB::table($r['table'])->count() : null;
                } catch (\Throwable $e) {
                    report($e);
                    $out[$r['path']] = null;
                }
            }

            return $out;
        });

        $skema = $file->remember('apires:skema', 3600, function () use ($peka) {
            $out = [];
            foreach (config('api_resources.resources') as $r) {
                $out[$r['path']] = [];
                if (!$r['table']) {
                    continue;
                }
                try {
                    foreach (Schema::getColumns($r['table']) as $c) {
                        if (in_array($c['name'], $peka, true)) {
                            continue;
                        }
                        $out[$r['path']][] = ['name' => $c['name'], 'type' => $c['type'], 'primary' => $c['name'] === 'id'];
                    }
                } catch (\Throwable $e) {
                    report($e);
                }
            }

            return $out;
        });

        $total = 0;
        $data = collect(config('api_resources.resources'))->map(function ($r) use ($file, $records, $skema, &$total) {
            $hits = (int) $file->get('apihits:' . $r['path'], 0);
            $last = $file->get('apilast:' . $r['path']);
            $total += $hits;

            return [
                'path'     => $r['path'],
                'table'    => $r['table'],
                'records'  => $records[$r['path']] ?? null,
                'hits'     => $hits,
                'last_hit' => $last ? date('c', (int) $last) : null,
                'columns'  => $skema[$r['path']] ?? [],
            ];
        })->values();

        return response()->json(['resources' => $data, 'total_hits' => $total]);
    }
}
