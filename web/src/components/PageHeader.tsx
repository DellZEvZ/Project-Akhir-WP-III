import Image from "next/image";

// Foto header adalah elemen terbesar di layar, jadi diprioritaskan (priority) dan dikecilkan sesuai layar.
export default function PageHeader({ judul, sub, gambar }: { judul: string; sub: string; gambar: string }) {
    return (
        <div className="page-header">
            <Image
                src={`/image/Assets/${gambar}`}
                alt=""
                fill
                priority
                sizes="100vw"
                quality={60}
                style={{ objectFit: "cover", zIndex: 0 }}
            />
            <div className="container">
                <h2 className="font-head mb-0">{judul}</h2>
                <p className="mb-0 text-gold small">{sub}</p>
            </div>
        </div>
    );
}
