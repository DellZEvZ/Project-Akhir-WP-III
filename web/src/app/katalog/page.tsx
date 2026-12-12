import type { Metadata } from "next";
import { Suspense } from "react";
import { LayananCard, ProdukCard } from "@/components/Cards";
import PageHeader from "@/components/PageHeader";
import { layananAktif, produkAktif } from "@/lib/data";
import TabKatalog from "./TabKatalog";

export const metadata: Metadata = { title: "Katalog" };

type SP = Promise<{ search?: string; tab?: string }>;

async function Isi({ searchParams }: { searchParams: SP }) {
    const { search = "", tab } = await searchParams;
    const cari = search.trim().toLowerCase();
    const [l, p] = await Promise.all([layananAktif(), produkAktif()]);
    const layanan = cari ? l.filter((x) => x.nama.toLowerCase().includes(cari)) : l;
    const produk = cari ? p.filter((x) => x.nama.toLowerCase().includes(cari)) : p;

    return (
        <>
            <form action="/katalog" method="GET" className="row g-2 mb-4 justify-content-center">
                <div className="col-md-6">
                    <div className="input-group">
                        <input
                            type="text"
                            name="search"
                            className="form-control"
                            placeholder="Cari layanan atau produk..."
                            defaultValue={search}
                        />
                        <button className="btn btn-gold" type="submit" aria-label="Cari">
                            <i className="bi bi-search" />
                        </button>
                    </div>
                </div>
            </form>
            <TabKatalog
                jumlahLayanan={layanan.length}
                jumlahProduk={produk.length}
                tabAwal={tab === "produk" ? "produk" : "layanan"}
                layanan={
                    <div className="row g-4">
                        {layanan.length ? (
                            layanan.map((x) => <LayananCard key={x.id} l={x} potongDeskripsi={60} />)
                        ) : (
                            <p className="text-center text-muted py-5">Tidak ada layanan ditemukan.</p>
                        )}
                    </div>
                }
                produk={
                    <div className="row g-4">
                        {produk.length ? (
                            produk.map((x) => (
                                <ProdukCard key={x.id} p={x} kolom="col-md-3 col-6" tinggi={200} potongNama={30} />
                            ))
                        ) : (
                            <p className="text-center text-muted py-5">Tidak ada produk ditemukan.</p>
                        )}
                    </div>
                }
            />
        </>
    );
}

export default function KatalogPage({ searchParams }: { searchParams: SP }) {
    return (
        <>
            <PageHeader
                judul="KATALOG BARBER FLOW"
                sub="Pesan layanan grooming & beli produk perawatan dalam satu keranjang"
                gambar="header-produk.jpg"
            />
            <section className="py-5">
                <div className="container">
                    <Suspense
                        fallback={
                            <div className="text-center text-muted" style={{ minHeight: 1000 }}>
                                Memuat katalog...
                            </div>
                        }
                    >
                        <Isi searchParams={searchParams} />
                    </Suspense>
                </div>
            </section>
        </>
    );
}
