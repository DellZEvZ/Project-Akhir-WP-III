import Image from "next/image";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";

// Tahun dihitung sekali lalu di-cache (Next melarang Date() mentah saat prerender).
async function Tahun() {
    "use cache";
    cacheLife("days");
    return <>{new Date().getFullYear()}</>;
}

export default function Footer() {
    return (
        <footer className="bf-footer">
            <div className="container">
                <div className="row">
                    <div className="col-md-4 mb-4">
                        <h4 className="text-white font-head">
                            <Image
                                src="/image/logos/logo.png"
                                alt="Barber Flow Logo"
                                width={40}
                                height={40}
                                style={{ height: 40, width: "auto", verticalAlign: "middle", marginRight: 10 }}
                            />
                            BARBER<span className="text-gold">FLOW</span>
                        </h4>
                        <p className="small">
                            Barbershop modern dengan layanan men&apos;s grooming premium. Tampil rapi, percaya diri, dan
                            bergaya.
                        </p>
                        <div>
                            <a href="#" className="me-2" aria-label="Facebook">
                                <i className="bi bi-facebook fs-5" />
                            </a>
                            <a href="#" className="me-2" aria-label="Instagram">
                                <i className="bi bi-instagram fs-5" />
                            </a>
                            <a href="#" className="me-2" aria-label="WhatsApp">
                                <i className="bi bi-whatsapp fs-5" />
                            </a>
                        </div>
                    </div>
                    <div className="col-md-4 mb-4">
                        <h5 className="text-white font-head">Menu</h5>
                        <ul className="list-unstyled small">
                            <li className="mb-2">
                                <Link href="/layanan">Layanan</Link>
                            </li>
                            <li className="mb-2">
                                <Link href="/produk">Produk</Link>
                            </li>
                            <li className="mb-2">
                                <Link href="/barber">Tim Barber</Link>
                            </li>
                            <li className="mb-2">
                                <Link href="/galeri">Galeri</Link>
                            </li>
                        </ul>
                    </div>
                    <div className="col-md-4 mb-4">
                        <h5 className="text-white font-head">Kontak</h5>
                        <ul className="list-unstyled small">
                            <li className="mb-2">
                                <i className="bi bi-geo-alt text-gold" /> Jl. Barber No. 17, Jakarta
                            </li>
                            <li className="mb-2">
                                <i className="bi bi-telephone text-gold" /> 0812-3456-7890
                            </li>
                            <li className="mb-2">
                                <i className="bi bi-clock text-gold" /> Setiap hari 09.00 - 21.00
                            </li>
                        </ul>
                    </div>
                </div>
                <hr style={{ borderColor: "#333" }} />
                <p className="text-center small mb-0">
                    &copy;{" "}
                    <Suspense fallback="2026">
                        <Tahun />
                    </Suspense>{" "}
                    Barber Flow. All rights reserved.
                </p>
            </div>
        </footer>
    );
}
