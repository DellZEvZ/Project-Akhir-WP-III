import type { Metadata } from "next";
import { Suspense } from "react";
import CoverImage from "@/components/CoverImage";
import PageHeader from "@/components/PageHeader";
import { barberAktif } from "@/lib/data";

export const metadata: Metadata = { title: "Tim Barber" };

async function Daftar() {
    const barbers = await barberAktif();
    return (
        <div className="row g-4">
            {barbers.length ? (
                barbers.map((b) => (
                    <div className="col-md-3 col-6" key={b.id}>
                        <div className="card card-bf h-100 text-center">
                            <CoverImage
                                src={b.gambar}
                                alt={b.nama}
                                height={260}
                                fallbackIcon="bi-person"
                                sizes="(max-width: 768px) 50vw, 25vw"
                            />
                            <div className="card-body">
                                <h5 className="font-head mb-1">{b.nama}</h5>
                                <p className="text-gold small mb-1">{b.spesialisasi}</p>
                                <p className="text-muted small mb-0">
                                    <i className="bi bi-award" /> {b.pengalaman} tahun pengalaman
                                </p>
                            </div>
                        </div>
                    </div>
                ))
            ) : (
                <div className="col-12 text-center py-5">
                    <i className="bi bi-people text-muted" style={{ fontSize: 48 }} />
                    <p className="mt-3 text-muted">Belum ada barber terdaftar.</p>
                </div>
            )}
        </div>
    );
}

export default function BarberPage() {
    return (
        <>
            <PageHeader
                judul="TIM BARBER"
                sub="Barber profesional siap melayani gaya terbaikmu"
                gambar="header-barber.jpg"
            />
            <section className="py-5">
                <div className="container">
                    <Suspense
                        fallback={
                            <div className="text-center text-muted" style={{ minHeight: 1000 }}>
                                Memuat...
                            </div>
                        }
                    >
                        <Daftar />
                    </Suspense>
                </div>
            </section>
        </>
    );
}
