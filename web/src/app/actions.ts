"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ApiError, api } from "@/lib/api";
import {
    ambilResetToken,
    ambilToken,
    amanNext,
    hapusResetToken,
    hapusSesi,
    infoKlien,
    simpanNama,
    simpanResetToken,
    simpanSesi,
} from "@/lib/session";
import type { Customer, LoginData } from "@/lib/types";

// Bentuk keadaan formulir yang dipakai useActionState.
export type Keadaan = {
    galat?: string;
    kolom?: Record<string, string>;
    sukses?: string;
    nilai?: Record<string, string>;
};

const teks = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const mentah = (f: FormData, k: string) => String(f.get(k) ?? "");

function dariGalat(e: unknown, nilai?: Record<string, string>): Keadaan {
    if (e instanceof ApiError) {
        const kolom: Record<string, string> = {};
        for (const [k, v] of Object.entries(e.errors)) kolom[k] = v[0];
        return { galat: Object.keys(kolom).length ? undefined : e.message, kolom, nilai };
    }
    throw e;
}

async function masukkan(data: LoginData, next: string): Promise<never> {
    await simpanSesi(data.token, data.customer.nama);
    // Password sementara dari reset admin: wajib diganti dulu (server menolak semua hal lain).
    redirect(data.customer.must_change_password ? "/akun" : next);
}

export async function login(_: Keadaan, f: FormData): Promise<Keadaan> {
    const email = teks(f, "email");
    try {
        const r = await api<LoginData>("/login", {
            method: "POST",
            body: { email, password: mentah(f, "password") },
            klien: await infoKlien(),
        });
        return await masukkan(r.data, amanNext(f.get("next")));
    } catch (e) {
        return dariGalat(e, { email });
    }
}

export async function daftar(_: Keadaan, f: FormData): Promise<Keadaan> {
    const nilai = { nama: teks(f, "nama"), email: teks(f, "email") };
    if (mentah(f, "password") !== mentah(f, "password_confirmation")) {
        return { kolom: { password: "Konfirmasi password tidak sama." }, nilai };
    }
    try {
        const r = await api<LoginData>("/register", {
            method: "POST",
            body: { ...nilai, password: mentah(f, "password") },
            klien: await infoKlien(),
        });
        return await masukkan(r.data, amanNext(f.get("next")));
    } catch (e) {
        return dariGalat(e, nilai);
    }
}

/** Dipanggil tombol Google (id_token dari Google Identity Services). */
export async function loginGoogle(idToken: string, next: string): Promise<Keadaan> {
    try {
        const r = await api<LoginData>("/login/google", {
            method: "POST",
            body: { id_token: idToken },
            klien: await infoKlien(),
        });
        return await masukkan(r.data, amanNext(next));
    } catch (e) {
        return dariGalat(e);
    }
}

export async function keluar(): Promise<void> {
    const token = await ambilToken();
    if (token) {
        // Gagal menghubungi server tidak boleh menahan pengguna di status login.
        await api("/logout", { method: "POST", token, klien: await infoKlien() }).catch(() => {});
    }
    await hapusSesi();
    redirect("/");
}

async function wajibToken(): Promise<string> {
    const token = await ambilToken();
    if (!token) redirect("/login?next=/akun");
    return token;
}

/** 401 dari server berarti token sudah tidak berlaku: bersihkan cookie lalu ke halaman login. */
async function tanganiKedaluwarsa(e: unknown): Promise<never> {
    if (e instanceof ApiError && e.status === 401) {
        await hapusSesi();
        redirect("/login?next=/akun");
    }
    throw e;
}

export async function ubahProfil(_: Keadaan, f: FormData): Promise<Keadaan> {
    const token = await wajibToken();
    const nilai = { nama: teks(f, "nama"), no_hp: teks(f, "no_hp"), alamat: teks(f, "alamat") };
    try {
        const r = await api<Customer>("/me", { method: "POST", token, body: nilai, klien: await infoKlien() });
        await simpanNama(r.data.nama);
        return { sukses: "Profil berhasil diperbarui." };
    } catch (e) {
        if (e instanceof ApiError && e.status !== 401) return dariGalat(e, nilai);
        return tanganiKedaluwarsa(e);
    }
}

export async function ubahPassword(_: Keadaan, f: FormData): Promise<Keadaan> {
    const token = await wajibToken();
    if (mentah(f, "password") !== mentah(f, "password_confirmation")) {
        return { kolom: { password: "Konfirmasi password tidak sama." } };
    }
    try {
        await api("/me/password", {
            method: "POST",
            token,
            body: { current_password: mentah(f, "current_password"), password: mentah(f, "password") },
            klien: await infoKlien(),
        });
        revalidatePath("/akun"); // akun Google yang baru membuat password: form berganti ke "Ganti Password"
        return { sukses: "Password berhasil diubah." };
    } catch (e) {
        if (e instanceof ApiError && e.status !== 401) return dariGalat(e);
        return tanganiKedaluwarsa(e);
    }
}

export async function hapusAkun(_: Keadaan, f: FormData): Promise<Keadaan> {
    const token = await wajibToken();
    try {
        await api("/me", {
            method: "DELETE",
            token,
            body: { password: mentah(f, "password") },
            klien: await infoKlien(),
        });
    } catch (e) {
        if (e instanceof ApiError && e.status !== 401) return dariGalat(e);
        return tanganiKedaluwarsa(e);
    }
    await hapusSesi();
    redirect("/");
}

// ---- Lupa password: permintaan disetujui admin, password sementara diserahkan sekali ----

export async function ajukanReset(_: Keadaan, f: FormData): Promise<Keadaan> {
    const email = teks(f, "email");
    try {
        const r = await api<{ request_token: string }>("/password/forgot", {
            method: "POST",
            body: { email },
            klien: await infoKlien(),
        });
        await simpanResetToken(r.data.request_token);
        return { sukses: "Permintaan dikirim. Menunggu persetujuan admin." };
    } catch (e) {
        return dariGalat(e, { email });
    }
}

export type StatusReset = {
    status: "tidak_ada" | "pending" | "approved" | "delivered" | "rejected" | "expired";
    passwordSementara?: string;
};

export async function cekStatusReset(): Promise<StatusReset> {
    const t = await ambilResetToken();
    if (!t) return { status: "tidak_ada" };
    try {
        const r = await api<{ status: StatusReset["status"]; temp_password?: string }>("/password/status", {
            method: "POST",
            body: { request_token: t },
            klien: await infoKlien(),
        });
        const status = r.data.status;
        // Password sementara hanya diserahkan sekali: kalau sudah diambil, token tidak berguna lagi.
        if (status === "approved" || status === "delivered" || status === "rejected" || status === "expired")
            await hapusResetToken();
        return { status, passwordSementara: r.data.temp_password };
    } catch {
        return { status: "pending" };
    }
}

export async function batalkanReset(): Promise<void> {
    await hapusResetToken();
}
