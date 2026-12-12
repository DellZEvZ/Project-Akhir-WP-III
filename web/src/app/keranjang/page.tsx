import type { Metadata } from "next";
import KeranjangView from "@/components/KeranjangView";
import PageHeader from "@/components/PageHeader";

export const metadata: Metadata = { title: "Keranjang", robots: { index: false } };

export default function KeranjangPage() {
    return (
        <>
            <PageHeader judul="KERANJANG SAYA" sub="Periksa pesananmu sebelum checkout" gambar="header-layanan.jpg" />
            <section className="py-5" style={{ background: "#f4f4f4", minHeight: "60vh" }}>
                <div className="container">
                    <KeranjangView />
                </div>
            </section>
        </>
    );
}
