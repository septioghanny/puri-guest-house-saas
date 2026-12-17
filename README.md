# 🏨 Puri Guest House SaaS — Property Management System (Micro-ERP & CRM)

Sistem manajemen operasional **Puri Guest House** berbasis web (Bahasa Indonesia) yang dirancang untuk membantu resepsionis dan pemilik properti mengelola jadwal kamar, pencatatan pembayaran bertahap (DP & Pelunasan), gerbang verifikasi check-in, penagihan WhatsApp 1-klik, dan housekeeping secara rapi tanpa risiko double booking.

---

## 🎯 Masalah Operasional yang Diselesaikan

1. **Double Booking Kamar:**
   Kalender visual horizontal (**Tape Chart 14 Hari**) dilengkapi validasi anti-double booking ketat baik di antarmuka maupun di API server (`newCheckIn < existingCheckOut && newCheckOut > existingCheckIn`). Sistem otomatis memblokir jadwal yang bentrok.
2. **Tamu Check-In dengan Sisa Tagihan (Baru DP / Belum Bayar):**
   Setiap kali resepsionis menekan **"Proses Check-In"**, sistem memeriksa `remainingBalance`. Jika masih ada sisa tagihan, muncul **Peringatan Merah (Check-In Payment Gate)** yang mengarahkan untuk mencatat pelunasan terlebih dahulu, atau mewajibkan pencatatan **Alasan Khusus Override** untuk audit pemilik.
3. **Pencatatan DP & Pelunasan Tersebar di Chat:**
   Buku kas per reservasi (`/reservations/[id]`) dan halaman rekonsiliasi terpusat (`/payments`) memudahkan pemilik mencocokkan transfer masuk (DP, Pelunasan, Deposit) + bukti transfer dengan mutasi m-Banking.
4. **Penagihan Manual yang Lambat:**
   Tombol **Kirim WA 1-Klik** otomatis menyusun pesan Bahasa Indonesia yang sopan dan lengkap berisi nama tamu, kamar, tanggal check-in/out, total tagihan, DP masuk, dan sisa tagihan (atau status **LUNAS**) tanpa perlu biaya WhatsApp API berbayar.
5. **Kamar Kotor Terlewat Dibersihkan:**
   Setiap proses **Check-Out** otomatis mengubah status kamar menjadi **`DIRTY` (Kotor)** di modul Housekeeping (`/housekeeping`), disertai peringatan lembut jika resepsionis mencoba check-in tamu ke kamar yang masih kotor.

---

## 🧩 Modul Utama Aplikasi

| Modul | Rute | Fungsi Utama |
| --- | --- | --- |
| **1. Daily Front Desk Dashboard** | `/` | 4 KPI harian (Check-In Hari Ini, Check-Out Hari Ini, Kamar Tersedia, Total Sisa Piutang) + Agenda Hari Ini dengan tombol cepat **Proses Check-In**, **Proses Check-Out**, dan **Kirim WA**. |
| **2. Visual Reservation Calendar** | `/calendar` | Matriks horizontal 14 hari (**Tape Chart**) berkode warna (Amber: Booked/DP, Hijau: Lunas, Biru: Checked-In, Abu-abu: Checked-Out) + form **Buat Reservasi Baru** dengan validasi anti-double booking ketat. |
| **3. Billing, DP Ledger & Payment Gate** | `/reservations/[id]` & `/payments` | Ringkasan keuangan reservasi, tombol cepat **Bayar DP 50%** & **Lunasi Sisa**, upload bukti transfer, gerbang peringatan merah saat Check-In, serta halaman rekonsiliasi mutasi terpusat. |
| **4. CRM Direktori Tamu & WA 1-Klik** | `/guests` | Pencarian profil tamu, jumlah menginap, total belanja, catatan preferensi, riwayat reservasi, dan tombol WhatsApp 1-klik. |
| **5. Lightweight Housekeeping** | `/housekeeping` | Kartu status hunian (`Kosong`/`Terisi`) dan kebersihan (`READY`/`CLEANING`/`DIRTY`), trigger otomatis `DIRTY` saat Check-Out, dan update status 1-ketuk. |
| **6. Supply Chain Management (SCM)** | `/scm` | Inventori stok barang operasional (amenities, linen, F&B, kebersihan) dengan peringatan stok minimum, direktori supplier, dan pesanan pembelian (Purchase Order) — PO diterima otomatis menambah stok. |
| **7. Customer Relationship Management (CRM)** | `/crm` | Tier loyalitas tamu (GOLD/SILVER/REGULER/BARU) dari riwayat menginap, feedback kepuasan per aspek (Kebersihan, Pelayanan, Kenyamanan, Nilai Harga), serta interaksi & follow-up WhatsApp 1-klik. |
| **8. Dashboard Integrasi ERP-SCM-CRM** | `/integrasi` | Ringkasan gabungan tiga sistem dengan **angka lintas-modul nyata** (ERP→CRM piutang follow-up, ERP→SCM konsumsi kamar dirty, CRM→ERP tamu GOLD, SCM→ERP nilai PO) dan peta masalah mitra bisnis → solusi. |

