<?php

// Penghubung ke situs Next.js (opsional). Kosong = tidak ada panggilan keluar.
return [
    // Contoh: http://web:3000/api/revalidate
    'revalidate_url'    => env('NEXT_REVALIDATE_URL'),
    'revalidate_secret' => env('NEXT_REVALIDATE_SECRET'),
];
