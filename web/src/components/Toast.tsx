"use client";

import { useEffect, useRef, useState } from "react";

type Pesan = { teks: string; jenis: "sukses" | "galat"; id: number };

/** Tampilkan pemberitahuan singkat dari komponen klien mana pun. */
export function toast(teks: string, jenis: "sukses" | "galat" = "sukses") {
    window.dispatchEvent(new CustomEvent("bf-toast", { detail: { teks, jenis } }));
}

export default function Toast() {
    const [pesan, setPesan] = useState<Pesan | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    useEffect(() => {
        const tangkap = (e: Event) => {
            const d = (e as CustomEvent<{ teks: string; jenis: Pesan["jenis"] }>).detail;
            setPesan({ ...d, id: Date.now() });
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setPesan(null), 3500);
        };
        window.addEventListener("bf-toast", tangkap);
        return () => {
            window.removeEventListener("bf-toast", tangkap);
            clearTimeout(timer.current);
        };
    }, []);

    return (
        <div
            aria-live="polite"
            style={{ position: "fixed", left: 0, right: 0, bottom: 24, zIndex: 2000, pointerEvents: "none" }}
            className="d-flex justify-content-center px-3"
        >
            {pesan && (
                <div
                    key={pesan.id}
                    className={`alert ${pesan.jenis === "sukses" ? "alert-success" : "alert-danger"} shadow py-2 px-3 mb-0 small`}
                    style={{ pointerEvents: "auto", maxWidth: 420 }}
                >
                    {pesan.teks}
                </div>
            )}
        </div>
    );
}
