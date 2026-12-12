// Memanaskan cache Next.js setelah server menyala: membuka halaman publik lalu mengunduh gambar
// yang dipakainya lewat /_next/image, supaya pengunjung pertama tidak menunggu pengubahan ukuran.
// Pemakaian: node scripts/panaskan.mjs [alamat]   (bawaan http://127.0.0.1:3000)
const BASE = process.argv[2] ?? `http://127.0.0.1:${process.env.PORT ?? 3000}`;
const MAKS_LEBAR = 1200; // varian lebih lebar dari ini jarang dipakai (layar besar), lewati
const PARALEL = 4;

const tidur = (ms) => new Promise((r) => setTimeout(r, ms));

async function tunggu() {
    for (let i = 0; i < 60; i++) {
        try {
            if ((await fetch(BASE + "/", { signal: AbortSignal.timeout(3000) })).ok) return true;
        } catch {}
        await tidur(1000);
    }
    return false;
}

const html = async (path) => {
    const r = await fetch(BASE + path, { signal: AbortSignal.timeout(30000) });
    return r.ok ? r.text() : "";
};

function gambarDari(teks) {
    const hasil = new Set();
    for (const m of teks.matchAll(/\/_next\/image\?url=[^"'\s]+?&amp;w=(\d+)&amp;q=\d+/g)) {
        if (Number(m[1]) <= MAKS_LEBAR) hasil.add(m[0].replaceAll("&amp;", "&"));
    }
    return hasil;
}

async function jalankanBerbatas(daftar, kerja) {
    const antre = [...daftar];
    await Promise.all(
        Array.from({ length: PARALEL }, async () => {
            while (antre.length) await kerja(antre.pop());
        }),
    );
}

if (!(await tunggu())) {
    console.log("panaskan: server tidak merespons, dilewati");
    process.exit(0);
}

const halaman = new Set(["/", "/layanan", "/produk", "/barber", "/galeri", "/katalog"]);
for (const daftar of ["/layanan", "/produk"]) {
    const t = await html(daftar);
    for (const m of t.matchAll(/href="(\/(?:layanan|produk)\/\d+)"/g)) halaman.add(m[1]);
}

const gambar = new Set();
let gagalHalaman = 0;
await jalankanBerbatas(halaman, async (p) => {
    const t = await html(p);
    if (!t) gagalHalaman++;
    for (const g of gambarDari(t)) gambar.add(g);
});

let gagalGambar = 0;
await jalankanBerbatas(gambar, async (g) => {
    try {
        const r = await fetch(BASE + g, { signal: AbortSignal.timeout(30000) });
        await r.arrayBuffer();
        if (!r.ok) gagalGambar++;
    } catch {
        gagalGambar++;
    }
});

console.log(`panaskan: ${halaman.size} halaman (${gagalHalaman} gagal), ${gambar.size} gambar (${gagalGambar} gagal)`);
