"use client";

import { useRouter } from "next/navigation";
import { tambah, type ItemKeranjang } from "@/lib/cart";
import { terbangKeKeranjang } from "@/lib/animasi";
import { toast } from "./Toast";

type Props = {
    item: Omit<ItemKeranjang, "qty">;
    label: string;
    ikon?: string;
    className?: string;
    /** langsung ke halaman keranjang setelah menambah (tombol di halaman detail) */
    langsung?: boolean;
};

export default function TombolKeranjang({ item, label, ikon, className = "btn btn-gold btn-sm", langsung }: Props) {
    const router = useRouter();
    const habis = item.tipe === "produk" && item.stok < 1;

    return (
        <button
            type="button"
            className={className}
            disabled={habis}
            onClick={(e) => {
                const kartu = e.currentTarget.closest(".card") ?? document.querySelector("main img, .shadow-sm");
                const r = tambah(item);
                if (r.ok) terbangKeKeranjang(kartu);
                toast(r.pesan, r.ok ? "sukses" : "galat");
                if (r.ok && langsung) router.push("/keranjang");
            }}
        >
            {ikon && <i className={`bi ${ikon}`} />} {habis ? "Stok Habis" : label}
        </button>
    );
}
