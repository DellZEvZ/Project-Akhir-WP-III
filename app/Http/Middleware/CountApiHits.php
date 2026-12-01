<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

/**
 * Menghitung "hits" per resource API untuk dashboard di API Tester.
 *
 * Disimpan di cache berkas (bukan database): database kita berlatensi tinggi
 * (~1 detik per query), sedangkan menulis berkas hanya beberapa milidetik.
 * Angkanya perkiraan: dua permintaan yang tepat bersamaan bisa terhitung satu,
 * dan "cache:clear" mengosongkannya.
 */
class CountApiHits
{
    public function handle(Request $request, Closure $next)
    {
        $response = $next($request);

        try {
            // Middleware global: hanya URL /api/* yang dihitung, preflight OPTIONS tidak.
            if ($request->is('api/*') && !$request->isMethod('OPTIONS')) {
                $resource = self::resourceFor($request->segment(2));
                if ($resource) {
                    $cache = Cache::store('file');
                    $cache->increment("apihits:{$resource}");
                    $cache->forever("apilast:{$resource}", time());
                }
            }
        } catch (\Throwable $e) {
            report($e); // penghitung tidak boleh mengganggu respons API
        }

        return $response;
    }

    /** Segmen URL pertama setelah /api -> path resource (mis. "layanan" -> "/layanan"). */
    public static function resourceFor(?string $segment): ?string
    {
        if (!$segment) {
            return null;
        }
        foreach (config('api_resources.resources') as $r) {
            if (in_array($segment, $r['segments'], true)) {
                return $r['path'];
            }
        }

        return null;
    }
}