---

## 🔗 Integrasi ERP + SCM + CRM (Satu Database, Satu Alur Bisnis)

Produk SaaS ini memenuhi kebutuhan **membangun produk SaaS berbasis website yang mengintegrasikan ERP, SCM, dan CRM untuk menyelesaikan masalah nyata mitra bisnis (Puri Guest House)**:

| Sistem | Peran di Puri Guest House | Modul |
| --- | --- | --- |
| **ERP** (Enterprise Resource Planning) | Operasional harian properti: reservasi, kalender kamar, kas & piutang (DP/pelunasan), housekeeping | `/`, `/calendar`, `/payments`, `/reservations/[id]`, `/housekeeping` |
| **SCM** (Supply Chain Management) | Rantai pasok barang: stok amenities & linen, supplier, pengadaan (PO) | `/scm` |
| **CRM** (Customer Relationship Management) | Relasi jangka panjang tamu: loyalty, kepuasan (feedback), komplain & follow-up WA | `/crm`, `/guests` |

Contoh otomasi lintas sistem (data nyata, bukan ilustrasi):
1. **SCM → ERP:** Pesanan pembelian ditandai *DITERIMA* → stok barang di gudang otomatis bertambah (`prisma.$transaction`).
2. **ERP → SCM:** Check-out tamu → kamar `DIRTY` → kebutuhan amenities/kebersihan terpantau dari stok kritis.
3. **ERP → CRM:** Tamu menginap dengan sisa tagihan → muncul sebagai kandidat follow-up pelunasan WhatsApp.
4. **CRM → ERP:** Riwayat reservasi selesai dihitung menjadi tier loyalitas — tamu **GOLD** dengan reservasi mendatang diprioritaskan.
5. **Dashboard `/integrasi`** menggabungkan semuanya dalam satu endpoint `/api/erp/integrasi`.

