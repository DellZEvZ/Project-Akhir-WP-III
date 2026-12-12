import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LayananCard } from "@/components/Cards";
import CoverImage from "@/components/CoverImage";
import TombolKeranjang from "@/components/TombolKeranjang";
import { layananAktif } from "@/lib/data";
import { rupiah } from "@/lib/format";

type P = Promise<{ id: string }>;

export async function generateStaticParams() {
    return (await layananAktif()).map((l) => ({ id: String(l.id) }));
}

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
    const { id } = await params;
    const l = (await layananAktif()).find((x) => String(x.id) === id);
    return { title: l?.nama ?? "Layanan" };
}

async function Detail({ params }: { params: P }) {
    const { id } = await params;
    const semua = await layananAktif();
    const l = semua.find((x) => String(x.id) === id);
    if (!l) notFound();
    const lainnya = semua.filter((x) => x.id !== l.id).slice(0, 3);

    return (
        <div className="container">
            <nav aria-label="breadcrumb" className="mb-4">
                <ol className="breadcrumb">
                    <li className="breadcrumb-item">
                        <Link href="/" className="text-decoration-none">
                            Beranda
                        </Link>
                    </li>
                    <li className="breadcrumb-item">
                        <Link href="/layanan" className="text-decoration-none">
                            Layanan
                        </Link>
                    </li>
                    <li className="breadcrumb-item active">{l.nama}</li>
                </ol>
            </nav>
            <div className="row g-4">
                <div className="col-md-6">
                    <div className="rounded shadow-sm overflow-hidden">
                        <CoverImage
                            src={l.gambar}
                            alt={l.nama}
                            height={400}
                            sizes="(max-width: 768px) 100vw, 50vw"
                            priority
                            fallbackIcon="bi-scissors"
                        />
                    </div>
                </div>
                <div className="col-md-6">
                    <h2 className="font-head">{l.nama}</h2>
                    <h3 className="price-tag mb-3">{rupiah(l.harga)}</h3>
                    <p className="mb-2">
                        <i className="bi bi-clock text-gold" /> Durasi: <strong>{l.durasi} menit</strong>
                    </p>
                    <hr />
                    <h6 className="font-head">Deskripsi</h6>
                    <p className="text-muted">{l.deskripsi ?? "Tidak ada deskripsi."}</p>
                    <hr />
                    <TombolKeranjang
                        item={{
                            tipe: "layanan",
                            id: l.id,
                            nama: l.nama,
                            harga: l.harga,
                            gambar: l.gambar,
                            berat: 0,
                            stok: 0,
                        }}
                        label="Booking Sekarang"
                        ikon="bi-calendar-plus"
                        className="btn btn-gold btn-lg"
                        langsung
                    />{" "}
                    <Link href="/layanan" className="btn btn-outline-secondary btn-lg">
                        Kembali
                    </Link>
                </div>
            </div>
            {lainnya.length > 0 && (
                <>
                    <hr className="my-5" />
                    <h4 className="font-head mb-4">Layanan Lainnya</h4>
                    <div className="row g-4">
                        {lainnya.map((x) => (
                            <LayananCard key={x.id} l={x} booking={false} />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}

export default function LayananDetail({ params }: { params: P }) {
    return (
        <section className="py-5">
            <Suspense
                fallback={
                    <div className="text-center text-muted" style={{ minHeight: 700 }}>
                        Memuat...
                    </div>
                }
            >
                <Detail params={params} />
            </Suspense>
        </section>
    );
}
