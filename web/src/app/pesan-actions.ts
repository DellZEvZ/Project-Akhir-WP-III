"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, api } from "@/lib/api";
import { ambilToken, hapusSesi, infoKlien } from "@/lib/session";
import type { Pesanan, Ulasan } from "@/lib/types";

// Aksi pesanan: booking, beli produk, bayar, ubah jadwal, batal, ulasan.
// Semua hitungan penting (harga, ongkir, stok, jadwal bentrok) diputuskan Laravel; di sini hanya
// memeriksa bentuk data dan meneruskannya dengan token dari cookie httpOnly.

export type HasilAksi = { ok?: true; id?: number; galat?: string; kolom?: Record<string, string> };

const TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
const JAM = /^([01]\d|2[0-3]):[0-5]\d$/;
const KANAL = {
    transfer: ["BCA", "BNI", "Mandiri", "BRI"],
    ewallet: ["OVO", "DANA", "GoPay", "ShopeePay"],
} as const;

async function tokenWajib(next: string): Promise<string> {
    const t = await ambilToken();
    if (!t) redirect(`/login?next=${encodeURIComponent(next)}`);
    return t;
}

/** 401: sesi habis, ke login; 403 password sementara: ke halaman akun; lainnya dikembalikan sebagai pesan. */
async function tangani(e: unknown, next: string): Promise<HasilAksi> {
    if (e instanceof ApiError) {
        if (e.status === 401) {
            await hapusSesi();
            redirect(`/login?next=${encodeURIComponent(next)}`);
        }
        if (e.code === "password_change_required") redirect("/akun");
        const kolom: Record<string, string> = {};
        for (const [k, v] of Object.entries(e.errors)) kolom[k] = v[0];
        return { galat: Object.values(kolom)[0] ?? e.message, kolom };
    }
    throw e;
}

const bulat = (x: unknown) => (Number.isInteger(x) && (x as number) > 0 ? (x as number) : null);
const catatanAman = (x: unknown) =>
    String(x ?? "")
        .trim()
        .slice(0, 500);

export async function buatBooking(p: {
    layananIds: number[];
    barberId: number;
    tanggal: string;
    jam: string;
    catatan: string;
}): Promise<HasilAksi> {
    const token = await tokenWajib("/checkout");
    const ids = Array.isArray(p.layananIds) ? p.layananIds.map(bulat) : [];
    if (!ids.length || ids.some((i) => i === null)) return { galat: "Keranjang layanan tidak valid." };
    if (!bulat(p.barberId)) return { galat: "Pilih barber.", kolom: { barber_id: "Pilih barber." } };
    if (!TANGGAL.test(p.tanggal))
        return { galat: "Tanggal tidak valid.", kolom: { tanggal_booking: "Pilih tanggal." } };
    if (!JAM.test(p.jam)) return { galat: "Jam tidak valid.", kolom: { jam_booking: "Pilih jam." } };
    try {
        const r = await api<Pesanan>("/booking", {
            method: "POST",
            token,
            body: {
                layanan_ids: ids,
                barber_id: p.barberId,
                tanggal_booking: p.tanggal,
                jam_booking: p.jam,
                catatan: catatanAman(p.catatan) || undefined,
            },
            klien: await infoKlien(),
        });
        return { ok: true, id: r.data.id };
    } catch (e) {
        return tangani(e, "/checkout");
    }
}

export async function buatPesananProduk(p: {
    items: { id: number; qty: number }[];
    alamat: string;
    tujuanId: string;
    tujuanLabel: string;
    kurir: string;
    layanan: string;
    biaya: number;
    estimasi: string;
    berat: number;
    catatan: string;
}): Promise<HasilAksi> {
    const token = await tokenWajib("/checkout");
    const items = Array.isArray(p.items) ? p.items : [];
    if (!items.length || items.some((i) => !bulat(i?.id) || !bulat(i?.qty))) {
        return { galat: "Keranjang produk tidak valid." };
    }
    const alamat = String(p.alamat ?? "")
        .trim()
        .slice(0, 500);
    if (!alamat)
        return { galat: "Alamat lengkap wajib diisi.", kolom: { alamat_kirim: "Alamat lengkap wajib diisi." } };
    if (!p.tujuanId || !p.kurir || !p.layanan) {
        return { galat: 'Klik "Cek Ongkos Kirim" lalu pilih salah satu kurir.' };
    }
    try {
        const r = await api<Pesanan>("/booking/produk", {
            method: "POST",
            token,
            body: {
                items: items.map((i) => ({ produk_id: i.id, qty: i.qty })),
                alamat_kirim: alamat,
                kota_tujuan_id: String(p.tujuanId),
                kota_tujuan_label: String(p.tujuanLabel).slice(0, 255),
                kurir: String(p.kurir).slice(0, 20),
                layanan_ongkir: String(p.layanan).slice(0, 60),
                biaya_ongkir: Math.max(0, Number(p.biaya) || 0), // hanya pelengkap; Laravel menghitung ulang
                estimasi_ongkir: String(p.estimasi ?? "").slice(0, 60) || undefined,
                total_berat: Math.max(1, Math.ceil(Number(p.berat) || 1)),
                catatan: catatanAman(p.catatan) || undefined,
            },
            klien: await infoKlien(),
        });
        return { ok: true, id: r.data.id };
    } catch (e) {
        return tangani(e, "/checkout");
    }
}

