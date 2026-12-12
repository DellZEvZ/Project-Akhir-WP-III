// Uji asap: halaman publik harus 200, alamat ngawur harus 404, revalidasi harus menolak tanpa rahasia.
// Pemakaian: node scripts/smoke.mjs [alamat]
const BASE = process.argv[2] ?? "http://127.0.0.1:3000";
let gagal = 0;
const cek = (nama, ok, info = "") => {
    console.log(`${ok ? "OK   " : "GAGAL"} ${nama} ${info}`);
    if (!ok) gagal++;
};

for (const [path, teks] of [
    ["/", "BARBER"],
    ["/layanan", "LAYANAN KAMI"],
    ["/produk", "PRODUK PERAWATAN"],
    ["/barber", "TIM BARBER"],
    ["/galeri", "GALERI"],
    ["/katalog", "KATALOG"],
]) {
    const r = await fetch(BASE + path);
    const t = await r.text();
    cek(path, r.status === 200 && t.includes(teks), `status ${r.status}`);
}

const l = await fetch(BASE + "/layanan");
const lt = await l.text();
const detail = lt.match(/href="(\/layanan\/\d+)"/)?.[1];
if (detail) {
    const r = await fetch(BASE + detail);
    cek(detail, r.status === 200, `status ${r.status}`);
}

// Keranjang terbuka untuk umum; checkout/pembayaran/struk tanpa sesi harus dialihkan ke login.
const k = await fetch(BASE + "/keranjang");
cek("/keranjang -> 200", k.status === 200, `status ${k.status}`);
for (const path of ["/checkout", "/pembayaran/1", "/struk/1"]) {
    const r = await fetch(BASE + path, { redirect: "manual" });
    cek(
        `${path} tanpa sesi -> login`,
        r.status >= 300 && r.status < 400 && (r.headers.get("location") ?? "").includes("/login"),
        `status ${r.status}`,
    );
}
const slot = await fetch(BASE + "/api/slot?tanggal=bukan-tanggal");
cek("/api/slot tanggal salah -> 422", slot.status === 422, `status ${slot.status}`);
const ongkir = await fetch(BASE + "/api/ongkir/cari?search=tegalsari");
cek("/api/ongkir/cari tanpa sesi -> 401", ongkir.status === 401, `status ${ongkir.status}`);

const nope = await fetch(BASE + "/halaman-tidak-ada");
cek("/halaman-tidak-ada -> 404", nope.status === 404, `status ${nope.status}`);

const rev = await fetch(BASE + "/api/revalidate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: '{"tags":["layanan"]}',
});
cek("/api/revalidate tanpa rahasia -> 401", rev.status === 401, `status ${rev.status}`);

const asing = await fetch(BASE + "/_next/image?url=https%3A%2F%2Fexample.com%2Fa.png&w=640&q=75");
cek("gambar dari host asing ditolak", asing.status === 400, `status ${asing.status}`);

console.log(gagal ? `\n${gagal} pemeriksaan gagal` : "\nSemua pemeriksaan lulus");
process.exit(gagal ? 1 : 0);
