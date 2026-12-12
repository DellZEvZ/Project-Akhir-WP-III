import "server-only";
import { ApiError, api } from "./api";
import { ambilToken } from "./session";
import type { Customer, Pesanan, Ulasan } from "./types";

export type Sesi = { token: string; customer: Customer };

/** Customer yang sedang login, atau null. Tidak mengarahkan; pemanggil yang memutuskan. */
export async function ambilSesi(): Promise<Sesi | null> {
    const token = await ambilToken();
    if (!token) return null;
    try {
        const r = await api<Customer>("/me", { token });
        return { token, customer: r.data };
    } catch (e) {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) return null;
        throw e;
    }
}

export async function riwayatPesanan(token: string): Promise<Pesanan[]> {
    return (await api<Pesanan[]>("/booking", { token })).data;
}

/** Satu pesanan milik customer, atau null bila tidak ada/bukan miliknya. */
export async function ambilPesanan(token: string, id: number): Promise<Pesanan | null> {
    try {
        return (await api<Pesanan>(`/booking/${id}`, { token })).data;
    } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
    }
}

/** Ulasan milik customer (untuk menandai booking yang sudah diulas). */
export async function daftarUlasan(token: string): Promise<Ulasan[]> {
    return (await api<Ulasan[]>("/ulasan", { token })).data;
}
