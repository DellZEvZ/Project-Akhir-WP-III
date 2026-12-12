"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const SLIDE = [1, 2, 3, 4, 5].map((n) => `/image/Assets/hero-slide-${n}.jpg`);

// Slide 1 langsung tampil (di-preload). Slide 2-5 baru diunduh 0,8 detik setelah halaman selesai dimuat.
export default function HeroSlides() {
    const [lanjut, setLanjut] = useState(false);
    useEffect(() => {
        const mulai = () => setTimeout(() => setLanjut(true), 800);
        if (document.readyState === "complete") {
            const t = mulai();
            return () => clearTimeout(t);
        }
        let t: ReturnType<typeof setTimeout>;
        const h = () => {
            t = mulai();
        };
        window.addEventListener("load", h);
        return () => {
            window.removeEventListener("load", h);
            clearTimeout(t);
        };
    }, []);

    return (
        <div className="hero-slides">
            {SLIDE.map((src, i) => (
                <div
                    key={src}
                    className="hero-slide"
                    style={i > 0 && lanjut ? { backgroundImage: `url('${src}')` } : undefined}
                >
                    {i === 0 && (
                        <Image
                            src={src}
                            alt=""
                            fill
                            priority
                            sizes="100vw"
                            quality={60}
                            style={{ objectFit: "cover" }}
                        />
                    )}
                </div>
            ))}
        </div>
    );
}
