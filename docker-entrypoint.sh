#!/bin/sh
set -e

# Entrypoint ini berjalan setiap kali container start (bukan saat image build),
# di titik ini .env / environment variables produksi sudah ter-inject oleh
# platform deploy, sehingga aman menjalankan command yang butuh APP_KEY & config.

# ---- Percepat DNS ----
# DNS bawaan Docker (127.0.0.11) di server ini menjawab sangat lambat: SETIAP penerjemahan nama host menunggu
# ~4 detik (hasil diagnostik 2026-12-12), sehingga tiap koneksi baru ke database/Google/RajaOngkir kena 4 detik.
# Solusi: terjemahkan host yang dipakai sekali (paralel), simpan di /etc/hosts, dan segarkan berkala.
# Gagal tidak masalah: tanpa pin, perilakunya sama seperti sebelumnya.
pin_dns() {
    command -v getent >/dev/null 2>&1 || return 0
    SITUS_HOST=$(echo "${NEXT_SITE_URL:-https://barbershop.seretia.link}" | sed -E 's#^https?://##; s#/.*$##')
    DAFTAR="${DB_HOST:-} oauth2.googleapis.com www.googleapis.com accounts.google.com rajaongkir.komerce.id ${SITUS_HOST} ${PIN_DNS_EXTRA:-}"
    TMP=$(mktemp -d) || return 0
    PIDS=""
    for h in $DAFTAR; do
        case "$h" in ""|*[!A-Za-z0-9.-]*) continue ;; esac
        ( ip=$(getent ahostsv4 "$h" 2>/dev/null | awk 'NR==1{print $1}'); [ -n "$ip" ] && echo "$ip $h #bf-pin" > "$TMP/$h" ) &
        PIDS="$PIDS $!"
    done
    wait $PIDS 2>/dev/null || true
    if ls "$TMP"/* >/dev/null 2>&1; then
        { grep -v '#bf-pin$' /etc/hosts; cat "$TMP"/*; } > "$TMP.baru" 2>/dev/null \
            && cat "$TMP.baru" > /etc/hosts 2>/dev/null || true
    fi
    rm -rf "$TMP" "$TMP.baru"
}

cd /var/www/html

pin_dns
( while true; do sleep 300; pin_dns; done ) > /dev/null 2>&1 &

# Pastikan direktori runtime storage ada SEBELUM command apa pun yang meng-compile
# view / meng-cache config. Subfolder framework di-exclude oleh .dockerignore
# (tidak ikut ke image) dan volume storage yang kosong bisa menutupinya, sehingga
# Blade gagal dengan "Please provide a valid cache path". Dibuat ulang di sini
# (entrypoint berjalan setelah volume ter-mount) agar selalu tersedia & writable.
mkdir -p \
    storage/framework/views \
    storage/framework/cache/data \
    storage/framework/sessions \
    storage/logs \
    bootstrap/cache
chown -R www-data:www-data storage bootstrap/cache

# Pastikan APP_KEY tersedia, baik lewat environment variable container
# maupun lewat file .env (kalau platform deploy memakai cara itu).
# Kalau dua-duanya kosong, generate satu secara otomatis supaya container
# tidak crash -- tapi sebaiknya tetap set APP_KEY secara eksplisit di
# environment variable platform deploy agar konsisten antar restart/scaling.
if [ -z "$APP_KEY" ]; then
    if [ -f .env ] && grep -q "^APP_KEY=.\+" .env; then
        : # APP_KEY sudah ada di file .env, tidak perlu generate
    else
        echo "APP_KEY belum diset, generate otomatis..."
        php artisan key:generate --force
    fi
fi

# Buat symlink public/storage -> storage/app/public agar file yang diunggah
# (gambar barber/layanan/produk/galeri) dapat diakses lewat URL /storage/*.
# Idempoten: hanya dibuat jika symlink belum ada, supaya aman di-restart.
if [ ! -L public/storage ]; then
    php artisan storage:link
fi

# Daftarkan ulang package discovery & optimisasi autoloader dengan konteks
# environment yang sudah lengkap (ini yang gagal kalau dijalankan saat build).
composer dump-autoload --optimize --no-interaction

# Next.js (situs pelanggan baru) berjalan di kontainer ini bila ikut di image. Rahasia revalidasi dibuat
# otomatis tiap start dan dibagikan ke Laravel (sebelum config:cache) dan ke Next; tidak perlu diatur manual.
NEXT_DIR=/opt/next
if [ -f "$NEXT_DIR/server.js" ]; then
    : "${NEXT_REVALIDATE_SECRET:=$(head -c 24 /dev/urandom | od -An -tx1 | tr -d ' \n')}"
    export NEXT_REVALIDATE_SECRET
    export NEXT_REVALIDATE_URL="${NEXT_REVALIDATE_URL:-http://127.0.0.1:3000/api/revalidate}"
fi

# Cache config, route, dan view untuk performa produksi.
php artisan config:cache
php artisan route:cache
php artisan view:cache

# Tunggu database siap sebelum migrate (maksimal ~30 detik).
# Berguna untuk orkestrasi (docker-compose/K8s) di mana container app bisa
# start lebih cepat daripada container/service database-nya.
echo "Menunggu koneksi database..."
DB_READY=0
for i in $(seq 1 15); do
    if php -r '$dsn="mysql:host=".getenv("DB_HOST").";port=".(getenv("DB_PORT")?:"3306").";dbname=".getenv("DB_DATABASE"); new PDO($dsn, getenv("DB_USERNAME"), getenv("DB_PASSWORD"));' > /dev/null 2>&1; then
        DB_READY=1
        break
    fi
    echo "Database belum siap, mencoba lagi ($i/15)..."
    sleep 2
done

if [ "$DB_READY" -eq 1 ]; then
    echo "Database siap, menjalankan migration..."
    php artisan migrate --force

    # Panaskan cache halaman/API publik di latar belakang (sebagai www-data supaya berkas cache
    # bisa ditulis ulang oleh Apache). Pengunjung pertama jadi tidak menunggu database (4-6 detik).
    # Gagal tidak masalah: cache akan terisi saat ada pengunjung.
    ( su -s /bin/sh -c 'php artisan katalog:panaskan' www-data > /dev/null 2>&1 & )
else
    echo "PERINGATAN: Database tidak dapat dijangkau setelah 30 detik."
    echo "Migration dilewati. Aplikasi tetap dijalankan, jalankan migrate manual jika perlu."
fi

# Jalankan Next.js di latar belakang (127.0.0.1:3000, hanya dijangkau Apache). Diulang bila berhenti.
# Kegagalan Next tidak boleh menjatuhkan Laravel: Apache tetap jalan dan hanya mode percobaan yang terdampak.
if [ -f "$NEXT_DIR/server.js" ]; then
    SITUS="${NEXT_SITE_URL:-https://barbershop.seretia.link}"
    (
        cd "$NEXT_DIR"
        export NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=127.0.0.1 HOME="$NEXT_DIR"
        export API_BASE_URL=http://127.0.0.1/api IMAGE_BASE_URL="$SITUS"
        export REVALIDATE_SECRET="$NEXT_REVALIDATE_SECRET"
        export ALLOWED_ORIGINS="$(echo "$SITUS" | sed -E 's#^https?://##; s#/.*$##')"
        ( sleep 40; su -m -s /bin/sh www-data -c 'node scripts/panaskan.mjs' ) > /dev/null 2>&1 &
        while true; do
            su -m -s /bin/sh www-data -c 'exec node server.js' || true
            echo "Next.js berhenti, mulai ulang dalam 3 detik..."
            sleep 3
        done
    ) > /var/log/next.log 2>&1 &
    echo "Next.js dijalankan di latar belakang (log: /var/log/next.log)."
fi

# Lanjutkan ke command utama container (CMD di Dockerfile / docker-compose).
exec "$@"
