import "server-only";
import { cookies, headers } from "next/headers";
import type { InfoKlien } from "./api";

// Token Sanctum disimpan di cookie httpOnly: JavaScript di peramban tidak bisa membacanya (tahan XSS).
export const COOKIE_TOKEN = "bf_token";
const COOKIE_NAMA = "bf_nama"; // hanya nama tampilan untuk navbar, bukan rahasia
const COOKIE_RESET = "bf_reset"; // request_token lupa password, hanya dipegang peramban pemohon
const TIGA_PULUH_HARI = 60 * 60 * 24 * 30;

const aman = () => (process.env.COOKIE_SECURE ?? (process.env.NODE_ENV === "production" ? "true" : "false")) === "true";

const opsi = (maxAge: number) => ({
    httpOnly: true,
    secure: aman(),
    sameSite: "lax" as const,
    path: "/",
    maxAge,
});

export async function ambilToken(): Promise<string | undefined> {
    return (await cookies()).get(COOKIE_TOKEN)?.value;
}

export async function ambilNama(): Promise<string | undefined> {
    const mentah = (await cookies()).get(COOKIE_NAMA)?.value;
    if (!mentah) return undefined;
    try {
        return decodeURIComponent(mentah); // nama bisa memuat spasi/aksara non-ASCII (cookie tersimpan terkode)
    } catch {
        return mentah;
    }
}

export async function simpanSesi(token: string, nama: string) {
    const c = await cookies();
    c.set(COOKIE_TOKEN, token, opsi(TIGA_PULUH_HARI));
    c.set(COOKIE_NAMA, nama, opsi(TIGA_PULUH_HARI));
}

export async function simpanNama(nama: string) {
    (await cookies()).set(COOKIE_NAMA, nama, opsi(TIGA_PULUH_HARI));
}

export async function hapusSesi() {
    const c = await cookies();
    c.delete(COOKIE_TOKEN);
    c.delete(COOKIE_NAMA);
}

export async function ambilResetToken(): Promise<string | undefined> {
    return (await cookies()).get(COOKIE_RESET)?.value;
}

export async function simpanResetToken(token: string) {
    // Masa berlaku permintaan reset di server 24 jam.
    (await cookies()).set(COOKIE_RESET, token, opsi(60 * 60 * 24));
}

export async function hapusResetToken() {
    (await cookies()).delete(COOKIE_RESET);
}

/** IP dan User-Agent pengunjung dari header permintaan masuk (dipasang Cloudflare/proxy). */
export async function infoKlien(): Promise<InfoKlien> {
    const h = await headers();
    const ip =
        h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? undefined;
    return { ip: ip || undefined, ua: h.get("user-agent") ?? undefined };
}

/** Alamat tujuan setelah login: hanya jalur relatif di situs ini (cegah open redirect). */
export function amanNext(next: unknown, bawaan = "/akun"): string {
    if (typeof next !== "string") return bawaan;
    return next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") ? next : bawaan;
}
