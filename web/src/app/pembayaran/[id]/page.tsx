import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import FormBayar from "@/components/FormBayar";
import PageHeader from "@/components/PageHeader";
import RingkasanPesanan from "@/components/RingkasanPesanan";
import { ambilPesanan, ambilSesi } from "@/lib/auth";

export const metadata: Metadata = { title: "Pembayaran", robots: { index: false } };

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
    if (!sesi) redirect(`/sesi-berakhir?next=/pembayaran/${id}`);
    if (sesi.customer.must_change_password) redirect("/akun");

    const o = await ambilPesanan(sesi.token, id);
    if (!o) notFound();
    if (o.status_bayar === "lunas") redirect(`/struk/${id}`);

    if (o.status !== "pending" && o.status !== "confirmed") {
        return (
            <div className="alert alert-warning">
                Pesanan #{o.id} berstatus <strong>{o.status_label}</strong> sehingga tidak bisa dibayar.{" "}
                <Link href="/akun">Kembali ke riwayat</Link>
            </div>
        );
    }

    return (
        <div className="row g-4">
            <div className="col-md-7">
                <FormBayar id={o.id} />
            </div>
            <div className="col-md-5">
                <RingkasanPesanan o={o} />
            </div>
        </div>
    );
}

export default function PembayaranPage({ params }: { params: P }) {
    return (
        <>
            <PageHeader judul="PEMBAYARAN" sub="Pilih cara pembayaran" gambar="header-layanan.jpg" />
            <section className="py-5" style={{ background: "#f4f4f4", minHeight: "60vh" }}>
                <div className="container">
                    <Suspense fallback={<div style={{ minHeight: 480 }} />}>
                        <Isi params={params} />
                    </Suspense>
                </div>
            </section>
        </>
    );
}
