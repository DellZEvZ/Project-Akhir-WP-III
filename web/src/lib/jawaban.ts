import "server-only";
import { NextResponse } from "next/server";
import { ApiError } from "./api";

const TANPA_SIMPAN = { "Cache-Control": "no-store" };

export const ok = (data: unknown) => NextResponse.json({ data }, { headers: TANPA_SIMPAN });

export const galat = (pesan: string, status: number) =>
    NextResponse.json({ message: pesan }, { status, headers: TANPA_SIMPAN });

/** Teruskan galat Laravel apa adanya (status dan pesan), selain galat tak terduga. */
export function dariGalat(e: unknown) {
    if (e instanceof ApiError) return galat(e.message, e.status === 0 ? 503 : e.status);
    throw e;
}
