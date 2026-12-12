import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LayananCard } from "@/components/Cards";
import PageHeader from "@/components/PageHeader";
import Pagination from "@/components/Pagination";
import { halaman, layananAktif } from "@/lib/data";

export const metadata: Metadata = { title: "Layanan" };

type SP = Promise<{ search?: string; page?: string }>;

async function Daftar({ searchParams }: { searchParams: SP }) {
    const { search = "", page } = await searchParams;
    const semua = await layananAktif();
    const cari = search.trim().toLowerCase();
    const saring = cari ? semua.filter((l) => l.nama.toLowerCase().includes(cari)) : semua;
    const h = halaman(saring, Number(page), 9);

    return (
        <>
            <form action="/layanan" method="GET" className="row g-2 mb-4 justify-content-center">
                <div className="col-md-6">
                    <div className="input-group">
                        <input
                            type="text"
                            name="search"
                            className="form-control"
                            placeholder="Cari layanan..."
                            defaultValue={search}
                        />
                        <button className="btn btn-gold" type="submit">
                            <i className="bi bi-search" /> Cari
                        </button>
                        {search && (
                            <Link href="/layanan" className="btn btn-outline-secondary">
                                Reset
                            </Link>
                        )}
                    </div>
                </div>
            </form>
            <div className="row g-4">
                {h.items.length ? (
                    h.items.map((l) => <LayananCard key={l.id} l={l} />)
                ) : (
                    <div className="col-12 text-center py-5">
                        <i className="bi bi-search text-muted" style={{ fontSize: 48 }} />
                        <p className="mt-3 text-muted">Layanan tidak ditemukan{search ? ` untuk "${search}"` : ""}.</p>
                    </div>
                )}
            </div>
            <Pagination page={h.page} last={h.last} path="/layanan" query={{ search }} />
        </>
    );
}

export default function LayananPage({ searchParams }: { searchParams: SP }) {
    return (
        <>
            <PageHeader judul="LAYANAN KAMI" sub="Pilih layanan grooming favoritmu" gambar="header-layanan.jpg" />
            <section className="py-5">
                <div className="container">
                    <Suspense
                        fallback={
                            <div className="text-center text-muted" style={{ minHeight: 1000 }}>
                                Memuat layanan...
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
