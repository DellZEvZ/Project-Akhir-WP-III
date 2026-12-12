"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { bayar } from "@/app/pesan-actions";
import { rupiah } from "@/lib/format";
import { nomorVa, type Kanal } from "@/lib/pembayaran";
import LogoKanal from "./LogoKanal";

type Props = { id: number; metode: "transfer" | "ewallet"; kanal: Kanal; total: number };

// Halaman gateway SIMULASI: tidak ada transaksi nyata. "Bayar Sekarang" mencatat pembayaran lunas di server.
export default function GatewayView({ id, metode, kanal, total }: Props) {
    const bank = metode === "transfer";
    const [sisa, setSisa] = useState(15 * 60 - 1);
    const [proses, mulai] = useTransition();
    const [galat, setGalat] = useState<string>();

    // Hitung mundur kosmetik
    useEffect(() => {
        const t = setInterval(() => setSisa((s) => Math.max(0, s - 1)), 1000);
        return () => clearInterval(t);
    }, []);
    const waktu = `${String(Math.floor(sisa / 60)).padStart(2, "0")}:${String(sisa % 60).padStart(2, "0")}`;

    return (
        <>
            <div className="text-center mb-3">
                <span className="badge bg-dark-bf text-light">
                    <i className="bi bi-shield-lock" /> Simulasi Gateway Pembayaran Mitra
                </span>
            </div>
            <div className="card card-bf">
                <div className="p-4 text-center" style={{ background: bank ? "#0b1f3a" : "#2d1b4e", color: "#fff" }}>
                    <LogoKanal k={kanal} besar />
                    <div className="mt-2 small" style={{ opacity: 0.85 }}>
                        {bank ? "Virtual Account" : "Pembayaran E-Wallet"} · {kanal.nama}
                    </div>
                </div>
                <div className="card-body p-4">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <span className="text-muted small">Bayar ke</span>
                        <strong className="font-head">
                            BARBER<span className="text-gold">FLOW</span>
                        </strong>
                    </div>
                    <div className="text-center py-2 mb-3" style={{ background: "#f6f6f6", borderRadius: 10 }}>
                        <div className="text-muted small">Total Pembayaran</div>
                        <div className="price-tag" style={{ fontSize: 30 }}>
                            {rupiah(total)}
                        </div>
                    </div>

                    {bank ? (
                        <>
                            <div className="mb-3">
                                <div className="text-muted small">Nomor Virtual Account</div>
                                <div className="d-flex justify-content-between align-items-center border rounded px-3 py-2">
                                    <strong style={{ letterSpacing: 1 }}>{nomorVa(id)}</strong>
                                    <span className="badge bg-light text-dark">{kanal.nama.toUpperCase()}</span>
                                </div>
                            </div>
                            <p className="small text-muted">
                                <i className="bi bi-info-circle" /> Transfer tepat sejumlah di atas ke Virtual Account
                                melalui m-Banking/ATM {kanal.nama}.
                            </p>
                        </>
                    ) : (
                        <>
                            <div className="mb-3">
                                <div className="text-muted small">Nomor {kanal.nama} terdaftar</div>
                                <div className="border rounded px-3 py-2">
                                    <strong>0812-3456-7890</strong> · Barber Flow
                                </div>
                            </div>
                            <p className="small text-muted">
                                <i className="bi bi-phone" /> Buka aplikasi {kanal.nama} dan setujui permintaan
                                pembayaran.
                            </p>
                        </>
                    )}

                    <div className="alert alert-warning small d-flex justify-content-between align-items-center">
                        <span>
                            <i className="bi bi-clock-history" /> Selesaikan dalam
                        </span>
                        <strong>{waktu}</strong>
                    </div>

                    {galat && <div className="alert alert-danger py-2 small">{galat}</div>}

                    <button
                        type="button"
                        className="btn btn-gold btn-lg w-100"
                        disabled={proses}
                        onClick={() =>
                            mulai(async () => {
                                setGalat(undefined);
                                const r = await bayar(id, metode, kanal.nama);
                                if (r?.galat) setGalat(r.galat);
                            })
                        }
                    >
                        {proses ? (
                            <>
                                <span className="spinner-border spinner-border-sm" /> Memproses pembayaran...
                            </>
                        ) : (
                            <>
                                <i className="bi bi-check2-circle" /> Bayar Sekarang
                            </>
                        )}
                    </button>
                    <Link href={`/pembayaran/${id}`} className="btn btn-outline-secondary w-100 mt-2">
                        Batal / Ganti Metode
                    </Link>
                    <p className="text-center text-muted small mt-3 mb-0">
                        Halaman ini hanya <strong>simulasi</strong> gateway pembayaran. Tidak ada transaksi nyata.
                    </p>
                </div>
            </div>
        </>
    );
}
