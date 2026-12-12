// Tipe mengikuti kontrak di docs/API.md. Nama kolom salah = galat saat kompilasi.

export interface ApiResponse<T> {
    success: boolean;
    data: T;
    message?: string;
    meta?: PageMeta;
}

export interface PageMeta {
    page: number;
    per_page: number;
    total: number;
    last_page: number;
}

export interface Layanan {
    id: number;
    nama: string;
    harga: number;
    durasi: number | null;
    deskripsi: string | null;
    gambar: string | null;
}

export interface Produk {
    id: number;
    nama: string;
    harga: number;
    stok: number;
    berat: number;
    kategori: string;
    deskripsi: string | null;
    gambar: string | null;
}

export interface Barber {
    id: number;
    nama: string;
    spesialisasi: string | null;
    pengalaman: number | null;
    gambar: string | null;
}

export interface Galeri {
    id: number;
    judul: string;
    tipe: string | null;
    keterangan: string | null;
    gambar: string | null;
}

export interface SlotTerisi {
    taken: string[];
}

export interface ItemPesanan {
    nama: string;
    tipe: "produk" | "layanan";
    qty: number;
    harga: number;
}

export interface Pesanan {
    id: number;
    jenis: "booking" | "produk";
    status: string;
    status_label: string;
    status_bayar: string;
    status_bayar_label: string;
    metode_bayar: string | null;
    kanal_bayar: string | null;
    no_ref: string | null;
    dibayar_pada: string | null;
    dibuat_pada: string | null;
    tanggal_booking: string | null;
    jam_booking: string | null;
    barber: { id: number; nama: string } | null;
    alamat_kirim: string | null;
    kota_tujuan_label: string | null;
    kurir: string | null;
    layanan_ongkir: string | null;
    estimasi_ongkir: string | null;
    biaya_ongkir: number;
    total_harga: number;
    total_akhir: number;
    catatan: string | null;
    items: ItemPesanan[];
}

export interface Ulasan {
    id: number;
    order_id: number;
    rating: number;
    komentar: string | null;
}

/** Hasil pencarian tujuan RajaOngkir (/shipping/search). */
export interface TujuanKirim {
    id: number | string;
    label: string;
    subdistrict_name: string;
    district_name: string;
    city_name: string;
    province_name: string;
    zip_code: string;
}

/** Satu pilihan layanan kurir (/shipping/cost). */
export interface OpsiOngkir {
    service: string;
    cost: number;
    etd: string | null;
    code?: string;
}

export interface Customer {
    id: number;
    nama: string;
    email: string;
    no_hp: string | null;
    alamat?: string | null;
    must_change_password: boolean;
    /** false = akun dibuat lewat Google dan belum punya password */
    punya_password?: boolean;
}

export interface LoginData {
    token: string;
    customer: Customer;
}
