import type { NextRequest } from "next/server";
import { api } from "@/lib/api";
import { dariGalat, galat, ok } from "@/lib/jawaban";
import { ambilToken, infoKlien } from "@/lib/session";
import type { TujuanKirim } from "@/lib/types";

// Pencarian kecamatan/kota tujuan (RajaOngkir lewat Laravel). Hanya untuk pelanggan yang login.
export async function GET(req: NextRequest) {
    const token = await ambilToken();
    if (!token) return galat("Silakan login.", 401);
    const kata = (req.nextUrl.searchParams.get("search") ?? "").trim().slice(0, 80);
    if (kata.length < 3) return ok([]);
    try {
        const r = await api<TujuanKirim[]>("/shipping/search", {
            token,
            query: { search: kata },
            klien: await infoKlien(),
        });
        return ok(r.data);
    } catch (e) {
        return dariGalat(e);
    }
}
