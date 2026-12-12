"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ajukanReset, batalkanReset, cekStatusReset, type Keadaan, type StatusReset } from "@/app/actions";
import Field from "./Field";

// Langkah 1: isi email. Langkah 2: tunggu admin menyetujui (status dicek tiap 5 detik). Langkah 3: password sementara tampil sekali.
export default function LupaPassword({ adaPermintaan }: { adaPermintaan: boolean }) {
    const [fase, setFase] = useState<"form" | "tunggu">(adaPermintaan ? "tunggu" : "form");
    const [hasil, setHasil] = useState<StatusReset | null>(null);
    const [s, setS] = useState<Keadaan>({});
    const [proses, setProses] = useState(false);

    const periksa = useCallback(async () => {
        const r = await cekStatusReset();
        if (r.status === "pending") return;
        setHasil(r);
    }, []);

    useEffect(() => {
        if (fase !== "tunggu" || hasil) return;
        const awal = setTimeout(periksa, 0);
        const t = setInterval(periksa, 5000);
        return () => {
            clearTimeout(awal);
            clearInterval(t);
        };
    }, [fase, hasil, periksa]);

    async function kirim(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setProses(true);
        const hasilKirim = await ajukanReset({}, new FormData(e.currentTarget));
        setProses(false);
        setS(hasilKirim);
        if (hasilKirim.sukses) setFase("tunggu");
    }

    if (hasil?.status === "approved" && hasil.passwordSementara) {
        return (
            <div>
                <h5 className="font-head mb-3">Password Sementara</h5>
                <div className="alert alert-success small">
                    Admin sudah menyetujui. Catat password ini; hanya tampil sekali.
                </div>
                <div
                    className="p-3 bg-light border rounded text-center fs-4 font-monospace mb-3"
                    data-testid="pw-sementara"
                >
                    {hasil.passwordSementara}
                </div>
                <p className="small text-muted">Masuk memakai password ini, lalu kamu diminta membuat password baru.</p>
                <Link href="/login" className="btn btn-gold w-100">
                    Ke Halaman Login
                </Link>
            </div>
        );
    }

    if (hasil && hasil.status !== "approved") {
        const pesan: Record<string, string> = {
            delivered: "Password sementara sudah pernah diambil. Ajukan permintaan baru bila perlu.",
            rejected: "Permintaan ditolak admin. Hubungi barbershop bila ini keliru.",
            expired: "Permintaan kedaluwarsa. Ajukan permintaan baru.",
            tidak_ada: "Tidak ada permintaan aktif.",
        };
        return (
            <div>
                <div className="alert alert-warning small">
                    {pesan[hasil.status] ?? "Permintaan tidak dapat dilanjutkan."}
                </div>
                <button
                    className="btn btn-gold w-100"
                    onClick={async () => {
                        await batalkanReset();
                        setHasil(null);
                        setS({});
                        setFase("form");
                    }}
                >
                    Ajukan Lagi
                </button>
            </div>
        );
    }

    if (fase === "tunggu") {
        return (
            <div className="text-center">
                <div className="spinner-border text-secondary mb-3" role="status" />
                <h5 className="font-head">Menunggu persetujuan admin</h5>
                <p className="small text-muted">Halaman ini memeriksa status otomatis. Jangan tutup peramban ini.</p>
            </div>
        );
    }

    return (
        <form onSubmit={kirim}>
            <h5 className="font-head text-center mb-3">LUPA PASSWORD</h5>
            <p className="small text-muted">
                Masukkan email akunmu. Admin akan menyetujui permintaan, lalu password sementara tampil di halaman ini.
            </p>
            {s.galat && <div className="alert alert-danger py-2 small">{s.galat}</div>}
            <Field
                label="Email"
                name="email"
                type="email"
                icon="bi-envelope"
                placeholder="email@contoh.com"
                defaultValue={s.nilai?.email}
                galat={s.kolom?.email}
                autoComplete="email"
            />
            <button className="btn btn-gold w-100" disabled={proses}>
                {proses ? "Mengirim..." : "Kirim Permintaan"}
            </button>
            <div className="text-center mt-3 small">
                <Link href="/login">Kembali ke login</Link>
            </div>
        </form>
    );
}
