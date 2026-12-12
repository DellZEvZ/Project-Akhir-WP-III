export const rupiah = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");

export const potong = (s: string | null | undefined, n: number) =>
    !s ? "" : s.length > n ? s.slice(0, n).trimEnd() + "..." : s;

export const labelTipe = (t: string | null) =>
    (({ haircut: "Haircut", hairstyle: "Hairstyle", beard: "Beard" }) as Record<string, string>)[t ?? ""] ?? t ?? "";

/** Tanggal hari ini di zona waktu Jakarta (YYYY-MM-DD), terlepas dari zona waktu server. */
export const hariIniWib = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
