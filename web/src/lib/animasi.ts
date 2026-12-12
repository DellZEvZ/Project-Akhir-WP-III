"use client";

// Gambar item "terbang" ke ikon keranjang di navbar, lalu ikon memantul. Hanya hiasan: gagal diam-diam.
export function terbangKeKeranjang(dari: Element | null) {
    try {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const ikon = document.getElementById("cartIcon");
        if (!ikon) return;
        const gambar = dari?.querySelector("img");
        const asal = (gambar ?? dari)?.getBoundingClientRect();
        if (!asal || asal.width === 0) return;
        const tujuan = ikon.getBoundingClientRect();

        const terbang = document.createElement("div");
        const ukuran = Math.min(asal.width, asal.height, 140);
        Object.assign(terbang.style, {
            position: "fixed",
            left: `${asal.left + asal.width / 2 - ukuran / 2}px`,
            top: `${asal.top + asal.height / 2 - ukuran / 2}px`,
            width: `${ukuran}px`,
            height: `${ukuran}px`,
            borderRadius: "12px",
            background: gambar?.currentSrc ? `center / cover no-repeat url("${gambar.currentSrc}")` : "var(--bf-gold)",
            boxShadow: "0 6px 18px rgba(0,0,0,.3)",
            zIndex: "3000",
            pointerEvents: "none",
            transition: "transform .8s cubic-bezier(.5,-0.2,.8,.4), opacity .8s ease",
        });
        document.body.appendChild(terbang);
        const dx = tujuan.left + tujuan.width / 2 - (asal.left + asal.width / 2);
        const dy = tujuan.top + tujuan.height / 2 - (asal.top + asal.height / 2);
        requestAnimationFrame(() => {
            terbang.style.transform = `translate(${dx}px, ${dy}px) scale(.1)`;
            terbang.style.opacity = ".4";
        });
        setTimeout(() => {
            terbang.remove();
            ikon.classList.add("cart-bounce");
            setTimeout(() => ikon.classList.remove("cart-bounce"), 450);
        }, 820);
    } catch {
        /* animasi tidak boleh mengganggu penambahan ke keranjang */
    }
}
