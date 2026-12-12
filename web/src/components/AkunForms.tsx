"use client";

import { useActionState } from "react";
import { hapusAkun, ubahPassword, ubahProfil, type Keadaan } from "@/app/actions";
import type { Customer } from "@/lib/types";
import Field from "./Field";

const AWAL: Keadaan = {};

function Pesan({ s }: { s: Keadaan }) {
    return (
        <>
            {s.galat && <div className="alert alert-danger py-2 small">{s.galat}</div>}
            {s.sukses && <div className="alert alert-success py-2 small">{s.sukses}</div>}
        </>
    );
}

export function FormProfil({ c }: { c: Customer }) {
    const [s, aksi, proses] = useActionState(ubahProfil, AWAL);
    return (
        <form action={aksi}>
            <h5 className="font-head mb-3">Profil Saya</h5>
            <Pesan s={s} />
            <div className="mb-3">
                <label className="form-label small">Email</label>
                <input className="form-control" value={c.email} disabled readOnly />
            </div>
            <Field
                label="Nama"
                name="nama"
                icon="bi-person"
                defaultValue={s.nilai?.nama ?? c.nama}
                galat={s.kolom?.nama}
            />
            <Field
                label="No. HP"
                name="no_hp"
                icon="bi-telephone"
                defaultValue={s.nilai?.no_hp ?? c.no_hp ?? ""}
                galat={s.kolom?.no_hp}
                required={false}
            />
            <Field
                label="Alamat"
                name="alamat"
                icon="bi-geo-alt"
                defaultValue={s.nilai?.alamat ?? c.alamat ?? ""}
                galat={s.kolom?.alamat}
                required={false}
            />
            <button className="btn btn-gold" disabled={proses}>
                {proses ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
        </form>
    );
}

export function FormPassword({ wajib, punyaPassword = true }: { wajib: boolean; punyaPassword?: boolean }) {
    const [s, aksi, proses] = useActionState(ubahPassword, AWAL);
    return (
        <form action={aksi}>
            <h5 className="font-head mb-3">
                {wajib ? "Ganti Password Sementara" : punyaPassword ? "Ganti Password" : "Buat Password"}
            </h5>
            {wajib && (
                <div className="alert alert-warning small">
                    Kamu masuk dengan password sementara dari admin. Buat password baru sebelum memakai fitur lain.
                </div>
            )}
            {!punyaPassword && (
                <div className="alert alert-info small">
                    Akunmu dibuat lewat Google, jadi belum punya password. Buat password bila kamu juga ingin bisa masuk
                    dengan email dan password. Masuk dengan Google tetap bisa dipakai.
                </div>
            )}
            <Pesan s={s} />
            {punyaPassword && (
                <Field
                    label="Password Saat Ini"
                    name="current_password"
                    type="password"
                    icon="bi-lock"
                    galat={s.kolom?.current_password}
                    autoComplete="current-password"
                />
            )}
            <Field
                label="Password Baru"
                name="password"
                type="password"
                icon="bi-key"
                galat={s.kolom?.password}
                autoComplete="new-password"
                minLength={6}
            />
            <Field
                label="Konfirmasi Password Baru"
                name="password_confirmation"
                type="password"
                icon="bi-key-fill"
                autoComplete="new-password"
            />
            <button className="btn btn-gold" disabled={proses}>
                {proses ? "Menyimpan..." : punyaPassword ? "Ubah Password" : "Simpan Password"}
            </button>
        </form>
    );
}

export function FormHapus({ adaPassword }: { adaPassword: boolean }) {
    const [s, aksi, proses] = useActionState(hapusAkun, AWAL);
    return (
        <form
            action={aksi}
            onSubmit={(e) => {
                if (!confirm("Akun akan dihapus permanen. Lanjutkan?")) e.preventDefault();
            }}
        >
            <h5 className="font-head mb-2 text-danger">Hapus Akun</h5>
            <p className="small text-muted">
                Data pribadi dihapus. Riwayat pesanan tetap tersimpan tanpa identitas.
                {!adaPassword && " Akun Google tidak memerlukan password untuk konfirmasi."}
            </p>
            <Pesan s={s} />
            {adaPassword && (
                <Field
                    label="Konfirmasi dengan password"
                    name="password"
                    type="password"
                    icon="bi-lock"
                    galat={s.kolom?.password}
                    autoComplete="current-password"
                />
            )}
            <button className="btn btn-outline-danger" disabled={proses}>
                {proses ? "Menghapus..." : "Hapus Akun Saya"}
            </button>
        </form>
    );
}
