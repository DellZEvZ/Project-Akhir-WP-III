"use client";

import { useActionState, useState } from "react";
import { daftar, login, type Keadaan } from "@/app/actions";
import Field from "./Field";
import GoogleButton from "./GoogleButton";
import Link from "next/link";

const AWAL: Keadaan = {};

export default function LoginForm({ next }: { next: string }) {
    const [tab, setTab] = useState<"login" | "daftar">("login");
    const [sLogin, aksiLogin, prosesLogin] = useActionState(login, AWAL);
    const [sDaftar, aksiDaftar, prosesDaftar] = useActionState(daftar, AWAL);

    return (
        <>
            <ul className="nav nav-pills nav-justified mb-3">
                <li className="nav-item">
                    <button
                        type="button"
                        className={`nav-link${tab === "login" ? " active" : ""}`}
                        onClick={() => setTab("login")}
                    >
                        Login
                    </button>
                </li>
                <li className="nav-item">
                    <button
                        type="button"
                        className={`nav-link${tab === "daftar" ? " active" : ""}`}
                        onClick={() => setTab("daftar")}
                    >
                        Daftar
                    </button>
                </li>
            </ul>

            <div className="card card-bf">
                <div className="card-body p-4">
                    {tab === "login" ? (
                        <form action={aksiLogin}>
                            <h4 className="font-head text-center mb-3">MASUK AKUN</h4>
                            {sLogin.galat && <div className="alert alert-danger py-2 small">{sLogin.galat}</div>}
                            <input type="hidden" name="next" value={next} />
                            <Field
                                label="Email"
                                name="email"
                                type="email"
                                icon="bi-envelope"
                                placeholder="email@contoh.com"
                                defaultValue={sLogin.nilai?.email}
                                galat={sLogin.kolom?.email}
                                autoComplete="email"
                            />
                            <Field
                                label="Password"
                                name="password"
                                type="password"
                                icon="bi-lock"
                                placeholder="••••••"
                                galat={sLogin.kolom?.password}
                                autoComplete="current-password"
                            />
                            <button type="submit" className="btn btn-gold w-100" disabled={prosesLogin}>
                                <i className="bi bi-box-arrow-in-right" /> {prosesLogin ? "Memproses..." : "Masuk"}
                            </button>
                            <div className="text-center mt-3 small">
                                <Link href="/lupa-password">Lupa password?</Link>
                            </div>
                        </form>
                    ) : (
                        <form action={aksiDaftar}>
                            <h4 className="font-head text-center mb-3">DAFTAR AKUN</h4>
                            {sDaftar.galat && <div className="alert alert-danger py-2 small">{sDaftar.galat}</div>}
                            <input type="hidden" name="next" value={next} />
                            <Field
                                label="Nama Lengkap"
                                name="nama"
                                icon="bi-person"
                                placeholder="Nama kamu"
                                defaultValue={sDaftar.nilai?.nama}
                                galat={sDaftar.kolom?.nama}
                                autoComplete="name"
                            />
                            <Field
                                label="Email"
                                name="email"
                                type="email"
                                icon="bi-envelope"
                                placeholder="email@contoh.com"
                                defaultValue={sDaftar.nilai?.email}
                                galat={sDaftar.kolom?.email}
                                autoComplete="email"
                            />
                            <Field
                                label="Password"
                                name="password"
                                type="password"
                                icon="bi-lock"
                                placeholder="Minimal 6 karakter"
                                galat={sDaftar.kolom?.password}
                                autoComplete="new-password"
                                minLength={6}
                            />
                            <Field
                                label="Konfirmasi Password"
                                name="password_confirmation"
                                type="password"
                                icon="bi-lock-fill"
                                placeholder="Ulangi password"
                                autoComplete="new-password"
                            />
                            <button type="submit" className="btn btn-gold w-100" disabled={prosesDaftar}>
                                <i className="bi bi-person-plus" /> {prosesDaftar ? "Memproses..." : "Daftar"}
                            </button>
                        </form>
                    )}
                    <GoogleButton next={next} />
                </div>
            </div>
        </>
    );
}