/** Bayar: tunai hanya mencatat pilihan; transfer/e-wallet (simulasi gateway) langsung lunas dan menerbitkan struk. */
export async function bayar(id: number, metode: string, kanal: string): Promise<HasilAksi> {
    const halaman = `/pembayaran/${id}`;
    const token = await tokenWajib(halaman);
    if (!bulat(id)) return { galat: "Pesanan tidak valid." };
    if (metode !== "cash" && metode !== "transfer" && metode !== "ewallet") return { galat: "Metode tidak valid." };
    if (metode !== "cash" && !(KANAL[metode] as readonly string[]).includes(kanal)) {
        return { galat: "Silakan pilih bank / e-wallet." };
    }
    try {
        await api("/booking/" + id + "/pay", {
            method: "POST",
            token,
            body: { metode_bayar: metode, kanal_bayar: metode === "cash" ? undefined : kanal },
            klien: await infoKlien(),
        });
    } catch (e) {
        return tangani(e, halaman);
    }
    revalidatePath("/akun");
    redirect(`/struk/${id}`);
}

export async function ubahJadwal(
    id: number,
    p: { barberId: number; tanggal: string; jam: string; catatan: string },
): Promise<HasilAksi> {
    const token = await tokenWajib("/akun");
    if (!bulat(id) || !bulat(p.barberId) || !TANGGAL.test(p.tanggal) || !JAM.test(p.jam)) {
        return { galat: "Data jadwal tidak valid." };
    }
    try {
        await api("/booking/" + id, {
            method: "PUT",
            token,
            body: {
                barber_id: p.barberId,
                tanggal_booking: p.tanggal,
                jam_booking: p.jam,
                catatan: catatanAman(p.catatan),
            },
            klien: await infoKlien(),
        });
    } catch (e) {
        return tangani(e, "/akun");
    }
    revalidatePath("/akun");
    return { ok: true };
}

export async function batalkanPesanan(id: number): Promise<HasilAksi> {
    const token = await tokenWajib("/akun");
    if (!bulat(id)) return { galat: "Pesanan tidak valid." };
    try {
        await api("/booking/" + id, { method: "DELETE", token, klien: await infoKlien() });
    } catch (e) {
        return tangani(e, "/akun");
    }
    revalidatePath("/akun");
    return { ok: true };
}

const nilaiUlasan = (rating: unknown, komentar: unknown) => ({
    rating: Math.min(5, Math.max(1, Math.floor(Number(rating)) || 0)),
    komentar:
        String(komentar ?? "")
            .trim()
            .slice(0, 500) || undefined,
});

export async function kirimUlasan(orderId: number, rating: number, komentar: string): Promise<HasilAksi> {
    const token = await tokenWajib("/akun");
    if (!bulat(orderId) || !Number.isInteger(rating) || rating < 1 || rating > 5) return { galat: "Pilih rating 1-5." };
    try {
        await api<Ulasan>("/ulasan", {
            method: "POST",
            token,
            body: { order_id: orderId, ...nilaiUlasan(rating, komentar) },
            klien: await infoKlien(),
        });
    } catch (e) {
        return tangani(e, "/akun");
    }
    revalidatePath("/akun");
    return { ok: true };
}

export async function ubahUlasan(id: number, rating: number, komentar: string): Promise<HasilAksi> {
    const token = await tokenWajib("/akun");
    if (!bulat(id) || !Number.isInteger(rating) || rating < 1 || rating > 5) return { galat: "Pilih rating 1-5." };
    try {
        await api<Ulasan>("/ulasan/" + id, {
            method: "PUT",
            token,
            body: nilaiUlasan(rating, komentar),
            klien: await infoKlien(),
        });
    } catch (e) {
        return tangani(e, "/akun");
    }
    revalidatePath("/akun");
    return { ok: true };
}

export async function hapusUlasan(id: number): Promise<HasilAksi> {
    const token = await tokenWajib("/akun");
    if (!bulat(id)) return { galat: "Ulasan tidak valid." };
    try {
        await api("/ulasan/" + id, { method: "DELETE", token, klien: await infoKlien() });
    } catch (e) {
        return tangani(e, "/akun");
    }
    revalidatePath("/akun");
    return { ok: true };
}
