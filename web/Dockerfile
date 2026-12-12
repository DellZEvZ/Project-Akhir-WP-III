# syntax=docker/dockerfile:1
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# Saat build, halaman yang membaca API butuh alamat Laravel. Dioper lewat --build-arg.
ARG API_BASE_URL=http://localhost:8000/api
ENV API_BASE_URL=$API_BASE_URL
# ID klien Google bersifat publik (tertanam di JavaScript peramban saat build). Kosong = tombol Google tidak tampil.
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID=
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID
RUN npm run build

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
RUN addgroup -S app && adduser -S app -G app
COPY --from=build --chown=app:app /app/.next/standalone ./
COPY --from=build --chown=app:app /app/.next/static ./.next/static
COPY --from=build --chown=app:app /app/public ./public
COPY --from=build --chown=app:app /app/scripts ./scripts
USER app
EXPOSE 3000
# Pemanasan cache gambar berjalan di latar belakang; server tetap melayani sejak detik pertama.
CMD ["sh", "-c", "node scripts/panaskan.mjs & exec node server.js"]
