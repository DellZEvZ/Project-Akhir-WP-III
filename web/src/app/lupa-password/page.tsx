import type { Metadata } from "next";
import { Suspense } from "react";
import LupaPassword from "@/components/LupaPassword";
import { ambilResetToken } from "@/lib/session";

export const metadata: Metadata = { title: "Lupa Password", robots: { index: false } };

async function Isi() {
    return <LupaPassword adaPermintaan={Boolean(await ambilResetToken())} />;
}

export default function LupaPasswordPage() {
    return (
        <section className="py-5" style={{ background: "#f4f4f4", minHeight: "75vh" }}>
            <div className="container">
                <div className="row justify-content-center">
                    <div className="col-md-5">
                        <div className="card card-bf">
                            <div className="card-body p-4">
                                <Suspense fallback={<div style={{ minHeight: 260 }} />}>
                                    <Isi />
                                </Suspense>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
