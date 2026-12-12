import { cacheLife, cacheTag } from "next/cache";
import { getBarber, getGaleri, getLayanan, getProduk } from "./api";
import type { Produk } from "./types";

// Katalog publik di-cache di server Next dan hanya dihapus saat Laravel memanggil
// /api/revalidate (admin mengubah data). Batas waktu 6 jam sebagai jaring pengaman.
const UMUR = { stale: 300, revalidate: 21600, expire: 86400 };

export async function layananAktif() {
    "use cache";
    cacheTag("layanan");
    cacheLife(UMUR);
    return getLayanan();
}

export async function barberAktif() {
    "use cache";
    cacheTag("barber");
    cacheLife(UMUR);
    return getBarber();
}

export async function galeriSemua() {
    "use cache";
    cacheTag("galeri");
    cacheLife(UMUR);
    return getGaleri();
}

export async function produkAktif(): Promise<Produk[]> {
    "use cache";
    cacheTag("produk");
    cacheLife(UMUR);
    // /api/produk tanpa per_page mengembalikan semuanya.
    return (await getProduk()).data;
}

/** Potong daftar menjadi satu halaman (dipakai halaman daftar). */
export function halaman<T>(rows: T[], page: number, perPage: number) {
    const last = Math.max(1, Math.ceil(rows.length / perPage));
    const p = Math.min(Math.max(1, page || 1), last);
    return { items: rows.slice((p - 1) * perPage, p * perPage), page: p, last, total: rows.length };
}
