import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import LoginForm from "@/components/LoginForm";
import { ambilToken, amanNext } from "@/lib/session";

export const metadata: Metadata = { title: "Login", robots: { index: false } };

async function Isi({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
    const next = amanNext((await searchParams).next);
    // Sudah punya cookie sesi: langsung ke tujuan (keabsahan token diperiksa di halaman tujuan).
    if (await ambilToken()) redirect(next);
    return <LoginForm next={next} />;
}

export default function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
    return (
        <section className="py-5" style={{ background: "#f4f4f4", minHeight: "75vh" }}>
            <div className="container">
                <div className="row justify-content-center">
                    <div className="col-md-5">
                        <Suspense fallback={<div style={{ minHeight: 420 }} />}>
                            <Isi searchParams={searchParams} />
                        </Suspense>
                    </div>
                </div>
            </div>
        </section>
    );
}
