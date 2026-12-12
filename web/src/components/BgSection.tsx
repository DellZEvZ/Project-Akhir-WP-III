import Image from "next/image";

// Section dengan foto latar. Foto dimuat malas (native lazy) dan dikecilkan oleh next/image sesuai lebar layar.
export default function BgSection({
    src,
    className = "",
    children,
}: {
    src: string;
    className?: string;
    children: React.ReactNode;
}) {
    return (
        <section className={`section-bg ${className}`}>
            <Image
                src={src}
                alt=""
                fill
                sizes="100vw"
                quality={60}
                loading="lazy"
                style={{ objectFit: "cover", zIndex: 0 }}
            />
            {children}
        </section>
    );
}
