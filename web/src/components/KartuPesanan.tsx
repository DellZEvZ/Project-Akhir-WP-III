"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { batalkanPesanan, hapusUlasan, kirimUlasan, ubahJadwal, ubahUlasan, type HasilAksi } from "@/app/pesan-actions";
import { rupiah } from "@/lib/format";
import type { Barber, Pesanan, Ulasan } from "@/lib/types";
import JadwalFields, { type NilaiJadwal } from "./JadwalFields";
import { toast } from "./Toast";

type Props = { o: Pesanan; ulasan?: Ulasan; barbers: Barber[]; hariIni: string };

const bisaDiubahStatus = (s: string) => s === "pending" || s === "confirmed";

function Bintang({ nilai, onPilih }: { nilai: number; onPilih: (n: number) => void }) {
    return (
        <div role="radiogroup" aria-label="Rating" className="mb-2">
            {[1, 2, 3, 4, 5].map((n) => (
                <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={nilai === n}
                    aria-label={`${n} bintang`}
                    className="btn btn-link p-0 me-1"
                    style={{ fontSize: 24, color: n <= nilai ? "#e0a100" : "#ccc", textDecoration: "none" }}
                    onClick={() => onPilih(n)}
                >
                    <i className={`bi ${n <= nilai ? "bi-star-fill" : "bi-star"}`} />
                </button>
            ))}
        </div>
    );
}

function FormUlasan({ o, ulasan }: { o: Pesanan; ulasan?: Ulasan }) {
    const [buka, setBuka] = useState(false);
    const [rating, setRating] = useState(ulasan?.rating ?? 0);
    const [komentar, setKomentar] = useState(ulasan?.komentar ?? "");
    const [proses, mulai] = useTransition();
    const [galat, setGalat] = useState<string>();

    function selesai(r: HasilAksi, pesan: string) {
        if (r.ok) {
            toast(pesan);
            setBuka(false);
        } else setGalat(r.galat);
    }

    if (!buka) {
        return ulasan ? (
            <div className="mt-2 small">
                <span style={{ color: "#e0a100" }}>
                    {"★".repeat(ulasan.rating)}
                    <span style={{ color: "#ccc" }}>{"★".repeat(5 - ulasan.rating)}</span>
                </span>{" "}
                {ulasan.komentar && <span className="text-muted">“{ulasan.komentar}”</span>}
                <div className="mt-1">
                    <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary me-1"
                        onClick={() => setBuka(true)}
                    >
                        Ubah ulasan
                    </button>
                    <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        disabled={proses}
                        onClick={() => {
                            if (!confirm("Hapus ulasan ini?")) return;
                            mulai(async () => {
                                const r = await hapusUlasan(ulasan.id);
                                if (r.ok) toast("Ulasan dihapus.");
                                else toast(r.galat ?? "Gagal menghapus ulasan.", "galat");
                            });
                        }}
                    >
                        Hapus
                    </button>
                </div>
            </div>
        ) : (
            <button type="button" className="btn btn-sm btn-outline-gold mt-2" onClick={() => setBuka(true)}>
                <i className="bi bi-star" /> Beri Ulasan
            </button>
        );
    }

    return (
        <form
            className="mt-2 border rounded p-3 bg-light"
            onSubmit={(e) => {
                e.preventDefault();
                setGalat(undefined);
                if (rating < 1) {
                    setGalat("Pilih rating 1–5 bintang.");
                    return;
                }
                mulai(async () =>
                    ulasan
                        ? selesai(await ubahUlasan(ulasan.id, rating, komentar), "Ulasan diperbarui.")
                        : selesai(await kirimUlasan(o.id, rating, komentar), "Terima kasih, ulasan terkirim."),
                );
            }}
        >
            {galat && <div className="alert alert-danger py-1 small">{galat}</div>}
            <Bintang nilai={rating} onPilih={setRating} />
            <textarea
                className="form-control form-control-sm mb-2"
                rows={2}
                maxLength={500}
                placeholder="Ceritakan pengalamanmu (opsional)"
                value={komentar}
                onChange={(e) => setKomentar(e.target.value)}
            />
            <button className="btn btn-sm btn-gold me-1" disabled={proses}>
                {proses ? "Menyimpan..." : "Simpan"}
            </button>
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setBuka(false)}>
                Batal
            </button>
        </form>
    );
}

