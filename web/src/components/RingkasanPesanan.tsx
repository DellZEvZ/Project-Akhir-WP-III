import { rupiah } from "@/lib/format";
import type { Pesanan } from "@/lib/types";

// Ringkasan dari data server (harga final yang dihitung Laravel), bukan dari keranjang peramban.
export default function RingkasanPesanan({ o, judul = "Ringkasan Pesanan" }: { o: Pesanan; judul?: string }) {
    return (
        <div className="card card-bf">
            <div className="card-body p-4">
                <h5 className="font-head mb-3">{judul}</h5>
                {o.items.map((i, n) => (
                    <div className="d-flex justify-content-between mb-2" key={n}>
                        <span className="small">
                            {i.nama} <span className="text-muted">x{i.qty}</span>
                        </span>
                        <span className="small">{rupiah(i.qty * i.harga)}</span>
                    </div>
                ))}
                {o.tanggal_booking && (
                    <>
                        <hr />
                        <p className="small mb-1">
                            <i className="bi bi-calendar text-gold" /> {o.tanggal_booking}
                            <i className="bi bi-clock text-gold ms-2" /> {o.jam_booking ?? "-"} WIB
                        </p>
                        {o.barber && (
                            <p className="small mb-1">
                                <i className="bi bi-person text-gold" /> {o.barber.nama}
                            </p>
                        )}
                    </>
                )}
                {o.alamat_kirim && (
                    <p className="small mb-1 mt-2">
                        <i className="bi bi-geo-alt text-gold" /> {o.alamat_kirim}
                        {o.kota_tujuan_label && (
                            <>
                                <br />
                                <span className="text-muted">{o.kota_tujuan_label}</span>
                            </>
                        )}
                    </p>
                )}
                {o.biaya_ongkir > 0 && (
                    <div className="d-flex justify-content-between mb-1 small">
                        <span>
                            Ongkos Kirim{" "}
                            <span className="text-muted">
                                ({o.kurir} {o.layanan_ongkir})
                            </span>
                        </span>
                        <span>{rupiah(o.biaya_ongkir)}</span>
                    </div>
                )}
                <hr />
                <div className="d-flex justify-content-between">
                    <strong>Total Bayar</strong>
                    <strong className="price-tag">{rupiah(o.total_akhir)}</strong>
                </div>
            </div>
        </div>
    );
}
