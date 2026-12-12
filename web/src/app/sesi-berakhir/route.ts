import { NextResponse } from "next/server";
import { asalPermintaan } from "@/lib/origin";
import { amanNext, COOKIE_TOKEN } from "@/lib/session";

// Token sudah tidak berlaku (kedaluwarsa/dicabut). Cookie tidak bisa dihapus saat merender halaman,
// jadi halaman mengarahkan ke sini: hapus cookie lalu kembali ke login (mencegah putaran login <-> akun).
export function GET(req: Request) {
    const asal = asalPermintaan(req);
    // ?next= hanya jalur relatif di situs ini (amanNext menolak alamat luar).
    const next = amanNext(new URL(req.url).searchParams.get("next"));
    const res = NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(next)}`, asal));
    res.cookies.delete(COOKIE_TOKEN);
    res.cookies.delete("bf_nama");
    return res;
}
