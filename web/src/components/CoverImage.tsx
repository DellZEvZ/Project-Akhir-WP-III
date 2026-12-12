import Image from "next/image";

type Props = {
    src: string | null;
    alt: string;
    height: number;
    fit?: "cover" | "contain";
    sizes?: string;
    priority?: boolean;
    fallbackIcon?: string; // kelas bootstrap-icons bila tidak ada gambar
};

// Gambar dengan tinggi tetap. next/image mengecilkan dan mengubah ke WebP/AVIF sesuai ukuran layar.
export default function CoverImage({
    src,
    alt,
    height,
    fit = "cover",
    sizes = "(max-width: 768px) 50vw, 33vw",
    priority,
    fallbackIcon,
}: Props) {
    if (!src) {
        return (
            <div className="d-flex align-items-center justify-content-center bg-dark-bf" style={{ height }}>
                <i
                    className={`bi ${fallbackIcon ?? "bi-image"} text-gold`}
                    style={{ fontSize: Math.min(70, height / 3.5) }}
                />
            </div>
        );
    }
    return (
        <div style={{ position: "relative", height, background: fit === "contain" ? "#f2f1ef" : undefined }}>
            <Image
                src={src}
                alt={alt}
                fill
                sizes={sizes}
                priority={priority}
                loading={priority ? undefined : "lazy"}
                style={{ objectFit: fit }}
            />
        </div>
    );
}
