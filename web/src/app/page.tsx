import Link from "next/link";
import { Suspense } from "react";
import { LayananCard, ProdukCard } from "@/components/Cards";
import CoverImage from "@/components/CoverImage";
import Image from "next/image";
import HeroSlides from "@/components/HeroSlides";
import BgSection from "@/components/BgSection";
import { barberAktif, galeriSemua, layananAktif, produkAktif } from "@/lib/data";
import { labelTipe } from "@/lib/format";

async function LayananUnggulan() {
    const layanan = (await layananAktif())
        .slice()
        .sort((a, b) => b.id - a.id)
        .slice(0, 6);
    return (
        <BgSection className="py-5" src="/image/Assets/section-layanan-bg.jpg">
            <div className="container">
                <div className="text-center mb-5">
                    <h2 className="section-title font-head">LAYANAN KAMI</h2>
                    <p className="text-muted">Pilihan layanan perawatan terbaik untuk pria</p>
                </div>
                <div className="row g-4">
                    {layanan.length ? (
                        layanan.map((l) => <LayananCard key={l.id} l={l} potongDeskripsi={70} booking={false} />)
                    ) : (
                        <p className="text-center text-muted">Belum ada layanan tersedia.</p>
                    )}
                </div>
                <div className="text-center mt-4">
                    <Link href="/layanan" className="btn btn-gold">
                        Lihat Semua Layanan
                    </Link>
                </div>
            </div>
        </BgSection>
    );
}

async function TimBarber() {
    const barbers = (await barberAktif()).slice(0, 4);
    return (
        <section className="py-5 bg-light">
            <div className="container">
                <div className="text-center mb-5">
                    <h2 className="section-title font-head">TIM BARBER</h2>
                    <p className="text-muted">Barber profesional berpengalaman</p>
                </div>
                <div className="row g-4">
                    {barbers.length ? (
                        barbers.map((b) => (
                            <div className="col-md-3 col-6" key={b.id}>
                                <div className="card card-bf h-100 text-center">
                                    <CoverImage
                                        src={b.gambar}
                                        alt={b.nama}
                                        height={240}
                                        fallbackIcon="bi-person"
                                        sizes="(max-width: 768px) 50vw, 25vw"
                                    />
                                    <div className="card-body">
                                        <h5 className="font-head mb-0">{b.nama}</h5>
                                        <p className="text-gold small mb-1">{b.spesialisasi}</p>
                                        <p className="text-muted small mb-0">{b.pengalaman} tahun pengalaman</p>
                                    </div>
                                </div>
                            </div>
                        ))
                    ) : (
                        <p className="text-center text-muted">Belum ada barber terdaftar.</p>
                    )}
                </div>
            </div>
        </section>
    );
}

async function GaleriUnggulan() {
    const galeri = (await galeriSemua()).slice(0, 8);
    if (!galeri.length) return null;
    return (
        <BgSection className="py-5" src="/image/Assets/section-galeri-bg.jpg">
            <div className="container">
                <div className="text-center mb-5">
                    <h2 className="section-title font-head">GALERI</h2>
                    <p className="text-muted">Hasil karya barber kami</p>
                </div>
                <div className="row g-3">
                    {galeri.map((g) => (
                        <div className="col-md-3 col-6" key={g.id}>
                            <div className="card card-bf">
                                <CoverImage
                                    src={g.gambar}
                                    alt={g.judul}
                                    height={200}
                                    sizes="(max-width: 768px) 50vw, 25vw"
                                />
                                <div className="card-body py-2">
                                    <p className="small mb-0 font-head">{g.judul}</p>
                                    <span className="badge bg-dark-bf text-gold">{labelTipe(g.tipe)}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="text-center mt-4">
                    <Link href="/galeri" className="btn btn-outline-gold">
                        Lihat Galeri Lengkap
                    </Link>
                </div>
            </div>
        </BgSection>
    );
}

async function ProdukUnggulan() {
    const produk = (await produkAktif()).slice(0, 4); // API sudah urut terbaru
    if (!produk.length) return null;
    return (
        <BgSection className="py-5" src="/image/Assets/section-produk-bg.jpg">
            <div className="container">
                <div className="text-center mb-5">
                    <h2 className="section-title font-head">PRODUK PERAWATAN</h2>
                    <p className="text-muted">Produk grooming pilihan untuk perawatan di rumah</p>
                </div>
                <div className="row g-4">
                    {produk.map((p) => (
                        <ProdukCard key={p.id} p={p} kolom="col-md-3 col-6" tinggi={200} potongNama={28} stok={false} />
                    ))}
                </div>
                <div className="text-center mt-4">
                    <Link href="/produk" className="btn btn-gold">
                        Lihat Semua Produk
                    </Link>
                </div>
            </div>
        </BgSection>
    );
}

export default function Beranda() {
    return (
        <>
            <section className="hero text-center">
                <HeroSlides />
                <div className="container">
                    <p className="text-gold text-uppercase font-head mb-2" style={{ letterSpacing: 3 }}>
                        Selamat datang di Barber Flow
                    </p>
                    <h1 className="mb-3">
                        TAMPIL RAPI &amp; <span className="text-gold">BERGAYA</span>
                    </h1>
                    <p className="lead mb-4">
                        Barbershop modern dengan layanan men&apos;s grooming premium oleh barber profesional.
                    </p>
                    <Link href="/layanan" className="btn btn-gold btn-lg me-2">
                        Lihat Layanan
                    </Link>
                    <Link href="/barber" className="btn btn-outline-light btn-lg">
                        Tim Barber
                    </Link>
                </div>
            </section>
            <Suspense fallback={<div className="py-5 text-center text-muted">Memuat...</div>}>
                <LayananUnggulan />
                <TimBarber />
                <GaleriUnggulan />
                <ProdukUnggulan />
            </Suspense>
            <section className="page-header text-center">
                <Image
                    src="/image/Assets/header-home-cta.jpg"
                    alt=""
                    fill
                    sizes="100vw"
                    quality={60}
                    loading="lazy"
                    style={{ objectFit: "cover", zIndex: 0 }}
                />
                <div className="container">
                    <h2 className="font-head mb-3">SIAP TAMPIL LEBIH RAPI?</h2>
                    <p className="lead mb-4">
                        Booking layanan favoritmu sekarang dan rasakan pengalaman grooming premium.
                    </p>
                    <Link href="/layanan" className="btn btn-gold btn-lg">
                        Booking Sekarang
                    </Link>
                </div>
            </section>
        </>
    );
}
