# 🏡 Puri Guest House Semarang — SaaS ERP + CRM (2 Unit Full House)

Sistem manajemen operasional **Puri Guest House Semarang** (*Sukorejo, Gunungpati, Kota Semarang*) berbasis web untuk model bisnis **Sewa 1 Rumah Penuh (Full House) per Malam** pada 2 cabang utama:

1. **Puri Guest House 1 (`PGH-1`)** — Rumah 2 Lantai Full House • Rp600.000/malam • Hingga 8–10 tamu *(Perum Taman Puri Sartika Blok G No. 1A, Sukorejo, Gunungpati, Semarang)*
2. **Puri Guest House 2 (`PGH-2`)** — Rumah Minimalis Modern Full House • Rp550.000/malam • Hingga 6–8 tamu *(Cabang 2 • Area Sukorejo, Gunungpati, Semarang)*

- **Live Demo Website (Cloudflare Workers):** https://puri-guest-house-saas.puri-guest-house.workers.dev
- **WA Admin:** `0878-4684-8372`
- **Instagram:** `@puri.guesthouse.id`

---

## 👥 Anggota Kelompok

| No | Nama Lengkap | NIM |
| --- | --- | --- |
| 1 | **Septio Ghanny Athaya Syukur** | `12010225140109` |
| 2 | **Raul Zidan Akmal Kafi Prasetio** | `12010225130032` |

---

## 🧩 Modul Utama (SaaS ERP + CRM)

| Tab Navigasi | Rute | Fungsi Utama |
| --- | --- | --- |
| **Depan** | `/` | Status 2 Cabang Hari Ini dengan foto asli properti, KPI Harian, dan Agenda Check-In / Check-Out + kirim WA 1-klik. |
| **Kalender** | `/calendar` | Tape Chart 14 hari dengan thumbnail foto tiap cabang, filter `Semua Cabang (2)` / `Puri Guest House 1` / `Puri Guest House 2`, dan validasi ketat anti-double booking per cabang. |
| **Bayar** | `/payments` & `/reservations/[id]` | Buku kas DP & pelunasan, upload bukti transfer (base64 cloud-safe), gerbang peringatan merah Check-In jika belum lunas, cetak nota, salin teks WA, dan Export CSV 1-klik. |
| **Tamu (CRM)** | `/crm` | Direktori tamu terpadu, tier loyalitas & repeat order, feedback kepuasan per aspek, dan follow-up WhatsApp 1-klik — sinkron 100% dari data ERP. |
| **Unit** | `/unit` | Showcase 2 cabang dengan foto asli, alamat, fasilitas, edit tarif per malam & info cabang langsung, serta status kebersihan (`READY`, `CLEANING`, `DIRTY`). |
| **ERP** | `/integrasi` | Ringkasan real-time integrasi **ERP Operasional** + **CRM Tamu** yang membaca langsung tabel Prisma yang sama. |

---

## 🚀 Cara Menjalankan Projek Secara Lokal

Pastikan **Node.js (LTS)** dan **Git** sudah terpasang.

```bash
git clone https://github.com/septioghanny/puri-guest-house-saas.git
cd puri-guest-house-saas
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate dev --name init_two_full_house_units
npm run db:seed
npm run dev
```

Buka browser di **http://localhost:3000**.

---

## ☁️ Panduan Deployment ke Cloudflare Workers (`*.workers.dev`) + Cloudflare D1

Project ini sudah dikonfigurasi penuh untuk **Cloudflare Workers** menggunakan `@opennextjs/cloudflare`, `wrangler`, dan `@prisma/adapter-d1` (`wrangler.jsonc`, `open-next.config.ts`, `d1/schema.sql`, `d1/seed.sql`).

### Opsi A — Deploy via CLI (`wrangler`)
1. Login ke akun Cloudflare:
   ```bash
   npx wrangler login
   ```
2. Buat database Cloudflare D1 bernama `puri-guest-house-db`:
   ```bash
   npx wrangler d1 create puri-guest-house-db
   ```
   Salin `database_id` yang muncul, lalu tempelkan ke field `"database_id"` pada `wrangler.jsonc`.
3. Jalankan migrasi tabel & isi data demo ke remote D1:
   ```bash
   npm run d1:migrate:remote
   npm run d1:seed:remote
   ```
4. Build & deploy ke Cloudflare Workers:
   ```bash
   npm run deploy:cf
   ```
   Setelah selesai, URL live akan muncul dengan format `https://puri-guest-house-saas.<subdomain>.workers.dev`.

### Opsi B — Deploy Otomatis via Cloudflare Dashboard (Git Integration)
1. Buka **Cloudflare Dashboard → Workers & Pages → Create → Import a repository** dan pilih repositori `septioghanny/puri-guest-house-saas`.
2. Atur konfigurasi build:
   - **Build command:** `npm run build:cf`
   - **Deploy command:** `npx wrangler deploy`
3. Buat D1 database `puri-guest-house-db` di menu **Storage & Databases → D1 SQL Database**, bind dengan nama variabel **`DB`**, dan jalankan isi file `d1/schema.sql` diikuti `d1/seed.sql` melalui tab **Console** (atau via CLI `npm run d1:migrate:remote && npm run d1:seed:remote`).
