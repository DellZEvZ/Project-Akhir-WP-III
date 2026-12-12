import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProdukCard } from "@/components/Cards";
import CoverImage from "@/components/CoverImage";
import TombolKeranjang from "@/components/TombolKeranjang";
import { produkAktif } from "@/lib/data";
import { rupiah } from "@/lib/format";

type P = Promise<{ id: string }>;

export async function generateStaticParams() {
    return (await produkAktif()).map((p) => ({ id: String(p.id) }));
}

export async function generateMetadata({ params }: { params: P }): Promise<Metadata> {
    const { id } = await params;
    const p = (await produkAktif()).find((x) => String(x.id) === id);
    return { title: p?.nama ?? "Produk" };
}

async function Detail({ params }: { params: P }) {
    const { id } = await params;
    const semua = await produkAktif();
    const p = semua.find((x) => String(x.id) === id);
    if (!p) notFound();
    const lainnya = semua.filter((x) => x.id !== p.id).slice(0, 4);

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
                        <Link href="/produk" className="text-decoration-none">
                            Produk
                        </Link>
                    </li>
                    <li className="breadcrumb-item active">{p.nama.slice(0, 30)}</li>
                </ol>
            </nav>
            <div className="row g-4">
                <div className="col-md-6">
                    <div className="rounded shadow-sm overflow-hidden">
                        <CoverImage
                            src={p.gambar}
                            alt={p.nama}
                            height={420}
                            fit="contain"
                            sizes="(max-width: 768px) 100vw, 50vw"
                            priority
                        />
                    </div>
                </div>
                <div className="col-md-6">
                    <h2 className="font-head">{p.nama}</h2>
                    <h3 className="price-tag mb-3">{rupiah(p.harga)}</h3>
                    <p className="mb-1">
                        <i className="bi bi-box text-gold" /> Stok: <strong>{p.stok}</strong>
                    </p>
                    <p className="mb-1">
                        <i className="bi bi-rulers text-gold" /> Berat: <strong>{p.berat} gram</strong>
                    </p>
                    <hr />
                    <h6 className="font-head">Detail Produk</h6>
                    <p className="text-muted">{p.deskripsi}</p>
                    <hr />
                    <TombolKeranjang
                        item={{
                            tipe: "produk",
                            id: p.id,
                            nama: p.nama,
                            harga: p.harga,
                            gambar: p.gambar,
                            berat: p.berat,
                            stok: p.stok,
                        }}
                        label="Beli Sekarang"
                        ikon="bi-bag-plus"
                        className="btn btn-gold btn-lg"
                        langsung
                    />{" "}
                    <a
                        href={`https://wa.me/6281234567890?text=${encodeURIComponent("Halo, saya tertarik dengan produk " + p.nama)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline-success btn-lg mt-2"
                    >
                        <i className="bi bi-whatsapp" /> Tanya via WhatsApp
                    </a>
                </div>
            </div>
            {lainnya.length > 0 && (
                <>
                    <hr className="my-5" />
                    <h4 className="font-head mb-4">Produk Lainnya</h4>
                    <div className="row g-4">
                        {lainnya.map((x) => (
                            <ProdukCard
                                key={x.id}
                                p={x}
                                kolom="col-md-3 col-6"
                                tinggi={160}
                                potongNama={26}
                                stok={false}
                            />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}

export default function ProdukDetail({ params }: { params: P }) {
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
