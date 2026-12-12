import type { Metadata } from "next";
import { Oswald, Roboto } from "next/font/google";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "./globals.css";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import Toast from "@/components/Toast";
import NavAuth, { TombolLogin } from "@/components/NavAuth";
import { Suspense } from "react";

// next/font memuat font dari server sendiri (tanpa permintaan ke Google saat pengunjung membuka halaman).
const oswald = Oswald({
    subsets: ["latin"],
    weight: ["400", "500", "600", "700"],
    variable: "--font-oswald",
    display: "swap",
});
const roboto = Roboto({
    subsets: ["latin"],
    weight: ["300", "400", "500", "700"],
    variable: "--font-roboto",
    display: "swap",
});

export const metadata: Metadata = {
    title: { default: "Barber Flow — Barbershop Modern", template: "%s | Barber Flow" },
    description: "Barbershop modern dengan layanan men's grooming premium oleh barber profesional.",
    icons: { icon: "/image/logos/logo.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="id" className={`${oswald.variable} ${roboto.variable}`}>
            <body>
                <Navbar
                    auth={
                        <Suspense fallback={<TombolLogin />}>
                            <NavAuth />
                        </Suspense>
                    }
                />
                {children}
                <Footer />
                <Toast />
            </body>
        </html>
    );
}
