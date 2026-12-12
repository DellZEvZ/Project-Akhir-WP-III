// Alamat situs seperti dilihat pengunjung. Di balik Cloudflare/proxy/Docker, `req.url` dari server bisa
// berisi 0.0.0.0, jadi alamat dibentuk dari header Host/X-Forwarded-* yang dipasang proxy.
export function asalPermintaan(req: Request): string {
    const h = req.headers;
    const host = h.get("x-forwarded-host") ?? h.get("host") ?? new URL(req.url).host;
    const proto = h.get("x-forwarded-proto")?.split(",")[0]?.trim() ?? new URL(req.url).protocol.replace(":", "");
    return `${proto}://${host}`;
}
