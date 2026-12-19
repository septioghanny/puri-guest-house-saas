-- ============================================================================
-- PURI GUEST HOUSE SEMARANG SAAS (ERP + CRM)
-- Cloudflare D1 Demo Seed Script (Dynamic dates relative to WIB today)
-- Jalankan:
--   npx wrangler d1 execute puri-guest-house-db --remote --file=./d1/seed.sql
-- ============================================================================

DELETE FROM "GuestFeedback";
DELETE FROM "GuestInteraction";
DELETE FROM "Payment";
DELETE FROM "Reservation";
DELETE FROM "Guest";
DELETE FROM "Room";

-- 1. Dua Unit Full House: Puri Guest House 1 & 2 Semarang
INSERT INTO "Room" (
  "id", "number", "name", "subtitle", "type", "address", "facilities",
  "capacityLabel", "imageUrl", "floor", "pricePerNight", "capacity",
  "housekeepingStatus", "lastCleanedAt", "notes", "createdAt", "updatedAt"
) VALUES
(
  'unit_pgh_1',
  'PGH-1',
  'Puri Guest House 1',
  'Rumah 2 Lantai • Full House',
  'Full House (2 Lantai)',
  'Perum Taman Puri Sartika Blok G No. 1A, Sukorejo, Gunungpati, Semarang',
  '1 Rumah Full (2 Lantai), 3 Kamar Tidur AC, Kamar Mandi Air Panas, Ruang Keluarga, Dapur Lengkap, Wi-Fi, Balkon Atas, Carport Luas',
  'Hingga 8–10 tamu',
  '/images/puri-guest-house-1.jpg',
  2,
  600000,
  10,
  'READY',
  datetime('now', '-1 day'),
  'Cocok untuk rombongan wisuda UNNES, keluarga besar, dan acara dinas.',
  datetime('now'),
  datetime('now')
),
(
  'unit_pgh_2',
  'PGH-2',
  'Puri Guest House 2',
  'Rumah Minimalis Modern • Full House',
  'Full House (Minimalis)',
  'Cabang 2 • Area Sukorejo, Gunungpati, Semarang',
  '1 Rumah Full, Kamar Tidur AC, Ruang Tamu Nyaman, Dapur & Peralatan Makan, Wi-Fi, Teras & Carport Luas Berpaving',
  'Hingga 6–8 tamu',
  '/images/puri-guest-house-2.jpg',
  1,
  550000,
  8,
  'READY',
  datetime('now', '-2 days'),
  'Akses 1 lantai nyaman untuk lansia & anak-anak, carport berpaving luas.',
  datetime('now'),
  datetime('now')
);

-- 2. Enam Profil Tamu Indonesia
INSERT INTO "Guest" (
  "id", "fullName", "phone", "idNumber", "email", "notes", "createdAt", "updatedAt"
) VALUES
('guest_budi',  'Budi Santoso', '081234567801', '3374011205880001', 'budi.santoso@example.com', 'Tamu langganan rombongan keluarga, sering sewa Puri Guest House 1.', datetime('now'), datetime('now')),
('guest_siti',  'Siti Rahma',   '081345678902', '3374025509920002', 'siti.rahma@example.com',   'Acara wisuda keluarga di Gunungpati, butuh extra bed & selimut.',    datetime('now'), datetime('now')),
('guest_andi',  'Andi Pratama', '085678901203', '3174031804900003', 'andi.pratama@example.com', 'Tim proyek & perjalanan dinas Semarang, butuh nota rapi via WA.',    datetime('now'), datetime('now')),
('guest_dewi',  'Dewi Lestari', '081987654304', '3304046103860004', 'dewi.lestari@example.com', 'Membawa orang tua & anak kecil, lebih suka rumah 1 lantai (PGH-2).', datetime('now'), datetime('now')),
('guest_rizky', 'Rizky Fauzan', '082112345605', '3271050911950005', 'rizky.fauzan@example.com', 'Rombongan liburan akhir pekan dari Jakarta, estimasi tiba 16.00.',   datetime('now'), datetime('now')),
('guest_nadia', 'Nadia Kusuma', '087765432106', '3374064407940006', 'nadia.kusuma@example.com', 'Sering booking mendadak lewat Instagram @puri.guesthouse.id.',       datetime('now'), datetime('now'));

