import Link from "next/link";
import { potong, rupiah } from "@/lib/format";
import type { Layanan, Produk } from "@/lib/types";
import CoverImage from "./CoverImage";
import TombolKeranjang from "./TombolKeranjang";

export function LayananCard({
    l,
    kolom = "col-md-4",
    potongDeskripsi = 75,
    booking = true,
}: {
    l: Layanan;
    kolom?: string;
    potongDeskripsi?: number;
    booking?: boolean;
}) {
    return (
        <div className={kolom}>
            <div className="card card-bf h-100">
                <CoverImage src={l.gambar} alt={l.nama} height={200} fallbackIcon="bi-scissors" />
                <div className="card-body">
                    <h5 className="font-head mb-1">{l.nama}</h5>
                    <p className="text-muted small">{potong(l.deskripsi, potongDeskripsi)}</p>
                    <div className="d-flex justify-content-between align-items-center">
                        <span className="price-tag">{rupiah(l.harga)}</span>
                        <span className="text-muted small">
                            <i className="bi bi-clock" /> {l.durasi} mnt
                        </span>
                    </div>
                </div>
                <div className="card-footer bg-white border-0 pb-3 d-flex gap-2">
                    <Link href={`/layanan/${l.id}`} className="btn btn-outline-gold btn-sm flex-fill">
                        {booking ? "Detail" : "Detail & Booking"}
                    </Link>
                    {booking && (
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
                            label="Booking"
                            ikon="bi-calendar-plus"
                            className="btn btn-gold btn-sm flex-fill"
                        />
                    )}
                </div>
            </div>
        </div>
    );
}

export function ProdukCard({
    p,
    kolom = "col-md-4 col-6",
    tinggi = 220,
    potongNama = 32,
    stok = true,
}: {
    p: Produk;
    kolom?: string;
    tinggi?: number;
    potongNama?: number;
    stok?: boolean;
}) {
    return (
        <div className={kolom}>
            <div className="card card-bf h-100">
                <CoverImage
                    src={p.gambar}
                    alt={p.nama}
                    height={tinggi}
                    fit="contain"
                    sizes="(max-width: 768px) 50vw, 25vw"
                />
                <div className="card-body">
                    <h6 className="font-head mb-1">{potong(p.nama, potongNama)}</h6>
                    <span className="price-tag">{rupiah(p.harga)}</span>
                    {stok && (
                        <p className="text-muted small mb-0 mt-1">
                            <i className="bi bi-box" /> Stok: {p.stok}
                        </p>
                    )}
                </div>
                <div className="card-footer bg-white border-0 pb-3 d-flex gap-2">
                    <Link href={`/produk/${p.id}`} className="btn btn-outline-gold btn-sm flex-fill">
                        Detail
                    </Link>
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
                        label="Keranjang"
                        ikon="bi-cart-plus"
                        className="btn btn-gold btn-sm flex-fill"
                    />
                </div>
            </div>
        </div>
    );
}