function FormJadwal({
    o,
    barbers,
    hariIni,
    tutup,
}: {
    o: Pesanan;
    barbers: Barber[];
    hariIni: string;
    tutup: () => void;
}) {
    const awal: NilaiJadwal = {
        tanggal: o.tanggal_booking ?? "",
        jam: (o.jam_booking ?? "").slice(0, 5),
        barberId: o.barber ? String(o.barber.id) : "",
    };
    const [j, setJ] = useState<NilaiJadwal>(awal);
    const [catatan, setCatatan] = useState(o.catatan ?? "");
    const [proses, mulai] = useTransition();
    const [galat, setGalat] = useState<string>();

    return (
        <form
            className="mt-2 border rounded p-3 bg-light"
            onSubmit={(e) => {
                e.preventDefault();
                setGalat(undefined);
                mulai(async () => {
                    const r = await ubahJadwal(o.id, {
                        barberId: Number(j.barberId),
                        tanggal: j.tanggal,
                        jam: j.jam,
                        catatan,
                    });
                    if (r.ok) {
                        toast("Jadwal diperbarui.");
                        tutup();
                    } else setGalat(r.galat);
                });
            }}
        >
            <h6 className="font-head">Ubah Jadwal</h6>
            {galat && <div className="alert alert-danger py-1 small">{galat}</div>}
            <JadwalFields
                barbers={barbers}
                hariIni={hariIni}
                nilai={j}
                onUbah={(p) => setJ((s) => ({ ...s, ...p }))}
                milikSendiri={awal}
            />
            <textarea
                className="form-control form-control-sm mb-2"
                rows={2}
                maxLength={500}
                placeholder="Catatan (opsional)"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
            />
            <button className="btn btn-sm btn-gold me-1" disabled={proses}>
                {proses ? "Menyimpan..." : "Simpan Jadwal"}
            </button>
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={tutup}>
                Batal
            </button>
        </form>
    );
}

export default function KartuPesanan({ o, ulasan, barbers, hariIni }: Props) {
    const [ubah, setUbah] = useState(false);
    const [proses, mulai] = useTransition();
    const lunas = o.status_bayar === "lunas";
    const aktif = bisaDiubahStatus(o.status);
    const bisaBayar = aktif && o.status_bayar === "belum" && o.metode_bayar !== "cash";
    const bisaUbah = o.jenis === "booking" && o.status === "confirmed" && !lunas;
    const bisaBatal = aktif && !lunas;

    return (
        <div className="border rounded p-3 mb-3">
            <div className="d-flex justify-content-between flex-wrap gap-2">
                <div>
                    <strong>
                        {o.jenis === "produk" ? "Pesanan" : "Booking"} #{o.id}
                    </strong>{" "}
                    <span
                        className={`badge ${o.status === "done" ? "bg-success" : o.status === "confirmed" ? "bg-warning text-dark" : "bg-secondary"}`}
                    >
                        {o.status_label}
                    </span>{" "}
                    <span
                        className={`badge ${lunas ? "bg-success" : o.status_bayar === "menunggu_verifikasi" ? "bg-info text-dark" : "bg-danger"}`}
                    >
                        {o.status_bayar_label}
                    </span>
                </div>
                <span className="price-tag">{rupiah(o.total_akhir)}</span>
            </div>
            {o.jenis === "booking" && (
                <div className="small text-muted mt-1">
                    <i className="bi bi-calendar" /> {o.tanggal_booking ?? "-"} <i className="bi bi-clock ms-2" />{" "}
                    {o.jam_booking ?? "-"}
                    {o.barber && (
                        <>
                            {" "}
                            <i className="bi bi-person ms-2" /> {o.barber.nama}
                        </>
                    )}
                </div>
            )}
            <ul className="small mb-0 mt-2 list-unstyled">
                {o.items.map((i, n) => (
                    <li key={n}>
                        <i className={`bi ${i.tipe === "produk" ? "bi-bag" : "bi-scissors"} text-gold`} /> {i.nama} (
                        {i.qty}x) — {rupiah(i.harga)}
                    </li>
                ))}
                {o.biaya_ongkir > 0 && (
                    <li>
                        <i className="bi bi-truck text-gold" /> Ongkos Kirim ({o.kurir} {o.layanan_ongkir}) —{" "}
                        {rupiah(o.biaya_ongkir)}
                    </li>
                )}
            </ul>
            {o.catatan && (
                <p className="small text-muted mt-2 mb-0">
                    <i className="bi bi-chat-left-text" /> {o.catatan}
                </p>
            )}

            <div className="d-flex flex-wrap gap-2 mt-2">
                {bisaBayar && (
                    <Link href={`/pembayaran/${o.id}`} className="btn btn-sm btn-gold">
                        <i className="bi bi-credit-card" /> Bayar Sekarang
                    </Link>
                )}
                {lunas && (
                    <Link href={`/struk/${o.id}`} className="btn btn-sm btn-outline-gold">
                        <i className="bi bi-receipt" /> Lihat Struk
                    </Link>
                )}
                {bisaUbah && !ubah && (
                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setUbah(true)}>
                        <i className="bi bi-calendar-event" /> Ubah Jadwal
                    </button>
                )}
                {bisaBatal && (
                    <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        disabled={proses}
                        onClick={() => {
                            if (!confirm(`Batalkan ${o.jenis === "produk" ? "pesanan" : "booking"} #${o.id}?`)) return;
                            mulai(async () => {
                                const r = await batalkanPesanan(o.id);
                                if (r.ok) toast("Pesanan dibatalkan.");
                                else toast(r.galat ?? "Gagal membatalkan.", "galat");
                            });
                        }}
                    >
                        {proses ? "Membatalkan..." : "Batalkan"}
                    </button>
                )}
            </div>

            {ubah && <FormJadwal o={o} barbers={barbers} hariIni={hariIni} tutup={() => setUbah(false)} />}
            {o.jenis === "booking" && o.status === "done" && <FormUlasan o={o} ulasan={ulasan} />}
        </div>
    );
}
