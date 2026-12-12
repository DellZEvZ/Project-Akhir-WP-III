import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import CheckoutForm from "@/components/CheckoutForm";
import PageHeader from "@/components/PageHeader";
import { ambilSesi } from "@/lib/auth";
import { barberAktif } from "@/lib/data";
import { hariIniWib } from "@/lib/format";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

async function Isi() {
    const sesi = await ambilSesi();
    if (!sesi) redirect("/sesi-berakhir?next=/checkout");
    if (sesi.customer.must_change_password) redirect("/akun");
    const barbers = await barberAktif();
    return <CheckoutForm barbers={barbers} hariIni={hariIniWib()} alamatProfil={sesi.customer.alamat ?? ""} />;
}

export default function CheckoutPage() {
    return (
        <>
            <PageHeader judul="CHECKOUT" sub="Lengkapi jadwal atau pengiriman" gambar="header-layanan.jpg" />
            <section className="py-5" style={{ background: "#f4f4f4", minHeight: "60vh" }}>
                <div className="container">
                    <Suspense fallback={<div style={{ minHeight: 500 }} />}>
                        <Isi />
                    </Suspense>
                </div>
            </section>
        </>
    );
}
