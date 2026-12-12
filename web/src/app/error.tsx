"use client";

export default function Error({ reset }: { error: Error; reset: () => void }) {
    return (
        <section className="py-5 text-center">
            <div className="container py-5">
                <i className="bi bi-exclamation-triangle text-gold" style={{ fontSize: 64 }} />
                <h2 className="font-head mt-3">Terjadi kendala</h2>
                <p className="text-muted">Data belum bisa dimuat. Coba lagi sebentar.</p>
                <button className="btn btn-gold" onClick={() => reset()}>
                    Coba Lagi
                </button>
            </div>
        </section>
    );
}
