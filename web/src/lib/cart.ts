"use client";

import { useSyncExternalStore } from "react";

// Keranjang disimpan di peramban (localStorage), bukan di server: tidak ada tulis ke database
// sebelum pelanggan benar-benar membuat pesanan. Harga di sini hanya tampilan; server menghitung ulang
// dari database saat pesanan dibuat.
export type ItemKeranjang = {
    tipe: "layanan" | "produk";
    id: number;
    nama: string;
    harga: number;
    qty: number;
    gambar: string | null;
    /** gram per satuan (produk), dipakai menghitung ongkir */
    berat: number;
    /** batas qty (produk) */
    stok: number;
};

const KUNCI = "bf_cart_v1";
const KOSONG: ItemKeranjang[] = [];

let cacheMentah: string | null = null;
let cacheItem: ItemKeranjang[] = KOSONG;
const pendengar = new Set<() => void>();

function bersihkan(x: unknown): ItemKeranjang[] {
    if (!Array.isArray(x)) return KOSONG;
    const hasil: ItemKeranjang[] = [];
    for (const r of x) {
        if (!r || typeof r !== "object") continue;
        const o = r as Record<string, unknown>;
        const tipe = o.tipe === "layanan" || o.tipe === "produk" ? o.tipe : null;
        const id = Number(o.id);
        const harga = Number(o.harga);
        if (!tipe || !Number.isInteger(id) || id <= 0 || !Number.isFinite(harga) || harga < 0) continue;
        const stok = Math.max(0, Math.floor(Number(o.stok) || 0));
        const qtyMentah = Math.max(1, Math.floor(Number(o.qty) || 1));
        hasil.push({
            tipe,
            id,
            nama: String(o.nama ?? "").slice(0, 200),
            harga,
            qty: tipe === "layanan" ? 1 : Math.min(qtyMentah, stok || qtyMentah, 99),
            gambar: typeof o.gambar === "string" ? o.gambar : null,
            berat: Math.max(0, Number(o.berat) || 0),
            stok,
        });
    }
    return hasil;
}

function baca(): ItemKeranjang[] {
    let mentah: string | null = null;
    try {
        mentah = window.localStorage.getItem(KUNCI);
    } catch {
        return KOSONG;
    }
    // useSyncExternalStore butuh referensi yang sama selama isinya tidak berubah.
    if (mentah === cacheMentah) return cacheItem;
    cacheMentah = mentah;
    try {
        cacheItem = mentah ? bersihkan(JSON.parse(mentah)) : KOSONG;
    } catch {
        cacheItem = KOSONG;
    }
    return cacheItem;
}

function tulis(items: ItemKeranjang[]) {
    try {
        window.localStorage.setItem(KUNCI, JSON.stringify(items));
    } catch {
        // penyimpanan penuh/diblokir: keranjang tetap berfungsi selama halaman terbuka
        cacheMentah = null;
        cacheItem = items;
    }
    pendengar.forEach((f) => f());
}

function berlangganan(f: () => void) {
    pendengar.add(f);
    const dariTabLain = (e: StorageEvent) => {
        if (e.key === KUNCI) f();
    };
    window.addEventListener("storage", dariTabLain);
    return () => {
        pendengar.delete(f);
        window.removeEventListener("storage", dariTabLain);
    };
}

/** Isi keranjang. Di server (dan saat hidrasi) selalu kosong supaya HTML cocok. */
export function useKeranjang(): ItemKeranjang[] {
    return useSyncExternalStore(berlangganan, baca, () => KOSONG);
}

const tanpaLangganan = () => () => {};
/** false di server dan saat hidrasi, true sesudahnya: membedakan "belum dibaca" dari "memang kosong". */
export function useSiap(): boolean {
    return useSyncExternalStore(
        tanpaLangganan,
        () => true,
        () => false,
    );
}

export const jumlahItem = (items: ItemKeranjang[]) => items.reduce((n, i) => n + i.qty, 0);
export const subtotal = (items: ItemKeranjang[]) => items.reduce((n, i) => n + i.qty * i.harga, 0);
export const totalBerat = (items: ItemKeranjang[]) =>
    Math.max(1, Math.ceil(items.reduce((n, i) => n + i.berat * i.qty, 0)));

export type HasilTambah = { ok: true; pesan: string } | { ok: false; pesan: string };

/** Satu pesanan tidak boleh mencampur layanan dan produk (sama seperti versi lama). */
export function tambah(item: Omit<ItemKeranjang, "qty">): HasilTambah {
    const sekarang = baca();
    const lain = sekarang.find((i) => i.tipe !== item.tipe);
    if (lain) {
        return {
            ok: false,
            pesan:
                item.tipe === "layanan"
                    ? "Keranjang berisi PRODUK. Selesaikan atau kosongkan dulu untuk booking layanan."
                    : "Keranjang berisi LAYANAN. Selesaikan atau kosongkan dulu untuk belanja produk.",
        };
    }
    const ada = sekarang.find((i) => i.tipe === item.tipe && i.id === item.id);
    if (item.tipe === "layanan") {
        if (ada) return { ok: true, pesan: `"${item.nama}" sudah ada di keranjang.` };
        tulis([...sekarang, { ...item, qty: 1 }]);
        return { ok: true, pesan: `"${item.nama}" ditambahkan ke keranjang.` };
    }
    if (item.stok < 1) return { ok: false, pesan: "Stok habis." };
    if (ada) {
        if (ada.qty >= item.stok) return { ok: false, pesan: `Stok hanya ${item.stok}.` };
        tulis(sekarang.map((i) => (i === ada ? { ...i, qty: i.qty + 1, stok: item.stok } : i)));
    } else {
        tulis([...sekarang, { ...item, qty: 1 }]);
    }
    return { ok: true, pesan: `"${item.nama}" ditambahkan ke keranjang.` };
}

export function ubahQty(tipe: ItemKeranjang["tipe"], id: number, qty: number) {
    if (tipe === "layanan") return;
    tulis(
        baca().map((i) =>
            i.tipe === tipe && i.id === id
                ? { ...i, qty: Math.min(Math.max(1, Math.floor(qty) || 1), i.stok || 99, 99) }
                : i,
        ),
    );
}

export function hapus(tipe: ItemKeranjang["tipe"], id: number) {
    tulis(baca().filter((i) => !(i.tipe === tipe && i.id === id)));
}

export function kosongkan() {
    tulis([]);
}
