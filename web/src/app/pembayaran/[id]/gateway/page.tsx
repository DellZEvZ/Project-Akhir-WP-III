import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import GatewayView from "@/components/GatewayView";
import { ambilPesanan, ambilSesi } from "@/lib/auth";
import { cariKanal } from "@/lib/pembayaran";

export const metadata: Metadata = { title: "Gateway Pembayaran", robots: { index: false } };

type P = Promise<{ id: string }>;

// Contoh parameter agar cangkang halaman (navbar, kerangka) bisa dirender saat build; id asli dirender saat diminta.
export function generateStaticParams() {
    return [{ id: "0" }];
}
type Q = Promise<{ metode?: string; kanal?: string }>;

async function Isi({ params, searchParams }: { params: P; searchParams: Q }) {
    const { id: idMentah } = await params;
    if (!/^\d+$/.test(idMentah)) notFound();
    const id = Number(idMentah);
    const { metode = "", kanal = "" } = await searchParams;

    const sesi = await ambilSesi();
    if (!sesi) redirect(`/sesi-berakhir?next=/pembayaran/${id}`);
    if (sesi.customer.must_change_password) redirect("/akun");

    const o = await ambilPesanan(sesi.token, id);
    if (!o) notFound();
    const k = cariKanal(metode, kanal);
    // Tanpa pilihan yang sah (atau sudah lunas), kembali ke halaman pilih metode.
    if (!k || o.status_bayar === "lunas" || (o.status !== "pending" && o.status !== "confirmed")) {
        redirect(`/pembayaran/${id}`);
    }

    return (
        <GatewayView
            id={o.id}
            metode={metode === "transfer" ? "transfer" : "ewallet"}
            kanal={k}
            total={o.total_akhir}
        />
    );
}

export default function GatewayPage({ params, searchParams }: { params: P; searchParams: Q }) {
    return (
        <section className="py-5" style={{ background: "#ececed", minHeight: "80vh" }}>
            <div className="container" style={{ maxWidth: 520 }}>
                <Suspense fallback={<div style={{ minHeight: 480 }} />}>
                    <Isi params={params} searchParams={searchParams} />
                </Suspense>
            </div>
        </section>
    );
}