### 🎨 Gaya Visual & Logo
- **Palet warna bergaya [Hostelworld](https://www.hostelworld.com/)** — diambil langsung dari token design system resmi Hostelworld (`--wds-color-*`): *Ink* `#121417`, *Orange* `#f25621` (warna aksi utama), *Blue* `#2767e7`, *Green* `#26a159`, *Red* `#d11a3b`, *Sunset* `#f6a90e`.
- **Logo resmi Puri Guest House** (ikon rumah + daun hijau) terpasang pada sidebar desktop, header mobile, dan favicon — termasuk varian putih untuk latar gelap (`/public/logo-icon-white.png`, `/logo-full.png`, `/logo-icon.png`).

---

## 🛠️ Stack Teknologi

- **Framework:** Next.js (App Router) + TypeScript
- **Styling:** Tailwind CSS (Mobile-first, sidebar desktop + bottom bar mobile)
- **Database & ORM:** SQLite + Prisma ORM *(zero-friction setup lokal, mudah dipindah ke PostgreSQL)*
- **Date Utilities:** `date-fns` (lokal Bahasa Indonesia `id`)
- **Icons:** Lucide React

---

## 🚀 Cara Instalasi & Menjalankan di Komputer Lokal (Untuk Tim)

Pastikan komputer Anda sudah terpasang **Node.js (v18+ / LTS)** dan **Git**.

### 1. Clone Repositori
```bash
git clone https://github.com/septioghanny/puri-guest-house-saas.git
cd puri-guest-house-saas
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Siapkan File Environment (`.env`)
Salin `.env.example` menjadi `.env`:
- **Windows (PowerShell):**
  ```powershell
  Copy-Item .env.example .env
  ```
- **macOS / Linux:**
  ```bash
  cp .env.example .env
  ```

### 4. Migrasi Database & Isi Data Awal (Seed Dinamis)
```bash
npx prisma generate
npx prisma migrate dev --name init
npm run db:seed
```
Seed otomatis membuat data yang **selalu menyesuaikan tanggal hari ini**:
- **6 Kamar:** Kamar 101 & 102 (`Standard` Rp250.000/mlm), Kamar 201 & 202 (`Deluxe` Rp350.000/mlm), Kamar 301 & 302 (`Family` Rp500.000/mlm).
- **7 Profil Tamu Indonesia** lengkap dengan nomor WhatsApp & preferensi.
- **6 Reservasi Contoh:** termasuk tamu check-in hari ini (Baru DP 50% & Lunas), tamu check-out hari ini, tamu sedang menginap, dan booking 2–3 hari mendatang.
- **Data SCM:** 4 supplier, 5 barang (2 di antaranya **stok kritis**), dan 2 Purchase Order (1 `DIPESAN`, 1 `DITERIMA`).
- **Data CRM:** 3 feedback tamu per aspek dan 3 interaksi (follow-up pelunasan, promo weekend, apresiasi).

### 5. Jalankan Aplikasi
```bash
npm run dev
```
Buka browser di **http://localhost:3001**

---

## 🧪 Panduan Skenario Demo

1. **Tes Gerbang Peringatan Merah saat Check-In (Payment Gate):**
   - Buka **Dashboard Harian (`/`)** → tab **Check-In Hari Ini**.
   - Pada reservasi **Budi Santoso — Kamar 101** (status `BARU DP - Kurang Rp250.000`), klik **"Proses Check-In"**.
   - Akan muncul **Modal Peringatan Merah** bertuliskan sisa tagihan Rp250.000.
   - Coba klik **"Catat Pelunasan Sekarang"** → klik tombol cepat **"Lunasi Sisa"** → simpan pembayaran → sekarang status berubah jadi **LUNAS** dan Check-In bisa diproses mulus!
   - *(Atau uji opsi kedua: klik **"Tetap Check-In (Catat Alasan Khusus)"**, isi alasan audit, dan lihat catatan audit tersimpan di halaman detail reservasi).*

2. **Tes Anti-Double Booking di Kalender:**
   - Buka **Kalender Kamar (`/calendar`)**, klik **"Buat Reservasi Baru"**.
   - Pilih **Kamar 101** pada rentang tanggal yang bertabrakan dengan jadwal **Budi Santoso** (hari ini s/d lusa).
   - Sistem langsung memunculkan kotak peringatan merah **JADWAL KAMAR BENTROK** dan mencegah penyimpanan ganda (divalidasi juga di sisi server dengan HTTP `409 Conflict`).

3. **Tes Check-Out Otomatis → Housekeeping `DIRTY`:**
   - Di **Dashboard Harian (`/`)** → tab **Check-Out Hari Ini**, klik **"Proses Check-Out"** pada tamu **Andi Pratama (Kamar 102)**.
   - Buka halaman **Housekeeping (`/housekeeping`)** → **Kamar 102** otomatis berubah menjadi **KOTOR (DIRTY)**.
   - Klik **"Mulai Bersihkan"** lalu **"Tandai Siap Pakai / Ready"** untuk menyiapkannya kembali.

4. **Tes Kirim Tagihan WhatsApp 1-Klik:**
   - Klik tombol **"Kirim WA"** di Dashboard, Detail Reservasi, Pembayaran, atau Direktori Tamu.
   - Browser akan membuka tab `wa.me` berisi pesan rincian reservasi, DP masuk, dan sisa tagihan dalam Bahasa Indonesia yang rapi dan siap kirim.

5. **Tes Modul SCM — Stok Kritis & Purchase Order:**
   - Buka **Supply Chain (`/scm`)** → tab **Stok Barang**: *Handuk Putih Premium* dan *Pembersih Lantai* ditandai **merah** karena stok ≤ minimum.
   - Klik **"Pesan"** pada barang kritis → form PO terbuka dengan barang terpilih → pilih supplier & jumlah → **Buat Pesanan**.
   - Di tab **Pesanan Pembelian**, klik **"Terima (Stok +)"** → stok barang otomatis bertambah (integrasi SCM → ERP).

6. **Tes Modul CRM — Loyalitas, Feedback & Follow-Up:**
   - Buka **CRM Tamu (`/crm`)** → tab **Loyalitas Tamu**: tier GOLD/SILVER/REGULER/BARU dihitung dari riwayat menginap.
   - Tab **Feedback**: catat penilaian tamu setelah check-out (rating 1–5 per aspek) dan lihat rata-rata per aspek.
   - Tab **Interaksi**: klik **"Kirim WA"** pada follow-up pelunasan Budi Santoso, lalu **"Tandai Selesai"** setelah dihubungi.

7. **Tes Dashboard Integrasi ERP-SCM-CRM:**
   - Buka **Integrasi (`/integrasi`)** → lihat tiga pilar ERP/SCM/CRM dengan angka database live, empat alur integrasi (ERP→CRM, ERP→SCM, CRM→ERP, SCM→ERP), serta tabel **Masalah Nyata Mitra Bisnis → Solusi**.
