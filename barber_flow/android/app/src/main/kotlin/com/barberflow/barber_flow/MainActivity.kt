package com.barberflow.barber_flow

import io.flutter.embedding.android.FlutterActivity

class MainActivity : FlutterActivity() {
    // Tombol kembali di halaman paling dasar: pindahkan aplikasi ke latar belakang, jangan ditutup,
    // agar sesi login di memori tidak hilang. Logout otomatis hanya terjadi bila aplikasi dipaksa
    // berhenti atau digeser dari daftar aplikasi terbaru.
    override fun popSystemNavigator(): Boolean {
        moveTaskToBack(true)
        return true
    }
}
