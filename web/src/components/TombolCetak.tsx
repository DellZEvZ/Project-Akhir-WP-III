"use client";

export default function TombolCetak() {
    return (
        <button type="button" className="btn btn-outline-gold" onClick={() => window.print()}>
            <i className="bi bi-printer" /> Cetak Struk
        </button>
    );
}
