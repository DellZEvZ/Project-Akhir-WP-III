import type { ApiResponse, Barber, Galeri, Layanan, Produk, SlotTerisi } from "./types";

// Padanan api_service.dart: satu pintu ke Laravel dengan batas waktu dan galat seragam.
const BASE = process.env.API_BASE_URL ?? "http://localhost:8000/api";
const TIMEOUT_MS = 10_000;

export class ApiError extends Error {
    constructor(
        public status: number,
        message: string,
        /** Galat validasi Laravel (422): { kolom: ["pesan"] } */
        public errors: Record<string, string[]> = {},
        /** Kode khusus dari server, misalnya "password_change_required" (403). */
        public code?: string,
    ) {
        super(message);
        this.name = "ApiError";
    }
}

/** Identitas pengunjung asli, diteruskan ke Laravel agar batas percobaan login dan log dihitung per pengunjung. */
export type InfoKlien = { ip?: string; ua?: string };

type Opsi = {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    body?: unknown;
    token?: string;
    query?: Record<string, string | number | undefined>;
    klien?: InfoKlien;
};

export async function api<T>(path: string, opsi: Opsi = {}): Promise<ApiResponse<T>> {
    const url = new URL(BASE + path);
    for (const [k, v] of Object.entries(opsi.query ?? {})) {
        if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
    }

    let res: Response;
    try {
        res = await fetch(url, {
            method: opsi.method ?? "GET",
            headers: {
                Accept: "application/json",
                ...(opsi.body ? { "Content-Type": "application/json" } : {}),
                ...(opsi.token ? { Authorization: `Bearer ${opsi.token}` } : {}),
                // Tanpa ini Laravel melihat IP kontainer Next untuk semua pengunjung (batas 10/menit dipakai bersama).
                ...(opsi.klien?.ip ? { "CF-Connecting-IP": opsi.klien.ip } : {}),
                ...(opsi.klien?.ua ? { "User-Agent": opsi.klien.ua } : {}),
            },
            body: opsi.body ? JSON.stringify(opsi.body) : undefined,
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
    } catch {
        throw new ApiError(0, "Server tidak dapat dihubungi. Coba lagi sebentar.");
    }

    const json = (await res.json().catch(() => null)) as
        (ApiResponse<T> & { errors?: Record<string, string[]>; code?: string }) | null;
    if (!res.ok || !json?.success) {
        throw new ApiError(res.status, json?.message ?? `Permintaan gagal (${res.status})`, json?.errors, json?.code);
    }
    return json;
}

// ---- Katalog publik (dibaca server, di-cache oleh Next pada Fase 4) ----
export const getLayanan = () => api<Layanan[]>("/layanan").then((r) => r.data);
export const getProduk = (q?: { kategori?: string; page?: number; per_page?: number }) =>
    api<Produk[]>("/produk", { query: q });
export const getBarber = () => api<Barber[]>("/barber").then((r) => r.data);
export const getGaleri = () => api<Galeri[]>("/galeri").then((r) => r.data);
export const getSlotTerisi = (tanggal: string, barberId?: number) =>
    api<SlotTerisi>("/booking-slots", { query: { tanggal, barber_id: barberId } }).then((r) => r.data.taken);
