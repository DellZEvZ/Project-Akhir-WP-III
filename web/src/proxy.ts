import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { asalPermintaan } from "@/lib/origin";

// Pemeriksaan awal (hanya ada tidaknya cookie): halaman akun, checkout, pembayaran, dan struk tanpa sesi diarahkan ke login.
// Keabsahan token tetap diperiksa di halaman itu sendiri lewat Laravel.
export function proxy(req: NextRequest) {
    if (!req.cookies.has("bf_token")) {
        const tujuan = new URL("/login", asalPermintaan(req));
        tujuan.searchParams.set("next", req.nextUrl.pathname);
        return NextResponse.redirect(tujuan);
    }
    return NextResponse.next();
}

export const config = { matcher: ["/akun/:path*", "/checkout", "/pembayaran/:path*", "/struk/:path*"] };
