import Link from "next/link";
import { keluar } from "@/app/actions";
import { ambilNama, ambilToken } from "@/lib/session";

export function TombolLogin() {
    return (
        <Link className="btn btn-gold btn-sm mt-1" href="/login">
            <i className="bi bi-box-arrow-in-right" /> Login
        </Link>
    );
}

// Dibaca dari cookie saja (tanpa memanggil server), jadi navbar tidak menambah waktu tunggu.
export default async function NavAuth() {
    if (!(await ambilToken())) return <TombolLogin />;
    const nama = (await ambilNama()) ?? "Akun";
    return (
        <div className="d-flex align-items-center gap-2 mt-1">
            <Link className="nav-link p-0" href="/akun">
                <i className="bi bi-person-circle" /> {nama.length > 12 ? nama.slice(0, 12) + "…" : nama}
            </Link>
            <form action={keluar}>
                <button className="btn btn-outline-light btn-sm" title="Keluar" aria-label="Keluar">
                    <i className="bi bi-box-arrow-right" />
                </button>
            </form>
        </div>
    );
}
