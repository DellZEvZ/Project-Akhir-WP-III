"use client";

import { useEffect, useRef, useState } from "react";
import type { Barber } from "@/lib/types";

export type NilaiJadwal = { tanggal: string; jam: string; barberId: string };

const JAM_BUKA = "09:00";
const JAM_TUTUP = "21:00";

type Props = {
    barbers: Barber[];
    hariIni: string; // YYYY-MM-DD (WIB), dihitung di server
    nilai: NilaiJadwal;
    onUbah: (p: Partial<NilaiJadwal>) => void;
    galat?: { tanggal?: string; jam?: string; barber?: string };
    /** Jadwal milik pesanan yang sedang diubah: jamnya tidak dianggap penuh bagi dirinya sendiri. */
    milikSendiri?: NilaiJadwal;
};

// Tanggal, jam, dan barber dengan pemeriksaan jam penuh dari /api/slot (aturan yang sama dengan Laravel).
export default function JadwalFields({ barbers, hariIni, nilai, onUbah, galat, milikSendiri }: Props) {
    const { tanggal, jam, barberId } = nilai;
    const kunci = tanggal && barberId ? `${tanggal}|${barberId}` : "";
    const [hasil, setHasil] = useState<{ kunci: string; taken: string[] | null } | null>(null);
    const jamRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!kunci) return;
        const ac = new AbortController();
        fetch(`/api/slot?tanggal=${encodeURIComponent(tanggal)}&barber_id=${encodeURIComponent(barberId)}`, {
            signal: ac.signal,
            cache: "no-store",
        })
            .then((r) => r.json())
            .then((j: { data?: string[] }) => setHasil({ kunci, taken: Array.isArray(j.data) ? j.data : null }))
            .catch((e: unknown) => {
                if ((e as Error).name !== "AbortError") setHasil({ kunci, taken: null });
            });
        return () => ac.abort();
    }, [kunci, tanggal, barberId]);

    const dimuat = hasil !== null && hasil.kunci === kunci;
    const dasar = dimuat ? hasil.taken : undefined; // undefined = memuat, null = gagal
    const sendiri =
        milikSendiri && kunci === `${milikSendiri.tanggal}|${milikSendiri.barberId}`
            ? milikSendiri.jam.slice(0, 5)
            : null;
    const taken = dasar ? dasar.filter((j) => j !== sendiri) : dasar;

    const diLuarJam = !!jam && (jam < JAM_BUKA || jam > JAM_TUTUP);
    const penuh = !!jam && !!taken && taken.includes(jam);
    const barber = barbers.find((b) => String(b.id) === barberId);

    // Kolom jam ditandai tidak valid agar formulir menolak kirim (seperti versi lama).
    useEffect(() => {
        jamRef.current?.setCustomValidity(
            diLuarJam ? "Jam operasional 09.00–21.00" : penuh ? "Jam sudah penuh untuk barber ini" : "",
        );
    }, [diLuarJam, penuh]);

    return (
        <>
            <div className="row">
                <div className="col-md-4 mb-3">
                    <label className="form-label small" htmlFor="tanggal_booking">
                        Tanggal <span className="text-danger">*</span>
                    </label>
                    <input
                        type="date"
                        id="tanggal_booking"
                        className={`form-control${galat?.tanggal ? " is-invalid" : ""}`}
                        min={hariIni}
                        value={tanggal}
                        onChange={(e) => onUbah({ tanggal: e.target.value })}
                        required
                    />
                    {galat?.tanggal && <small className="text-danger">{galat.tanggal}</small>}
                </div>
                <div className="col-md-4 mb-3">
                    <label className="form-label small" htmlFor="jam_booking">
                        Jam (09.00–21.00) <span className="text-danger">*</span>
                    </label>
                    <input
                        ref={jamRef}
                        type="time"
                        id="jam_booking"
                        className={`form-control${galat?.jam ? " is-invalid" : ""}`}
                        min={JAM_BUKA}
                        max={JAM_TUTUP}
                        value={jam}
                        onChange={(e) => onUbah({ jam: e.target.value })}
                        required
                    />
                    {galat?.jam && <small className="text-danger">{galat.jam}</small>}
                </div>
                <div className="col-md-4 mb-3">
                    <label className="form-label small" htmlFor="barber_id">
                        Pilih Barber <span className="text-danger">*</span>
                    </label>
                    <select
                        id="barber_id"
                        className={`form-select${galat?.barber ? " is-invalid" : ""}`}
                        value={barberId}
                        onChange={(e) => onUbah({ barberId: e.target.value })}
                        required
                    >
                        <option value="">-- Pilih Barber --</option>
                        {barbers.map((b) => (
                            <option key={b.id} value={b.id}>
                                {b.nama}
                                {b.spesialisasi ? ` (${b.spesialisasi})` : ""}
                            </option>
                        ))}
                    </select>
                    {galat?.barber && <small className="text-danger">{galat.barber}</small>}
                </div>
            </div>
            <div className="small mb-3" aria-live="polite">
                {!tanggal || !barberId ? (
                    <span className="text-muted">
                        <i className="bi bi-info-circle" /> Pilih tanggal dan barber untuk melihat jam yang tersedia.
                    </span>
                ) : taken === undefined ? (
                    <span className="text-muted">Memeriksa jam yang tersedia...</span>
                ) : taken === null ? (
                    <span className="text-muted">
                        <i className="bi bi-info-circle" /> Ketersediaan jam belum bisa dimuat; server tetap memeriksa
                        saat pesanan dibuat.
                    </span>
                ) : diLuarJam ? (
                    <span className="text-danger">
                        <i className="bi bi-x-circle" /> Jam operasional 09.00–21.00.
                    </span>
                ) : penuh ? (
                    <span className="text-danger">
                        <i className="bi bi-x-circle" /> {barber?.nama ?? "Barber ini"} sudah dibooking jam{" "}
                        <strong>{jam}</strong>. Pilih jam lain atau barber lain.
                    </span>
                ) : taken.length ? (
                    <span className="text-danger">
                        <i className="bi bi-exclamation-circle" /> Jam penuh untuk {barber?.nama}:{" "}
                        <strong>{taken.join(", ")}</strong>
                    </span>
                ) : (
                    <span className="text-success">
                        <i className="bi bi-check-circle" /> Semua jam tersedia untuk {barber?.nama}.
                    </span>
                )}
            </div>
        </>
    );
}
