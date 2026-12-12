"use client";

import { useEffect, useRef, useState } from "react";
import { loginGoogle } from "@/app/actions";

declare global {
    interface Window {
        google?: {
            accounts: {
                id: {
                    initialize: (c: { client_id: string; callback: (r: { credential: string }) => void }) => void;
                    renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
                };
            };
        };
    }
}

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

// Login Google lewat Google Identity Services: peramban menerima id_token, server memverifikasinya lewat Laravel.
// Tombol hanya tampil bila NEXT_PUBLIC_GOOGLE_CLIENT_ID diisi (ID klien memang publik).
export default function GoogleButton({ next }: { next: string }) {
    const ref = useRef<HTMLDivElement>(null);
    const [galat, setGalat] = useState<string>();

    useEffect(() => {
        if (!CLIENT_ID || !ref.current) return;
        const el = ref.current;
        const pasang = () => {
            window.google?.accounts.id.initialize({
                client_id: CLIENT_ID,
                callback: async ({ credential }) => {
                    setGalat(undefined);
                    try {
                        const hasil = await loginGoogle(credential, next);
                        // Galat validasi Laravel masuk ke "kolom"; tanpa ini penolakan token tidak terlihat sama sekali.
                        const pesan = hasil?.galat ?? Object.values(hasil?.kolom ?? {})[0];
                        if (pesan) setGalat(pesan);
                    } catch (e) {
                        // Pengalihan sukses dilempar sebagai galat khusus Next; biarkan lewat.
                        if (e && typeof e === "object" && "digest" in e) throw e;
                        setGalat("Login Google gagal diproses. Muat ulang halaman lalu coba lagi.");
                    }
                },
            });
            window.google?.accounts.id.renderButton(el, {
                theme: "outline",
                size: "large",
                width: 320,
                text: "continue_with",
            });
        };
        if (window.google) return pasang();
        const s = document.createElement("script");
        s.src = "https://accounts.google.com/gsi/client";
        s.async = true;
        s.onload = pasang;
        document.head.appendChild(s);
    }, [next]);

    if (!CLIENT_ID) return null;
    return (
        <>
            <div className="text-center my-3 text-muted small">— atau —</div>
            <div ref={ref} className="d-flex justify-content-center" />
            {galat && <div className="alert alert-danger py-2 small mt-2">{galat}</div>}
        </>
    );
}
