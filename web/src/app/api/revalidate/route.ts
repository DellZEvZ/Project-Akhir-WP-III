import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";

const TAG_SAH = new Set(["layanan", "produk", "barber", "galeri"]);

function samaRahasia(a: string, b: string) {
    const x = Buffer.from(a),
        y = Buffer.from(b);
    return x.length === y.length && timingSafeEqual(x, y);
}

// Dipanggil Laravel saat admin mengubah data: POST /api/revalidate  { "tags": ["produk"] }
// dengan header Authorization: Bearer <REVALIDATE_SECRET>.
export async function POST(req: Request) {
    const rahasia = process.env.REVALIDATE_SECRET ?? "";
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer /i, "");
    if (!rahasia || !samaRahasia(token, rahasia)) {
        return Response.json({ ok: false }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as { tags?: unknown };
    const tags = Array.isArray(body.tags)
        ? body.tags.filter((t): t is string => typeof t === "string" && TAG_SAH.has(t))
        : [];
    if (!tags.length) return Response.json({ ok: false, message: "tags tidak valid" }, { status: 400 });

    // expire: 0 = data lama tidak pernah disajikan lagi; admin langsung melihat hasil.
    for (const t of tags) revalidateTag(t, { expire: 0 });
    return Response.json({ ok: true, tags });
}
