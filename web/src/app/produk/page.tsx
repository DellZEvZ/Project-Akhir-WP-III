import type { Metadata } from "next";
import { Suspense } from "react";
import { ProdukCard } from "@/components/Cards";
import PageHeader from "@/components/PageHeader";
import Pagination from "@/components/Pagination";
import { halaman, produkAktif } from "@/lib/data";

export const metadata: Metadata = { title: "Produk" };

type SP = Promise<{ search?: string; kategori?: string; page?: string }>;

async function Daftar({ searchParams }: { searchParams: SP }) {
    const { search = "", kategori = "", page } = await searchParams;
    const semua = await produkAktif();
    const kategoris = [...new Set(semua.map((p) => p.kategori))].sort();
    const cari = search.trim().toLowerCase();
    const saring = semua.filter(
        (p) => (!cari || p.nama.toLowerCase().includes(cari)) && (!kategori || p.kategori === kategori),
    );
    const h = halaman(saring, Number(page), 9);

    return (
        <>
            <form action="/produk" method="GET" className="row g-2 mb-4 justify-content-center">
                <div className="col-md-5">
                    <input
                        type="text"
                        name="search"
                        className="form-control"
                        placeholder="Cari produk..."
                        defaultValue={search}
                    />
                </div>
                <div className="col-md-3">
                    <select name="kategori" className="form-select" defaultValue={kategori}>
                        <option value="">Semua Kategori</option>
                        {kategoris.map((k) => (
                            <option key={k} value={k}>
                                {k}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="col-md-2">
                    <button className="btn btn-gold w-100" type="submit">
                        <i className="bi bi-search" /> Cari
                    </button>
                </div>
            </form>
            <div className="row g-4">
                {h.items.length ? (
                    h.items.map((p) => <ProdukCard key={p.id} p={p} />)
                ) : (
                    <div className="col-12 text-center py-5">
                        <i className="bi bi-bag-x text-muted" style={{ fontSize: 48 }} />
                        <p className="mt-3 text-muted">Produk tidak ditemukan.</p>
                    </div>
                )}
            </div>
            <Pagination page={h.page} last={h.last} path="/produk" query={{ search, kategori }} />
        </>
    );
}

export default function ProdukPage({ searchParams }: { searchParams: SP }) {
    return (
        <>
            <PageHeader
                judul="PRODUK PERAWATAN"
                sub="Produk grooming untuk perawatan di rumah"
                gambar="header-produk.jpg"
            />
            <section className="py-5">
                <div className="container">
                    <Suspense
                        fallback={
                            <div className="text-center text-muted" style={{ minHeight: 1000 }}>
                                Memuat produk...
                            </div>
                        }
                    >
                        <Daftar searchParams={searchParams} />
                    </Suspense>
                </div>
            </section>
        </>
    );
}
