import Link from "next/link";

export default function NotFound() {
    return (
        <section className="py-5 text-center">
            <div className="container py-5">
                <i className="bi bi-emoji-frown text-gold" style={{ fontSize: 64 }} />
                <h2 className="font-head mt-3">Halaman tidak ditemukan</h2>
                <p className="text-muted">Halaman yang kamu cari tidak ada atau sudah dipindahkan.</p>
                <Link href="/" className="btn btn-gold">
                    Kembali ke Beranda
                </Link>
            </div>
        </section>
    );
}
