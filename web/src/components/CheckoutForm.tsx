"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { buatBooking, buatPesananProduk } from "@/app/pesan-actions";
import { kosongkan, subtotal, totalBerat, useKeranjang, useSiap } from "@/lib/cart";
import { rupiah } from "@/lib/format";
import type { Barber, OpsiOngkir, TujuanKirim } from "@/lib/types";
import JadwalFields, { type NilaiJadwal } from "./JadwalFields";

type Props = { barbers: Barber[]; hariIni: string; alamatProfil: string };
type Pilihan = { kurir: string; layanan: string; biaya: number; estimasi: string };

const KURIR = [
    { kode: "jne", nama: "JNE" },
    { kode: "tiki", nama: "TIKI" },
    { kode: "pos", nama: "POS Indonesia" },
];

async function ambil<T>(url: string, init?: RequestInit): Promise<T> {
    const r = await fetch(url, { cache: "no-store", ...init });
    const j = (await r.json().catch(() => ({}))) as { data?: T; message?: string };
    if (!r.ok) throw new Error(j.message ?? "Permintaan gagal.");
    return j.data as T;
}

export default function CheckoutForm({ barbers, hariIni, alamatProfil }: Props) {
    const router = useRouter();
    const items = useKeranjang();
    const siap = useSiap();
    const [proses, mulai] = useTransition();
    const [galat, setGalat] = useState<string>();
    const [kolom, setKolom] = useState<Record<string, string>>({});
    const [catatan, setCatatan] = useState("");

    // Layanan
    const [jadwal, setJadwal] = useState<NilaiJadwal>({ tanggal: "", jam: "", barberId: "" });

    // Produk
    const [alamat, setAlamat] = useState(alamatProfil);
    const [cari, setCari] = useState("");
    const [daftar, setDaftar] = useState<TujuanKirim[] | null>(null);
    const [tujuan, setTujuan] = useState<TujuanKirim | null>(null);
    const [kurir, setKurir] = useState("jne");
    const [opsi, setOpsi] = useState<OpsiOngkir[] | null>(null);
    const [statusOngkir, setStatusOngkir] = useState<string>();
    const [pilihan, setPilihan] = useState<Pilihan | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const nomorCari = useRef(0);

    if (!siap) return <div style={{ minHeight: 400 }} />;

    if (!items.length) {
        return (
            <div className="card card-bf">
                <div className="card-body text-center py-5">
                    <p className="text-muted">Keranjang masih kosong.</p>
                    <Link href="/katalog" className="btn btn-gold">
                        Jelajahi Katalog
                    </Link>
                </div>
            </div>
        );
    }

    const adaProduk = items[0].tipe === "produk";
    const berat = totalBerat(items);
    const ongkir = adaProduk && pilihan ? pilihan.biaya : 0;
    const total = subtotal(items) + ongkir;

    function ketikTujuan(nilai: string) {
        setCari(nilai);
        setTujuan(null);
        setOpsi(null);
        setPilihan(null);
        setStatusOngkir(undefined);
        clearTimeout(timer.current);
        if (nilai.trim().length < 3) {
            setDaftar(null);
            return;
        }
        const nomor = ++nomorCari.current;
        timer.current = setTimeout(() => {
            ambil<TujuanKirim[]>(`/api/ongkir/cari?search=${encodeURIComponent(nilai.trim())}`)
                .then((d) => nomor === nomorCari.current && setDaftar(d))
                .catch(() => nomor === nomorCari.current && setDaftar([]));
        }, 400);
    }

    function pilihTujuan(t: TujuanKirim) {
        setTujuan(t);
        setCari(t.label);
        setDaftar(null);
        setOpsi(null);
        setPilihan(null);
        setStatusOngkir(undefined);
    }

    function ubahKurir(k: string) {
        setKurir(k);
        setOpsi(null);
        setPilihan(null);
        setStatusOngkir(undefined);
    }

    async function cekOngkir() {
        if (!tujuan) {
            setStatusOngkir("Pilih kecamatan/kota tujuan dari daftar terlebih dahulu.");
            return;
        }
        setStatusOngkir("Menghitung ongkir...");
        setOpsi(null);
        setPilihan(null);
        try {
            const d = await ambil<OpsiOngkir[]>("/api/ongkir/biaya", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ destination: String(tujuan.id), weight: berat, courier: kurir }),
            });
            setOpsi(d);
            setStatusOngkir(d.length ? undefined : "Layanan kurir ini tidak tersedia untuk tujuan tersebut.");
        } catch (e) {
            setStatusOngkir((e as Error).message || "Gagal menghubungi layanan ongkos kirim. Coba lagi.");
        }
    }

    function kirim(e: React.FormEvent) {
        e.preventDefault();
        setGalat(undefined);
        setKolom({});
        if (adaProduk && !pilihan) {
            setGalat('Klik "Cek Ongkos Kirim" lalu pilih salah satu kurir.');
            return;
        }
        mulai(async () => {
            const r = adaProduk
                ? await buatPesananProduk({
                      items: items.map((i) => ({ id: i.id, qty: i.qty })),
                      alamat,
                      tujuanId: String(tujuan?.id ?? ""),
                      tujuanLabel: tujuan?.label ?? "",
                      kurir: pilihan!.kurir,
                      layanan: pilihan!.layanan,
                      biaya: pilihan!.biaya,
                      estimasi: pilihan!.estimasi,
                      berat,
                      catatan,
                  })
                : await buatBooking({
                      layananIds: items.map((i) => i.id),
                      barberId: Number(jadwal.barberId),
                      tanggal: jadwal.tanggal,
                      jam: jadwal.jam,
                      catatan,
                  });
            if (r.ok && r.id) {
                router.push(`/pembayaran/${r.id}`);
                kosongkan();
            } else {
                setGalat(r.galat);
                setKolom(r.kolom ?? {});
            }
        });
    }

    return (
        <form onSubmit={kirim}>
            <div className="row g-4">
                <div className="col-md-7">
                    <div className="card card-bf">
                        <div className="card-body p-4">
                            {galat && <div className="alert alert-danger py-2 small">{galat}</div>}

                            {!adaProduk ? (
                                <>
                                    <h5 className="font-head mb-3">
                                        <i className="bi bi-calendar-check text-gold" /> Jadwal Kunjungan
                                    </h5>
                                    <JadwalFields
                                        barbers={barbers}
                                        hariIni={hariIni}
                                        nilai={jadwal}
                                        onUbah={(p) => setJadwal((j) => ({ ...j, ...p }))}
                                        galat={{
                                            tanggal: kolom.tanggal_booking,
                                            jam: kolom.jam_booking,
                                            barber: kolom.barber_id,
                                        }}
                                    />
                                </>
                            ) : (
                                <>
                                    <h5 className="font-head mb-3">
                                        <i className="bi bi-truck text-gold" /> Alamat &amp; Pengiriman
                                    </h5>
                                    <div className="mb-3">
                                        <label className="form-label small" htmlFor="alamat_kirim">
                                            Alamat Lengkap (nama jalan, no. rumah, RT/RW){" "}
                                            <span className="text-danger">*</span>
                                        </label>
                                        <textarea
                                            id="alamat_kirim"
                                            className={`form-control${kolom.alamat_kirim ? " is-invalid" : ""}`}
                                            rows={2}
                                            maxLength={500}
                                            placeholder="Contoh: Jl. Melati No. 12, RT 02/RW 05"
                                            value={alamat}
                                            onChange={(e) => setAlamat(e.target.value)}
                                            required
                                        />
                                        {kolom.alamat_kirim && (
                                            <small className="text-danger">{kolom.alamat_kirim}</small>
                                        )}
                                        {alamatProfil && alamat === alamatProfil && (
                                            <small className="text-muted d-block">
                                                <i className="bi bi-info-circle" /> Diisi dari alamat profilmu. Ubah
                                                jika perlu.
                                            </small>
                                        )}
                                    </div>

                                    <div className="mb-3" style={{ position: "relative" }}>
                                        <label className="form-label small" htmlFor="cari-tujuan">
                                            Kecamatan / Kota Tujuan <span className="text-danger">*</span>
                                        </label>
                                        <input
                                            id="cari-tujuan"
                                            className="form-control"
                                            autoComplete="off"
                                            placeholder="Ketik nama kecamatan/kota, contoh: Tegalsari"
                                            value={cari}
                                            onChange={(e) => ketikTujuan(e.target.value)}
                                            required
                                        />
                                        {daftar && (
                                            <ul className="dest-list" style={{ display: "block" }}>
                                                {daftar.length === 0 ? (
                                                    <li className="dest-empty">
                                                        Tidak ditemukan. Coba kata kunci lain.
                                                    </li>
                                                ) : (
                                                    daftar.map((d) => (
                                                        <li key={String(d.id)}>
                                                            <button
                                                                type="button"
                                                                className="btn p-0 text-start w-100"
                                                                onClick={() => pilihTujuan(d)}
                                                            >
                                                                <div className="d-main">
                                                                    {d.subdistrict_name}, {d.district_name}
                                                                </div>
                                                                <div className="d-sub">
                                                                    {d.city_name}, {d.province_name} {d.zip_code}
                                                                </div>
                                                            </button>
                                                        </li>
                                                    ))
                                                )}
                                            </ul>
                                        )}
                                        <small className="text-muted">
                                            Pilih dari daftar yang muncul agar ongkir dapat dihitung akurat.
                                        </small>
                                    </div>

                                    <div className="mb-3">
                                        <label className="form-label small" htmlFor="kurir">
                                            Kurir
                                        </label>
                                        <select
                                            id="kurir"
                                            className="form-select"
                                            value={kurir}
                                            onChange={(e) => ubahKurir(e.target.value)}
                                        >
                                            {KURIR.map((k) => (
                                                <option key={k.kode} value={k.kode}>
                                                    {k.nama}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <button type="button" className="btn btn-outline-gold w-100" onClick={cekOngkir}>
                                        <i className="bi bi-search" /> Cek Ongkos Kirim
                                    </button>
                                    {statusOngkir && <p className="small text-muted mt-2 mb-0">{statusOngkir}</p>}

                                    {opsi && opsi.length > 0 && (
                                        <div className="table-responsive mt-3">
                                            <table className="table table-bordered table-sm align-middle">
                                                <thead>
                                                    <tr>
                                                        <th>Layanan</th>
                                                        <th>Biaya</th>
                                                        <th>Estimasi</th>
                                                        <th />
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {opsi.map((o) => {
                                                        const dipilih =
                                                            pilihan?.layanan === o.service && pilihan.kurir === kurir;
                                                        return (
                                                            <tr
                                                                key={o.service}
                                                                className={dipilih ? "table-success" : ""}
                                                            >
                                                                <td>{o.service}</td>
                                                                <td>{rupiah(Number(o.cost))}</td>
                                                                <td>{o.etd || "-"}</td>
                                                                <td>
                                                                    <button
                                                                        type="button"
                                                                        className="btn btn-sm btn-gold"
                                                                        onClick={() =>
                                                                            setPilihan({
                                                                                kurir,
                                                                                layanan: o.service,
                                                                                biaya: Number(o.cost),
                                                                                estimasi: o.etd ?? "",
                                                                            })
                                                                        }
                                                                    >
                                                                        {dipilih ? "Dipilih" : "Pilih"}
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                    {pilihan && (
                                        <div className="alert alert-success small py-2">
                                            Dipilih: {pilihan.kurir.toUpperCase()} {pilihan.layanan} —{" "}
                                            {rupiah(pilihan.biaya)}
                                        </div>
                                    )}
                                </>
                            )}

                            <div className="mb-3 mt-3">
                                <label className="form-label small" htmlFor="catatan">
                                    Catatan (opsional)
                                </label>
                                <textarea
                                    id="catatan"
                                    className="form-control"
                                    rows={2}
                                    maxLength={500}
                                    placeholder="Permintaan khusus, gaya rambut, dll."
                                    value={catatan}
                                    onChange={(e) => setCatatan(e.target.value)}
                                />
                            </div>
                            <button type="submit" className="btn btn-gold btn-lg w-100" disabled={proses}>
                                {proses ? (
                                    <>
                                        <span className="spinner-border spinner-border-sm" /> Membuat pesanan...
                                    </>
                                ) : (
                                    <>
                                        <i className="bi bi-credit-card" /> Lanjut ke Pembayaran
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>

                <div className="col-md-5">
                    <div className="card card-bf">
                        <div className="card-body p-4">
                            <h5 className="font-head mb-3">Ringkasan</h5>
                            {items.map((i) => (
                                <div className="d-flex justify-content-between mb-2" key={`${i.tipe}-${i.id}`}>
                                    <span className="small">
                                        {i.nama} <span className="text-muted">x{i.qty}</span>
                                    </span>
                                    <span className="small">{rupiah(i.qty * i.harga)}</span>
                                </div>
                            ))}
                            <hr />
                            {adaProduk && (
                                <div className="d-flex justify-content-between mb-2 small">
                                    <span>Total berat</span>
                                    <span>{berat} gram</span>
                                </div>
                            )}
                            {ongkir > 0 && (
                                <div className="d-flex justify-content-between mb-2 small">
                                    <span>Ongkos Kirim</span>
                                    <span>{rupiah(ongkir)}</span>
                                </div>
                            )}
                            <div className="d-flex justify-content-between">
                                <strong>Total</strong>
                                <strong className="price-tag">{rupiah(total)}</strong>
                            </div>
                            <p className="small text-muted mt-2 mb-0">
                                <Link href="/keranjang">Ubah isi keranjang</Link>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </form>
    );
}
