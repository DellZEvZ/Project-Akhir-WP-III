import Link from "next/link";

type Props = { page: number; last: number; path: string; query?: Record<string, string | undefined> };

export default function Pagination({ page, last, path, query = {} }: Props) {
    if (last <= 1) return null;
    const href = (p: number) => {
        const qs = new URLSearchParams();
        for (const [k, v] of Object.entries(query)) if (v) qs.set(k, v);
        if (p > 1) qs.set("page", String(p));
        const s = qs.toString();
        return s ? `${path}?${s}` : path;
    };
    const nomor = Array.from({ length: last }, (_, i) => i + 1);
    return (
        <nav className="mt-4 d-flex justify-content-center" aria-label="Halaman">
            <ul className="pagination">
                <li className={`page-item${page <= 1 ? " disabled" : ""}`}>
                    <Link className="page-link" href={href(page - 1)}>
                        &laquo;
                    </Link>
                </li>
                {nomor.map((n) => (
                    <li key={n} className={`page-item${n === page ? " active" : ""}`}>
                        <Link className="page-link" href={href(n)}>
                            {n}
                        </Link>
                    </li>
                ))}
                <li className={`page-item${page >= last ? " disabled" : ""}`}>
                    <Link className="page-link" href={href(page + 1)}>
                        &raquo;
                    </Link>
                </li>
            </ul>
        </nav>
    );
}
