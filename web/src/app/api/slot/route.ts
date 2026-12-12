import type { NextRequest } from "next/server";
import { api } from "@/lib/api";
import { dariGalat, galat, ok } from "@/lib/jawaban";
import { infoKlien } from "@/lib/session";
import type { SlotTerisi } from "@/lib/types";

// Jam yang sudah penuh pada satu tanggal (opsional untuk satu barber). Publik, hanya jam.
// Diteruskan ke Laravel supaya satu aturan ketersediaan dipakai web dan aplikasi.
export async function GET(req: NextRequest) {
    const tanggal = req.nextUrl.searchParams.get("tanggal") ?? "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return galat("Tanggal tidak valid.", 422);
    const barber = Number(req.nextUrl.searchParams.get("barber_id")) || undefined;
    try {
        const r = await api<SlotTerisi>("/booking-slots", {
            query: { tanggal, barber_id: barber },
            klien: await infoKlien(),
        });
        return ok(r.data.taken);
    } catch (e) {
        return dariGalat(e);
    }
}
