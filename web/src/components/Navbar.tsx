"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import NavKeranjang from "./NavKeranjang";

const MENU = [
    { href: "/", label: "Beranda", cocok: (p: string) => p === "/" },
    {
        href: "/katalog",
        label: "Katalog",
        cocok: (p: string) => p.startsWith("/katalog") || p.startsWith("/layanan") || p.startsWith("/produk"),
    },
    { href: "/barber", label: "Barber", cocok: (p: string) => p.startsWith("/barber") },
    { href: "/galeri", label: "Galeri", cocok: (p: string) => p.startsWith("/galeri") },
];

export default function Navbar({ auth }: { auth: React.ReactNode }) {
    const pathname = usePathname();
    const [buka, setBuka] = useState(false);

    return (
        <nav className="navbar navbar-expand-lg navbar-bf sticky-top">
            <div className="container">
                <Link className="navbar-brand" href="/">
                    <Image
                        src="/image/logos/logo.png"
                        alt="Barber Flow Logo"
                        width={50}
                        height={50}
                        priority
                        style={{ height: 50, width: "auto", marginRight: 10 }}
                    />
                    <span style={{ verticalAlign: "middle" }}>
                        BARBER<span className="gold">FLOW</span>
                    </span>
                </Link>
                <button
                    className="navbar-toggler"
                    type="button"
                    aria-label="Menu"
                    aria-expanded={buka}
                    onClick={() => setBuka(!buka)}
                >
                    <span className="navbar-toggler-icon" style={{ filter: "invert(1)" }} />
                </button>
                <div className={`collapse navbar-collapse${buka ? " show" : ""}`}>
                    <ul className="navbar-nav mx-auto">
                        {MENU.map((m) => (
                            <li className="nav-item" key={m.href}>
                                <Link
                                    className={`nav-link${m.cocok(pathname) ? " active" : ""}`}
                                    href={m.href}
                                    onClick={() => setBuka(false)}
                                >
                                    {m.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <ul className="navbar-nav align-items-lg-center">
                        <li className="nav-item me-lg-2" onClick={() => setBuka(false)}>
                            <NavKeranjang />
                        </li>
                        <li className="nav-item">{auth}</li>
                    </ul>
                </div>
            </div>
        </nav>
    );
}
