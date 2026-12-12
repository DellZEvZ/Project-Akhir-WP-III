import type { NextRequest } from "next/server";
import { api } from "@/lib/api";
import { dariGalat, galat, ok } from "@/lib/jawaban";
import { ambilToken, infoKlien } from "@/lib/session";
import type { OpsiOngkir } from "@/lib/types";

const KURIR = new Set(["jne", "tiki", "pos"]);

// Daftar layanan dan biaya kurir untuk tujuan + berat. Hanya untuk pelanggan yang login.
// Ini hanya untuk tampilan: biaya yang dipakai pesanan dihitung ulang oleh Laravel.
export async function POST(req: NextRequest) {
    const token = await ambilToken();
    if (!token) return galat("Silakan login.", 401);

    const b = (await req.json().catch(() => null)) as {
        destination?: unknown;
        weight?: unknown;
        courier?: unknown;
    } | null;
    const tujuan = String(b?.destination ?? "");
    const berat = Number(b?.weight);
    const kurir = String(b?.courier ?? "").toLowerCase();
    if (!tujuan || !Number.isFinite(berat) || berat < 1 || !KURIR.has(kurir)) {
        return galat("Data tujuan, berat, atau kurir tidak valid.", 422);
    }
    try {
        const r = await api<OpsiOngkir[]>("/shipping/cost", {
            method: "POST",
            token,
            body: { destination: tujuan, weight: Math.ceil(berat), courier: kurir },
            klien: await infoKlien(),
        });
        return ok(r.data);
    } catch (e) {
        return dariGalat(e);
    }
}