-- 3. Tujuh Reservasi Non-Overlapping (dinamis relatif terhadap hari ini WIB)
INSERT INTO "Reservation" (
  "id", "bookingCode", "roomId", "guestId",
  "checkInDate", "checkOutDate", "nights", "pricePerNight",
  "totalAmount", "paidAmount", "remainingBalance",
  "paymentStatus", "stayStatus", "bookingSource", "notes",
  "checkedInAt", "checkedOutAt", "createdAt", "updatedAt"
) VALUES
-- PGH-1: Past completed stay (-5 s/d -3 hari, LUNAS)
(
  'resv_pgh1_001', 'PGH1-DEMO-001', 'unit_pgh_1', 'guest_budi',
  date('now', '+7 hours', '-5 days'), date('now', '+7 hours', '-3 days'), 2, 600000,
  1200000, 1200000, 0,
  'LUNAS', 'CHECKED_OUT', 'WhatsApp',
  'Sewa 1 rumah penuh untuk keluarga besar 8 orang. Selesai dengan baik.',
  datetime('now', '-5 days'), datetime('now', '-3 days'), datetime('now', '-7 days'), datetime('now', '-3 days')
),
-- PGH-1: Check-In Hari Ini (0 s/d +2 hari, BARU DP 50% -> siap uji Red Payment Gate)
(
  'resv_pgh1_002', 'PGH1-DEMO-002', 'unit_pgh_1', 'guest_budi',
  date('now', '+7 hours'), date('now', '+7 hours', '+2 days'), 2, 600000,
  1200000, 600000, 600000,
  'DP_MASUK', 'BOOKED', 'WhatsApp',
  'Repeat order keluarga Pak Budi. DP 50% sudah masuk, sisa Rp600.000 dilunasi saat check-in.',
  NULL, NULL, datetime('now', '-1 day'), datetime('now')
),
-- PGH-1: Upcoming +4 s/d +6 hari (LUNAS)
(
  'resv_pgh1_003', 'PGH1-DEMO-003', 'unit_pgh_1', 'guest_siti',
  date('now', '+7 hours', '+4 days'), date('now', '+7 hours', '+6 days'), 2, 600000,
  1200000, 1200000, 0,
  'LUNAS', 'BOOKED', 'WhatsApp',
  'Booking penuh 1 rumah 2 lantai untuk rombongan wisuda, sudah lunas.',
  NULL, NULL, datetime('now', '-1 day'), datetime('now')
),
-- PGH-2: Past completed stay (-10 s/d -8 hari, LUNAS)
(
  'resv_pgh2_000', 'PGH2-DEMO-000', 'unit_pgh_2', 'guest_andi',
  date('now', '+7 hours', '-10 days'), date('now', '+7 hours', '-8 days'), 2, 550000,
  1100000, 1100000, 0,
  'LUNAS', 'CHECKED_OUT', 'Telepon',
  'Kunjungan dinas pertama tim Pak Andi, sangat puas dengan carport luas.',
  datetime('now', '-10 days'), datetime('now', '-8 days'), datetime('now', '-11 days'), datetime('now', '-8 days')
),
-- PGH-2: Check-Out Hari Ini (-2 s/d 0 hari, CHECKED_IN & LUNAS -> siap uji Check-Out -> DIRTY)
(
  'resv_pgh2_001', 'PGH2-DEMO-001', 'unit_pgh_2', 'guest_andi',
  date('now', '+7 hours', '-2 days'), date('now', '+7 hours'), 2, 550000,
  1100000, 1100000, 0,
  'LUNAS', 'CHECKED_IN', 'WhatsApp',
  'Dijadwalkan serah kunci check-out maksimal pukul 12.00 WIB hari ini.',
  datetime('now', '-2 days'), NULL, datetime('now', '-3 days'), datetime('now')
),
-- PGH-2: Upcoming mulai besok (+1 s/d +3 hari, BELUM BAYAR -> siap uji WA & catat DP)
(
  'resv_pgh2_002', 'PGH2-DEMO-002', 'unit_pgh_2', 'guest_dewi',
  date('now', '+7 hours', '+1 day'), date('now', '+7 hours', '+3 days'), 2, 550000,
  1100000, 0, 1100000,
  'BELUM_BAYAR', 'BOOKED', 'WhatsApp',
  'Pesan via WA, perlu diingatkan transfer DP 50% hari ini.',
  NULL, NULL, datetime('now', '-1 day'), datetime('now')
),
-- PGH-2: Upcoming +5 s/d +8 hari (3 malam, BARU DP)
(
  'resv_pgh2_003', 'PGH2-DEMO-003', 'unit_pgh_2', 'guest_rizky',
  date('now', '+7 hours', '+5 days'), date('now', '+7 hours', '+8 days'), 3, 550000,
  1650000, 750000, 900000,
  'DP_MASUK', 'BOOKED', 'OTA',
  'DP Rp750.000 sudah diterima, sisa Rp900.000 dilunasi sebelum check-in.',
  NULL, NULL, datetime('now', '-1 day'), datetime('now')
);

