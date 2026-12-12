"use client";

import { useState } from "react";

export default function TabKatalog({
    jumlahLayanan,
    jumlahProduk,
    tabAwal,
    layanan,
    produk,
}: {
    jumlahLayanan: number;
    jumlahProduk: number;
    tabAwal: "layanan" | "produk";
    layanan: React.ReactNode;
    produk: React.ReactNode;
}) {
    const [tab, setTab] = useState(tabAwal);
    return (
        <>
            <div className="cat-tabs mb-4">
                <button
                    type="button"
                    className={`cat-tab${tab === "layanan" ? " active" : ""}`}
                    onClick={() => setTab("layanan")}
                >
                    <i className="bi bi-scissors" /> Layanan ({jumlahLayanan})
                </button>
                <button
                    type="button"
                    className={`cat-tab${tab === "produk" ? " active" : ""}`}
                    onClick={() => setTab("produk")}
                >
                    <i className="bi bi-bag" /> Produk ({jumlahProduk})
                </button>
            </div>
            <div className={`cat-pane${tab === "layanan" ? " active" : ""}`}>{layanan}</div>
            <div className={`cat-pane${tab === "produk" ? " active" : ""}`}>{produk}</div>
        </>
    );
}
