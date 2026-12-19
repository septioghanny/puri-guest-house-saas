# 🏡 Puri Guest House Semarang — SaaS ERP + CRM (2 Unit Full House)

Sistem manajemen operasional **Puri Guest House Semarang** (*Sukorejo, Gunungpati, Kota Semarang*) berbasis web untuk model bisnis **Sewa 1 Rumah Penuh (Full House) per Malam** pada 2 cabang utama:

1. **Puri Guest House 1 (`PGH-1`)** — Rumah 2 Lantai Full House • Rp600.000/malam • Hingga 8–10 tamu *(Perum Taman Puri Sartika Blok G No. 1A, Sukorejo, Gunungpati, Semarang)*
2. **Puri Guest House 2 (`PGH-2`)** — Rumah Minimalis Modern Full House • Rp550.000/malam • Hingga 6–8 tamu *(Cabang 2 • Area Sukorejo, Gunungpati, Semarang)*

- **WA Admin:** `0878-4684-8372`
- **Instagram:** `@puri.guesthouse.id`

---

## 🧩 Modul Utama (SaaS ERP + CRM)

| Tab Navigasi | Rute | Fungsi Utama |
| --- | --- | --- |
| **Depan** | `/` | Status 2 Cabang Hari Ini dengan foto asli properti, KPI Harian, dan Agenda Check-In / Check-Out + kirim WA 1-klik. |
| **Kalender** | `/calendar` | Tape Chart 14 hari dengan thumbnail foto tiap cabang, filter `Semua Cabang (2)` / `Puri Guest House 1` / `Puri Guest House 2`, dan validasi ketat anti-double booking per cabang. |
| **Bayar** | `/payments` & `/reservations/[id]` | Buku kas DP & pelunasan, upload bukti transfer, gerbang peringatan merah Check-In jika belum lunas, cetak nota, salin teks WA, dan Export CSV 1-klik. |
| **Tamu (CRM)** | `/crm` | Direktori tamu terpadu, tier loyalitas & repeat order, feedback kepuasan per aspek, dan follow-up WhatsApp 1-klik — sinkron 100% dari data ERP. |
| **Unit** | `/unit` | Showcase 2 cabang dengan foto asli, alamat, fasilitas, edit tarif per malam & info cabang langsung, serta status kebersihan (`READY`, `CLEANING`, `DIRTY`). |
| **ERP** | `/integrasi` | Ringkasan real-time integrasi **ERP Operasional** + **CRM Tamu** yang membaca langsung tabel Prisma yang sama. |

---

## 🚀 Cara Menjalankan di Komputer Lokal

```bash
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate dev --name init_two_full_house_units
npm run db:seed
npm run dev
```

Buka browser di **http://localhost:3000** (atau port pilihan Anda, mis. `npx next dev -p 3001`).
