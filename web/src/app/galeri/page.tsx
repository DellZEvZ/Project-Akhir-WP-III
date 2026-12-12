import type { Metadata } from "next";
import { Suspense } from "react";
import CoverImage from "@/components/CoverImage";
import PageHeader from "@/components/PageHeader";
import Pagination from "@/components/Pagination";
import { galeriSemua, halaman } from "@/lib/data";
import { labelTipe, potong } from "@/lib/format";

export const metadata: Metadata = { title: "Galeri" };

type SP = Promise<{ tipe?: string; page?: string }>;
const TIPE = [
    ["", "Semua"],
    ["haircut", "Haircut"],
    ["hairstyle", "Hairstyle"],
    ["beard", "Beard"],
];

async function Daftar({ searchParams }: { searchParams: SP }) {
    const { tipe = "", page } = await searchParams;
    const semua = await galeriSemua();
    const h = halaman(tipe ? semua.filter((g) => g.tipe === tipe) : semua, Number(page), 12);

    return (
        <>
            <div className="text-center mb-4">
                {TIPE.map(([v, label]) => (
                    <a
                        key={v}
                        href={v ? `/galeri?tipe=${v}` : "/galeri"}
                        className={`btn btn-sm me-1 ${tipe === v ? "btn-gold" : "btn-outline-gold"}`}
                    >
                        {label}
                    </a>
                ))}
            </div>
            <div className="row g-3">
                {h.items.length ? (
                    h.items.map((g) => (
                        <div className="col-md-3 col-6" key={g.id}>
                            <div className="card card-bf">
                                <CoverImage
                                    src={g.gambar}
                                    alt={g.judul}
                                    height={230}
                                    sizes="(max-width: 768px) 50vw, 25vw"
                                />
                                <div className="card-body py-2">
                                    <p className="font-head mb-1">{g.judul}</p>
                                    <span className="badge bg-dark-bf text-gold">{labelTipe(g.tipe)}</span>
                                    {g.keterangan && (
                                        <p className="small text-muted mt-1 mb-0">{potong(g.keterangan, 50)}</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="col-12 text-center py-5">
                        <i className="bi bi-images text-muted" style={{ fontSize: 48 }} />
                        <p className="mt-3 text-muted">Belum ada foto di galeri.</p>
                    </div>
                )}
            </div>
            <Pagination page={h.page} last={h.last} path="/galeri" query={{ tipe }} />
        </>
    );
}

export default function GaleriPage({ searchParams }: { searchParams: SP }) {
    return (
        <>
            <PageHeader judul="GALERI" sub="Inspirasi gaya dari hasil karya barber kami" gambar="header-galeri.jpg" />
            <section className="py-5">
                <div className="container">
                    <Suspense
                        fallback={
                            <div className="text-center text-muted" style={{ minHeight: 1000 }}>
                                Memuat...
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
