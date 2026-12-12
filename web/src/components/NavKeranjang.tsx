"use client";

import Link from "next/link";
import { jumlahItem, useKeranjang } from "@/lib/cart";

// Badge jumlah item dari penyimpanan peramban: tidak memanggil server.
export default function NavKeranjang() {
    const n = jumlahItem(useKeranjang());
    return (
        <Link
            id="cartIcon"
            className="nav-link position-relative"
            href="/keranjang"
            aria-label={`Keranjang, ${n} item`}
        >
            <i className="bi bi-cart3" style={{ fontSize: 18 }} />
            {n > 0 && <span className="cart-badge">{n}</span>}
        </Link>
    );
}
