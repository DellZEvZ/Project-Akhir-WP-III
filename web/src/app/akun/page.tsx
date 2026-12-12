import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { keluar } from "@/app/actions";
import { FormHapus, FormPassword, FormProfil } from "@/components/AkunForms";
import KartuPesanan from "@/components/KartuPesanan";
import PageHeader from "@/components/PageHeader";
import { ambilSesi, daftarUlasan, riwayatPesanan } from "@/lib/auth";
import { barberAktif } from "@/lib/data";
import { hariIniWib } from "@/lib/format";

export const metadata: Metadata = { title: "Akun Saya", robots: { index: false } };

async function Riwayat({ token }: { token: string }) {
    const [pesanan, ulasan, barbers] = await Promise.all([riwayatPesanan(token), daftarUlasan(token), barberAktif()]);
    if (!pesanan.length) return <p className="text-muted">Belum ada pesanan atau booking.</p>;
    const perOrder = new Map(ulasan.map((u) => [u.order_id, u]));
    const hariIni = hariIniWib();
    return (
        <>
            {pesanan.map((o) => (
                <KartuPesanan key={o.id} o={o} ulasan={perOrder.get(o.id)} barbers={barbers} hariIni={hariIni} />
            ))}
        </>
    );
}

async function Isi() {
    const sesi = await ambilSesi();
    if (!sesi) redirect("/sesi-berakhir");
    const { customer, token } = sesi;

    if (customer.must_change_password) {
        return (
            <div className="row justify-content-center">
                <div className="col-md-6">
                    <div className="card card-bf">
                        <div className="card-body p-4">
                            <FormPassword wajib />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="row g-4">
            <div className="col-md-5">
                <div className="card card-bf mb-4">
                    <div className="card-body p-4">
                        <FormProfil c={customer} />
                    </div>
                </div>
                <div className="card card-bf mb-4">
                    <div className="card-body p-4">
                        <FormPassword wajib={false} punyaPassword={customer.punya_password !== false} />
                    </div>
                </div>
                <div className="card card-bf mb-4">
                    <div className="card-body p-4">
                        <FormHapus adaPassword={customer.punya_password !== false} />
                    </div>
                </div>
                <form action={keluar}>
                    <button className="btn btn-outline-secondary w-100">
                        <i className="bi bi-box-arrow-right" /> Keluar
                    </button>
                </form>
            </div>
            <div className="col-md-7">
                <div className="card card-bf">
                    <div className="card-body p-4">
                        <h5 className="font-head mb-3">Riwayat Pesanan</h5>
                        <Suspense fallback={<p className="text-muted">Memuat riwayat...</p>}>
                            <Riwayat token={token} />
                        </Suspense>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function AkunPage() {
    return (
        <>
            <PageHeader judul="AKUN SAYA" sub="Kelola profil dan pesananmu" gambar="header-layanan.jpg" />
            <section className="py-5" style={{ background: "#f4f4f4" }}>
                <div className="container">
                    <Suspense fallback={<div style={{ minHeight: 600 }} />}>
                        <Isi />
                    </Suspense>
                </div>
            </section>
        </>
    );
}
