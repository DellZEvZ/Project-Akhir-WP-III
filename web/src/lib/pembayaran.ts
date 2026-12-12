// Pilihan pembayaran (simulasi). Dipakai halaman server dan komponen klien, jadi tanpa "use client".
export type Kanal = { nama: string; slug: string; info: string };

export const BANK: Kanal[] = [
    { nama: "BCA", slug: "bca", info: "VA 8800 1234 5678" },
    { nama: "BNI", slug: "bni", info: "VA 9880 1234 5678" },
    { nama: "Mandiri", slug: "mandiri", info: "VA 7000 1234 5678" },
    { nama: "BRI", slug: "bri", info: "VA 0023 1234 5678" },
];

export const EWALLET: Kanal[] = [
    { nama: "OVO", slug: "ovo", info: "0812-3456-7890" },
    { nama: "DANA", slug: "dana", info: "0812-3456-7890" },
    { nama: "GoPay", slug: "gopay", info: "0812-3456-7890" },
    { nama: "ShopeePay", slug: "shopeepay", info: "0812-3456-7890" },
];

export type Metode = "transfer" | "ewallet" | "cash";

export const cariKanal = (metode: string, nama: string): Kanal | undefined =>
    (metode === "transfer" ? BANK : metode === "ewallet" ? EWALLET : []).find((k) => k.nama === nama);

/** Nomor virtual account simulasi, sama dengan versi lama. */
export const nomorVa = (id: number) =>
    `8${String(id).padStart(4, "0")} 1234 ${String((id * 7) % 10000).padStart(4, "0")}`;
