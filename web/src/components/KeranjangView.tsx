"use client";

import Image from "next/image";
import Link from "next/link";
import { hapus, jumlahItem, kosongkan, subtotal, ubahQty, useKeranjang, useSiap } from "@/lib/cart";
import { rupiah } from "@/lib/format";

export default function KeranjangView() {
    const items = useKeranjang();
    const siap = useSiap();

    // Sebelum isi peramban terbaca, jangan tampilkan "kosong" sesaat (kedip).
    if (!siap) return <div style={{ minHeight: 280 }} />;

    if (!items.length) {
        return (
            <div className="card card-bf">
                <div className="card-body text-center py-5">
                    <i className="bi bi-cart-x text-muted" style={{ fontSize: 60 }} />
                    <p className="mt-3 text-muted">Keranjang masih kosong.</p>
                    <Link href="/katalog" className="btn btn-gold">
                        Jelajahi Katalog
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="row g-4">
            <div className="col-md-8">
                <div className="card card-bf">
                    <div className="card-body p-0">
                        <table className="table align-middle mb-0">
                            <tbody>
                                {items.map((i) => (
                                    <tr key={`${i.tipe}-${i.id}`}>
                                        <td style={{ padding: "14px 16px" }}>
                                            <div className="d-flex align-items-center">
                                                <div
                                                    className="rounded me-3 flex-shrink-0 position-relative overflow-hidden bg-dark-bf"
                                                    style={{ width: 56, height: 56 }}
                                                >
                                                    {i.gambar ? (
                                                        <Image
                                                            src={i.gambar}
                                                            alt=""
                                                            fill
                                                            sizes="64px"
                                                            style={{ objectFit: "cover" }}
                                                        />
                                                    ) : (
                                                        <i
                                                            className={`bi ${i.tipe === "produk" ? "bi-bag" : "bi-scissors"} text-gold d-flex align-items-center justify-content-center h-100`}
                                                        />
                                                    )}
                                                </div>
                                                <div>
                                                    <div className="font-head">{i.nama}</div>
                                                    <small className="text-muted">
                                                        <i
                                                            className={`bi ${i.tipe === "produk" ? "bi-bag" : "bi-scissors"} text-gold`}
                                                        />{" "}
                                                        {i.tipe === "produk" ? "Produk" : "Layanan"} · {rupiah(i.harga)}
                                                    </small>
                                                </div>
                                            </div>
                                        </td>
                                        <td width={110}>
                                            {i.tipe === "produk" ? (
                                                <input
                                                    type="number"
                                                    className="form-control form-control-sm"
                                                    style={{ width: 70 }}
                                                    min={1}
                                                    max={i.stok || 99}
                                                    value={i.qty}
                                                    aria-label={`Jumlah ${i.nama}`}
                                                    onChange={(e) => ubahQty(i.tipe, i.id, Number(e.target.value))}
                                                />
                                            ) : (
                                                <span className="small text-muted">1 sesi</span>
                                            )}
                                        </td>
                                        <td className="price-tag" style={{ whiteSpace: "nowrap" }}>
                                            {rupiah(i.qty * i.harga)}
                                        </td>
                                        <td width={50}>
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-outline-danger"
                                                title="Hapus"
                                                aria-label={`Hapus ${i.nama}`}
                                                onClick={() => hapus(i.tipe, i.id)}
                                            >
                                                <i className="bi bi-trash" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
            <div className="col-md-4">
                <div className="card card-bf">
                    <div className="card-body">
                        <h5 className="font-head mb-3">Ringkasan</h5>
                        <div className="d-flex justify-content-between mb-2">
                            <span>Jumlah item</span>
                            <span>{jumlahItem(items)}</span>
                        </div>
                        <div className="d-flex justify-content-between mb-3">
                            <strong>Total</strong>
                            <strong className="price-tag">{rupiah(subtotal(items))}</strong>
                        </div>
                        <p className="small text-muted">Harga akhir dan stok dipastikan saat pesanan dibuat.</p>
                        <Link href="/checkout" className="btn btn-gold w-100">
                            <i className="bi bi-arrow-right-circle" /> Lanjut ke Checkout
                        </Link>
                        <Link href="/katalog" className="btn btn-outline-secondary w-100 mt-2">
                            Tambah Item
                        </Link>
                        <button
                            type="button"
                            className="btn btn-link btn-sm text-danger w-100 mt-1"
                            onClick={() => {
                                if (confirm("Kosongkan keranjang?")) kosongkan();
                            }}
                        >
                            Kosongkan keranjang
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