-- 4. Catatan Pembayaran (Buku Kas DP & Pelunasan)
INSERT INTO "Payment" (
  "id", "reservationId", "amount", "category", "method", "referenceNo", "note", "paidAt", "createdAt"
) VALUES
('pay_001', 'resv_pgh1_001',  600000, 'DP',        'Transfer Bank', 'TRF-BCA-1001',  'DP 50% booking Puri Guest House 1',    datetime('now', '-7 days'), datetime('now', '-7 days')),
('pay_002', 'resv_pgh1_001',  600000, 'PELUNASAN', 'Transfer Bank', 'TRF-BCA-1002',  'Pelunasan sebelum serah kunci',        datetime('now', '-5 days'), datetime('now', '-5 days')),
('pay_003', 'resv_pgh1_002',  600000, 'DP',        'Transfer Bank', 'TRF-BCA-2041',  'DP 50% via m-Banking BCA',             datetime('now', '-1 day'),  datetime('now', '-1 day')),
('pay_004', 'resv_pgh1_003', 1200000, 'PELUNASAN', 'QRIS',          'QRIS-PGH1-003', 'Pembayaran penuh via QRIS',            datetime('now', '-1 day'),  datetime('now', '-1 day')),
('pay_005', 'resv_pgh2_000', 1100000, 'PELUNASAN', 'Transfer Bank', 'TRF-MDR-8890',  'Pelunasan penuh proyek dinas',         datetime('now', '-10 days'), datetime('now', '-10 days')),
('pay_006', 'resv_pgh2_001', 1100000, 'PELUNASAN', 'Transfer Bank', 'TRF-MDR-9910',  'Bayar lunas saat kedatangan',          datetime('now', '-2 days'), datetime('now', '-2 days')),
('pay_007', 'resv_pgh2_003',  750000, 'DP',        'Transfer Bank', 'TRF-BNI-5501',  'DP booking 3 malam Puri Guest House 2', datetime('now', '-1 day'),  datetime('now', '-1 day'));

-- 5. CRM Feedback & Interaksi Follow-Up
INSERT INTO "GuestFeedback" (
  "id", "reservationId", "guestId", "rating", "aspect", "comment", "createdAt"
) VALUES
('fb_001', 'resv_pgh1_001', 'guest_budi', 5, 'Kenyamanan',  'Rumah 2 lantai luas, bersih banget, dapur lengkap dan balkon atas adem buat kumpul keluarga!', datetime('now', '-3 days')),
('fb_002', 'resv_pgh1_001', 'guest_budi', 5, 'Kebersihan',  'Kamar mandi air panas berfungsi baik, sprei wangi, carport lega.',                            datetime('now', '-3 days')),
('fb_003', 'resv_pgh2_000', 'guest_andi', 5, 'Pelayanan',   'Admin WA sangat responsif, check-in cepat, dan lokasi dekat area Sukorejo Gunungpati.',       datetime('now', '-8 days')),
('fb_004', 'resv_pgh2_000', 'guest_andi', 4, 'Nilai Harga', 'Harga full house sangat masuk akal untuk rombongan tim proyek.',                              datetime('now', '-8 days'));

INSERT INTO "GuestInteraction" (
  "id", "guestId", "type", "channel", "summary", "status", "followUpAt", "resolvedAt", "createdAt", "updatedAt"
) VALUES
('int_001', 'guest_dewi', 'FOLLOW_UP', 'WhatsApp', 'Ingatkan transfer DP 50% untuk booking Puri Guest House 2 check-in besok.',                 'OPEN', datetime('now'), NULL,                   datetime('now'), datetime('now')),
('int_002', 'guest_budi', 'APRESIASI', 'WhatsApp', 'Kirim ucapan terima kasih repeat order ke-2 di Puri Guest House 1 + info pelunasan DP.', 'OPEN', datetime('now'), NULL,                   datetime('now'), datetime('now')),
('int_003', 'guest_andi', 'FOLLOW_UP', 'WhatsApp', 'Konfirmasi jam serah kunci check-out hari ini & tawarkan promo repeat booking.',         'DONE', NULL,            datetime('now', '-1 day'), datetime('now', '-2 days'), datetime('now', '-1 day'));
