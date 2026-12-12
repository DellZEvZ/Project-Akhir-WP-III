import Image from "next/image";
import type { Kanal } from "@/lib/pembayaran";

// Logo bank/e-wallet; bila gambar gagal dimuat, singkatan berwarna di belakangnya tetap terbaca.
export default function LogoKanal({ k, besar }: { k: Kanal; besar?: boolean }) {
    return (
        <span className={`pay-logo logo-${k.slug}`} style={besar ? { height: 40, width: 80, fontSize: 14 } : undefined}>
            {k.nama.slice(0, 4).toUpperCase()}
            <Image src={`/image/icon/${k.slug}.png`} alt={k.nama} fill sizes="80px" />
        </span>
    );
}
