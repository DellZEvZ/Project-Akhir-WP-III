import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import QRCode from "qrcode";
import TombolCetak from "@/components/TombolCetak";
import { ambilPesanan, ambilSesi } from "@/lib/auth";
import { rupiah } from "@/lib/format";

export const metadata: Metadata = { title: "Struk Pembayaran", robots: { index: false } };

type P = Promise<{ id: string }>;

// Contoh parameter agar cangkang halaman (navbar, kerangka) bisa dirender saat build; id asli dirender saat diminta.
export function generateStaticParams() {
    return [{ id: "0" }];
}

async function Isi({ params }: { params: P }) {
    const { id: idMentah } = await params;
    if (!/^\d+$/.test(idMentah)) notFound();
    const id = Number(idMentah);

    const sesi = await ambilSesi();
    if (!sesi) redirect(`/sesi-berakhir?next=/struk/${id}`);
    if (sesi.customer.must_change_password) redirect("/akun");

    const o = await ambilPesanan(sesi.token, id);
    if (!o) notFound();
    const lunas = o.status_bayar === "lunas";

    // QR dibuat di server sebagai SVG (tanpa skrip pihak ketiga seperti versi lama).
    const qr = lunas
        ? await QRCode.toString(`BARBERFLOW|order:${o.id}|ref:${o.no_ref ?? "-"}|total:${o.total_akhir}`, {
              type: "svg",
              margin: 1,
              errorCorrectionLevel: "M",
              color: { dark: "#161616", light: "#ffffff" },
          })
        : null;

    return (
        <>
            <div className="struk">
                <div className="struk-head">
                    <h4 className="font-head mb-0">
                        <i className="bi bi-scissors text-gold" /> BARBER<span className="text-gold">FLOW</span>
                    </h4>
                    <small className="text-muted">Men&apos;s Grooming &amp; Barbershop</small>
                    <br />
                    {lunas ? (
                        <span className="struk-paid">&#10003; Lunas</span>
                    ) : (
                        <span className="struk-paid" style={{ borderColor: "#c9821f", color: "#c9821f" }}>
                            Belum Dibayar
                        </span>
                    )}
                </div>

                <div className="struk-row">
                    <span>No. Struk</span>
                    <span>{o.no_ref ?? "—"}</span>
                </div>
                <div className="struk-row">
                    <span>Order ID</span>
                    <span>#{o.id}</span>
                </div>
                <div className="struk-row">
                    <span>Tanggal</span>
                    <span>{o.dibayar_pada ?? o.dibuat_pada ?? "-"}</span>
                </div>
                <div className="struk-row">
                    <span>Pelanggan</span>
                    <span>{sesi.customer.nama}</span>
                </div>
                <div className="struk-row">
                    <span>Metode</span>
                    <span>{o.kanal_bayar ?? (o.metode_bayar ? o.metode_bayar : "-")}</span>
                </div>
                {o.tanggal_booking && (
                    <div className="struk-row">
                        <span>Jadwal</span>
                        <span>
                            {o.tanggal_booking} {o.jam_booking ?? ""}
                        </span>
                    </div>
                )}

                <div className="struk-items">
                    {o.items.map((i, n) => (
                        <div className="struk-row mb-1" key={n}>
                            <span>
                                {i.nama} x{i.qty}
                            </span>
                            <span>{rupiah(i.qty * i.harga)}</span>
                        </div>
                    ))}
                    {o.biaya_ongkir > 0 && (
                        <div className="struk-row mb-1">
                            <span>
                                Ongkos Kirim ({o.kurir} {o.layanan_ongkir})
                            </span>
                            <span>{rupiah(o.biaya_ongkir)}</span>
                        </div>
                    )}
                </div>

                <div className="struk-row" style={{ fontSize: 18, fontWeight: 700 }}>
                    <span>TOTAL</span>
                    <span className="text-gold">{rupiah(o.total_akhir)}</span>
                </div>

                {o.alamat_kirim && (
                    <div className="struk-row mt-2">
                        <span>Kirim ke</span>
                        <span style={{ textAlign: "right", maxWidth: "60%" }}>
                            {o.alamat_kirim}
                            {o.kota_tujuan_label ? `, ${o.kota_tujuan_label}` : ""}
                        </span>
                    </div>
                )}

                {qr && (
                    <div className="text-center mt-3 pt-3" style={{ borderTop: "2px dashed #e0e0e0" }}>
                        <div className="struk-qr d-inline-block" dangerouslySetInnerHTML={{ __html: qr }} />
                        <div className="text-muted small mt-2">Scan QR ini di kasir untuk verifikasi pembayaran</div>
                    </div>
                )}

                <p
                    className="text-center text-muted small mt-3 mb-0"
                    style={{ borderTop: "2px dashed #e0e0e0", paddingTop: 14 }}
                >
                    Terima kasih telah mempercayai Barber Flow.
                    <br />
                    Tunjukkan struk ini sebagai bukti pembayaran.
                </p>
            </div>

            <div className="text-center mt-4 struk-actions">
                <TombolCetak />{" "}
                {!lunas && o.metode_bayar !== "cash" && o.status !== "batal" && (
                    <Link href={`/pembayaran/${o.id}`} className="btn btn-gold">
                        <i className="bi bi-credit-card" /> Bayar Sekarang
                    </Link>
                )}{" "}
                <Link href="/akun" className="btn btn-gold">
                    <i className="bi bi-person" /> Ke Riwayat
                </Link>
            </div>
        </>
    );
}

export default function StrukPage({ params }: { params: P }) {
    return (
        <section className="py-5" style={{ background: "#f4f4f4", minHeight: "80vh" }}>
            <div className="container">
                <Suspense fallback={<div style={{ minHeight: 600 }} />}>
                    <Isi params={params} />
                </Suspense>
            </div>
        </section>
    );
}
