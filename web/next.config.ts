import path from "node:path";
import type { NextConfig } from "next";

// Alamat Laravel: dipakai di SERVER saja (tidak diekspos ke peramban).
// Gambar dibuat Laravel dengan URL publik (APP_URL), yang bisa berbeda dari alamat API internal.
const apiUrl = new URL(process.env.IMAGE_BASE_URL ?? process.env.API_BASE_URL ?? "http://localhost:8000/api");

// Server Action menolak permintaan bila host di header Origin berbeda dari host yang diteruskan proxy.
// Isi dengan domain publik bila proxy mengubah Host (pisahkan dengan koma), contoh: barbershop.seretia.link
const originDiizinkan = (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

const dev = process.env.NODE_ENV !== "production";

// Content-Security-Policy. 'unsafe-inline' pada script diperlukan karena Next menyisipkan skrip bootstrap
// di halaman yang dirender statis (nonce butuh render dinamis penuh dan membuang cache). Sumber luar
// hanya Google Identity Services untuk tombol login Google.
const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/client${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
    // Semua gambar katalog lewat /_next/image (satu asal); data:/blob: untuk ikon dan pratinjau.
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self' https://accounts.google.com/gsi/${dev ? " ws:" : ""}`,
    "frame-src https://accounts.google.com/gsi/",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
].join("; ");

const headerKeamanan = [
    { key: "Content-Security-Policy", value: csp },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
    // Hanya bermakna lewat HTTPS; peramban mengabaikannya di http://localhost. Tanpa "preload" agar bisa dibatalkan.
    { key: "Strict-Transport-Security", value: "max-age=15552000; includeSubDomains" },
    // Tombol Google memakai popup/iframe; COOP bawaan peramban menyulitkannya, jadi diatur eksplisit.
    { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
    poweredByHeader: false,
    headers: async () => [{ source: "/:path*", headers: headerKeamanan }],
    experimental: { serverActions: { allowedOrigins: originDiizinkan } },
    cacheComponents: true,
    partialPrefetching: true,
    // Hasil build kecil untuk Docker (server.js + dependensi minimum).
    output: "standalone",
    // Ada package-lock.json lain di akar repo (Laravel/Vite); kunci akar ke folder web.
    turbopack: { root: path.resolve(process.cwd()) },
    outputFileTracingRoot: path.resolve(process.cwd()),
    images: {
        // Hanya untuk uji lokal (Laravel di localhost = IP privat): build dengan ALLOW_LOCAL_IMAGES=1. Jangan dipakai di produksi.
        dangerouslyAllowLocalIP: process.env.ALLOW_LOCAL_IMAGES === "1",
        formats: ["image/avif", "image/webp"],
        // Lebih sedikit ukuran = lebih sedikit varian yang harus dibuat dan dipanaskan.
        deviceSizes: [360, 640, 828, 1200],
        imageSizes: [64, 128, 256, 384],
        minimumCacheTTL: 60 * 60 * 24 * 7,
        // Gambar katalog disajikan Laravel dari /storage/... dan /image/...
        remotePatterns: [
            {
                protocol: apiUrl.protocol.replace(":", "") as "http" | "https",
                hostname: apiUrl.hostname,
                port: apiUrl.port,
                pathname: "/**",
            },
        ],
    },
};

export default nextConfig;
