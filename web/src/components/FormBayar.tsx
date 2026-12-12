"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { bayar } from "@/app/pesan-actions";
import { BANK, EWALLET, type Metode } from "@/lib/pembayaran";
import LogoKanal from "./LogoKanal";

const TAB: { metode: Metode; label: string; ikon: string }[] = [
    { metode: "transfer", label: "Transfer Bank", ikon: "bi-bank" },
    { metode: "ewallet", label: "E-Wallet", ikon: "bi-wallet2" },
    { metode: "cash", label: "Bayar di Tempat", ikon: "bi-cash-coin" },
];

export default function FormBayar({ id }: { id: number }) {
    const router = useRouter();
    const [metode, setMetode] = useState<Metode>("transfer");
    const [kanal, setKanal] = useState<Record<"transfer" | "ewallet", string>>({
        transfer: BANK[0].nama,
        ewallet: EWALLET[0].nama,
    });
    const [proses, mulai] = useTransition();
    const [galat, setGalat] = useState<string>();

    function lanjut() {
        setGalat(undefined);
        if (metode !== "cash") {
            // Transfer/e-wallet: lanjut ke halaman gateway simulasi; belum ada yang dicatat sampai "Bayar Sekarang".
            router.push(`/pembayaran/${id}/gateway?metode=${metode}&kanal=${encodeURIComponent(kanal[metode])}`);
            return;
        }
        mulai(async () => {
            const r = await bayar(id, "cash", "");
            if (r?.galat) setGalat(r.galat);
        });
    }

    const daftar = metode === "transfer" ? BANK : metode === "ewallet" ? EWALLET : [];

    return (
        <div className="card card-bf">
            <div className="card-body p-4">
                {galat && <div className="alert alert-danger py-2 small">{galat}</div>}
                <div className="pay-tabs" role="tablist">
                    {TAB.map((t) => (
                        <button
                            key={t.metode}
                            type="button"
                            role="tab"
                            aria-selected={metode === t.metode}
                            className={`pay-tabbtn${metode === t.metode ? " active" : ""}`}
                            onClick={() => setMetode(t.metode)}
                        >
                            <i className={`bi ${t.ikon}`} /> {t.label}
                        </button>
                    ))}
                </div>

                {metode === "cash" ? (
                    <div className="alert alert-info small mb-0">
                        <i className="bi bi-shop" /> Pembayaran tunai dilakukan langsung saat kedatangan (layanan) atau
                        penerimaan (produk). Pesanan tetap dikonfirmasi.
                    </div>
                ) : (
                    <>
                        {daftar.map((k) => (
                            <label className="pay-ch" key={k.nama}>
                                <input
                                    type="radio"
                                    name="kanal"
                                    value={k.nama}
                                    checked={kanal[metode] === k.nama}
                                    onChange={() => setKanal((s) => ({ ...s, [metode]: k.nama }))}
                                />
                                <LogoKanal k={k} />
                                <span>
                                    <strong>{metode === "transfer" ? `Bank ${k.nama}` : k.nama}</strong>
                                    <br />
                                    <small className="text-muted">{k.info}</small>
                                </span>
                            </label>
                        ))}
                        <div className="alert alert-secondary small mb-0">
                            <i className="bi bi-info-circle" /> Pilih {metode === "transfer" ? "bank" : "e-wallet"},
                            lalu lanjut ke gateway pembayaran mitra (simulasi).
                        </div>
                    </>
                )}

                <button type="button" className="btn btn-gold btn-lg w-100 mt-4" disabled={proses} onClick={lanjut}>
                    {proses ? (
                        <>
                            <span className="spinner-border spinner-border-sm" /> Memproses...
                        </>
                    ) : (
                        <>
                            <i className="bi bi-arrow-right-circle" />{" "}
                            {metode === "cash" ? "Konfirmasi Pesanan" : "Lanjut ke Pembayaran"}
                        </>
                    )}
                </button>
                <Link href="/akun" className="btn btn-outline-secondary btn-sm w-100 mt-2">
                    Bayar nanti (lihat riwayat)
                </Link>
            </div>
        </div>
    );
}
