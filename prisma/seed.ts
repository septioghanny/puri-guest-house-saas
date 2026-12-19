import { PrismaClient } from "../src/generated/prisma";
import { addDays, format, subDays } from "date-fns";

const prisma = new PrismaClient();

function toISO(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

async function main() {
  console.log("🏡 Memulai seeding database Puri Guest House Semarang (2 Unit Full House)...");

  await prisma.guestFeedback.deleteMany();
  await prisma.guestInteraction.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.guest.deleteMany();
  await prisma.room.deleteMany();

  const today = new Date();
  const todayISO = toISO(today);
  const minus10ISO = toISO(subDays(today, 10));
  const minus8ISO = toISO(subDays(today, 8));
  const minus5ISO = toISO(subDays(today, 5));
  const minus3ISO = toISO(subDays(today, 3));
  const minus2ISO = toISO(subDays(today, 2));
  const plus1ISO = toISO(addDays(today, 1));
  const plus2ISO = toISO(addDays(today, 2));
  const plus3ISO = toISO(addDays(today, 3));
  const plus4ISO = toISO(addDays(today, 4));
  const plus5ISO = toISO(addDays(today, 5));
  const plus6ISO = toISO(addDays(today, 6));
  const plus8ISO = toISO(addDays(today, 8));

  // 1. Seed 2 Unit Full House Puri Guest House Semarang
  const unit1 = await prisma.room.create({
    data: {
      number: "PGH-1",
      name: "Puri Guest House 1",
      subtitle: "Rumah 2 Lantai • Full House",
      type: "Full House (2 Lantai)",
      address:
        "Perum Taman Puri Sartika Blok G No. 1A, Sukorejo, Gunungpati, Semarang",
      facilities:
        "1 Rumah Full (2 Lantai), 3 Kamar Tidur AC, Kamar Mandi Air Panas, Ruang Keluarga, Dapur Lengkap, Wi-Fi, Balkon Atas, Carport Luas",
      capacityLabel: "Hingga 8–10 tamu",
      imageUrl: "/images/puri-guest-house-1.jpg",
      floor: 2,
      pricePerNight: 600000,
      capacity: 10,
      housekeepingStatus: "READY",
      lastCleanedAt: subDays(today, 1),
      notes: "Cocok untuk rombongan wisuda UNNES, keluarga besar, dan acara dinas.",
    },
  });

  const unit2 = await prisma.room.create({
    data: {
      number: "PGH-2",
      name: "Puri Guest House 2",
      subtitle: "Rumah Minimalis Modern • Full House",
      type: "Full House (Minimalis)",
      address: "Cabang 2 • Area Sukorejo, Gunungpati, Semarang",
      facilities:
        "1 Rumah Full, Kamar Tidur AC, Ruang Tamu Nyaman, Dapur & Peralatan Makan, Wi-Fi, Teras & Carport Luas Berpaving",
      capacityLabel: "Hingga 6–8 tamu",
      imageUrl: "/images/puri-guest-house-2.jpg",
      floor: 1,
      pricePerNight: 550000,
      capacity: 8,
      housekeepingStatus: "READY",
      lastCleanedAt: subDays(today, 2),
      notes: "Akses 1 lantai nyaman untuk lansia & anak-anak, carport berpaving luas.",
    },
  });

  // 2. Seed 6 Profil Tamu Indonesia
  const guestsData = [
    {
      fullName: "Budi Santoso",
      phone: "081234567801",
      idNumber: "3374011205880001",
      email: "budi.santoso@example.com",
      notes: "Tamu langganan rombongan keluarga, sering sewa Puri Guest House 1.",
    },
    {
      fullName: "Siti Rahma",
      phone: "081345678902",
      idNumber: "3374025509920002",
      email: "siti.rahma@example.com",
      notes: "Acara wisuda keluarga di Gunungpati, butuh extra bed & selimut.",
    },
    {
      fullName: "Andi Pratama",
      phone: "085678901203",
      idNumber: "3174031804900003",
      email: "andi.pratama@example.com",
      notes: "Tim proyek & perjalanan dinas Semarang, butuh nota rapi via WhatsApp.",
    },
    {
      fullName: "Dewi Lestari",
      phone: "081987654304",
      idNumber: "3304046103860004",
      email: "dewi.lestari@example.com",
      notes: "Membawa orang tua & anak kecil, lebih suka rumah 1 lantai (PGH-2).",
    },
    {
      fullName: "Rizky Fauzan",
      phone: "082112345605",
      idNumber: "3271050911950005",
      email: "rizky.fauzan@example.com",
      notes: "Rombongan liburan akhir pekan dari Jakarta, estimasi tiba pukul 16.00.",
    },
    {
      fullName: "Nadia Kusuma",
      phone: "087765432106",
      idNumber: "3374064407940006",
      email: "nadia.kusuma@example.com",
      notes: "Sering booking mendadak lewat Instagram @puri.guesthouse.id.",
    },
  ];

  const guestByName: Record<string, string> = {};
  for (const g of guestsData) {
    const created = await prisma.guest.create({ data: g });
    guestByName[g.fullName] = created.id;
  }

  const dateStamp = format(today, "yyyyMMdd");

  // ============================================================================
  // 3. RESERVASI PURI GUEST HOUSE 1 (PGH-1 — Rp600.000/malam) — ZERO OVERLAP
  // ============================================================================

  // (1A) Past completed stay: checked out 3 hari lalu (2 malam = Rp1.200.000, LUNAS)
  const pgh1Past = await prisma.reservation.create({
    data: {
      bookingCode: `PGH1-${dateStamp}-001`,
      roomId: unit1.id,
      guestId: guestByName["Budi Santoso"],
      checkInDate: minus5ISO,
      checkOutDate: minus3ISO,
      nights: 2,
      pricePerNight: unit1.pricePerNight,
      totalAmount: 1200000,
      paidAmount: 1200000,
      remainingBalance: 0,
      paymentStatus: "LUNAS",
      stayStatus: "CHECKED_OUT",
      bookingSource: "WhatsApp",
      checkedInAt: subDays(today, 5),
      checkedOutAt: subDays(today, 3),
      notes: "Sewa 1 rumah penuh untuk keluarga besar 8 orang. Selesai dengan baik.",
      payments: {
        create: [
          {
            amount: 600000,
            category: "DP",
            method: "Transfer Bank",
            referenceNo: "TRF-BCA-1001",
            note: "DP 50% booking Puri Guest House 1",
            paidAt: subDays(today, 7),
          },
          {
            amount: 600000,
            category: "PELUNASAN",
            method: "Transfer Bank",
            referenceNo: "TRF-BCA-1002",
            note: "Pelunasan sebelum serah kunci",
            paidAt: subDays(today, 5),
          },
        ],
      },
    },
  });

  // (1B) Check-In Hari Ini: 2 malam, BARU DP 50% (Rp600.000 masuk, kurang Rp600.000)
  // Ideal untuk uji Red Check-In Payment Gate!
  await prisma.reservation.create({
    data: {
      bookingCode: `PGH1-${dateStamp}-002`,
      roomId: unit1.id,
      guestId: guestByName["Budi Santoso"],
      checkInDate: todayISO,
      checkOutDate: plus2ISO,
      nights: 2,
      pricePerNight: unit1.pricePerNight,
      totalAmount: 1200000,
      paidAmount: 600000,
      remainingBalance: 600000,
      paymentStatus: "DP_MASUK",
      stayStatus: "BOOKED",
      bookingSource: "WhatsApp",
      notes:
        "Repeat order keluarga Pak Budi. DP 50% sudah masuk, sisa Rp600.000 dilunasi saat check-in.",
      payments: {
        create: [
          {
            amount: 600000,
            category: "DP",
            method: "Transfer Bank",
            referenceNo: "TRF-BCA-2041",
            note: "DP 50% via m-Banking BCA",
            paidAt: subDays(today, 1),
          },
        ],
      },
    },
  });

  // (1C) Upcoming booking 4 hari lagi: 2 malam, LUNAS
  await prisma.reservation.create({
    data: {
      bookingCode: `PGH1-${dateStamp}-003`,
      roomId: unit1.id,
      guestId: guestByName["Siti Rahma"],
      checkInDate: plus4ISO,
      checkOutDate: plus6ISO,
      nights: 2,
      pricePerNight: unit1.pricePerNight,
      totalAmount: 1200000,
      paidAmount: 1200000,
      remainingBalance: 0,
      paymentStatus: "LUNAS",
      stayStatus: "BOOKED",
      bookingSource: "WhatsApp",
      notes: "Booking penuh 1 rumah 2 lantai untuk rombongan wisuda, sudah lunas.",
      payments: {
        create: [
          {
            amount: 1200000,
            category: "PELUNASAN",
            method: "QRIS",
            referenceNo: "QRIS-PGH1-003",
            note: "Pembayaran penuh via QRIS",
            paidAt: subDays(today, 1),
          },
        ],
      },
    },
  });

  // ============================================================================
  // 4. RESERVASI PURI GUEST HOUSE 2 (PGH-2 — Rp550.000/malam) — ZERO OVERLAP
  // ============================================================================

  // (2A) Past completed stay (10–8 hari lalu) untuk Andi Pratama agar muncul Repeat Order & Feedback
  const pgh2Past = await prisma.reservation.create({
    data: {
      bookingCode: `PGH2-${dateStamp}-000`,
      roomId: unit2.id,
      guestId: guestByName["Andi Pratama"],
      checkInDate: minus10ISO,
      checkOutDate: minus8ISO,
      nights: 2,
      pricePerNight: unit2.pricePerNight,
      totalAmount: 1100000,
      paidAmount: 1100000,
      remainingBalance: 0,
      paymentStatus: "LUNAS",
      stayStatus: "CHECKED_OUT",
      bookingSource: "Telepon",
      checkedInAt: subDays(today, 10),
      checkedOutAt: subDays(today, 8),
      notes: "Kunjungan dinas pertama tim Pak Andi, sangat puas dengan carport luas.",
      payments: {
        create: [
          {
            amount: 1100000,
            category: "PELUNASAN",
            method: "Transfer Bank",
            referenceNo: "TRF-MDR-8890",
            note: "Pelunasan penuh proyek dinas",
            paidAt: subDays(today, 10),
          },
        ],
      },
    },
  });

  // (2B) Check-Out Hari Ini: 2 malam, CHECKED_IN & LUNAS
  // Ideal untuk uji Check-Out -> Puri Guest House 2 otomatis menjadi DIRTY!
  await prisma.reservation.create({
    data: {
      bookingCode: `PGH2-${dateStamp}-001`,
      roomId: unit2.id,
      guestId: guestByName["Andi Pratama"],
      checkInDate: minus2ISO,
      checkOutDate: todayISO,
      nights: 2,
      pricePerNight: unit2.pricePerNight,
      totalAmount: 1100000,
      paidAmount: 1100000,
      remainingBalance: 0,
      paymentStatus: "LUNAS",
      stayStatus: "CHECKED_IN",
      bookingSource: "WhatsApp",
      checkedInAt: subDays(today, 2),
      notes: "Dijadwalkan serah kunci check-out maksimal pukul 12.00 WIB hari ini.",
      payments: {
        create: [
          {
            amount: 1100000,
            category: "PELUNASAN",
            method: "Transfer Bank",
            referenceNo: "TRF-MDR-9910",
            note: "Bayar lunas saat kedatangan",
            paidAt: subDays(today, 2),
          },
        ],
      },
    },
  });

  // (2C) Upcoming booking mulai besok: 2 malam, BELUM BAYAR
  // Ideal untuk uji tombol Kirim WA & catat DP!
  await prisma.reservation.create({
    data: {
      bookingCode: `PGH2-${dateStamp}-002`,
      roomId: unit2.id,
      guestId: guestByName["Dewi Lestari"],
      checkInDate: plus1ISO,
      checkOutDate: plus3ISO,
      nights: 2,
      pricePerNight: unit2.pricePerNight,
      totalAmount: 1100000,
      paidAmount: 0,
      remainingBalance: 1100000,
      paymentStatus: "BELUM_BAYAR",
      stayStatus: "BOOKED",
      bookingSource: "WhatsApp",
      notes: "Pesan via WA, perlu diingatkan transfer DP 50% hari ini.",
    },
  });

  // (2D) Upcoming booking 5 hari lagi: 3 malam, BARU DP
  await prisma.reservation.create({
    data: {
      bookingCode: `PGH2-${dateStamp}-003`,
      roomId: unit2.id,
      guestId: guestByName["Rizky Fauzan"],
      checkInDate: plus5ISO,
      checkOutDate: plus8ISO,
      nights: 3,
      pricePerNight: unit2.pricePerNight,
      totalAmount: 1650000,
      paidAmount: 750000,
      remainingBalance: 900000,
      paymentStatus: "DP_MASUK",
      stayStatus: "BOOKED",
      bookingSource: "OTA",
      notes: "DP Rp750.000 sudah diterima, sisa Rp900.000 dilunasi sebelum check-in.",
      payments: {
        create: [
          {
            amount: 750000,
            category: "DP",
            method: "Transfer Bank",
            referenceNo: "TRF-BNI-5501",
            note: "DP booking 3 malam Puri Guest House 2",
            paidAt: subDays(today, 1),
          },
        ],
      },
    },
  });

  // 5. Seed CRM Feedback & Interaksi Follow-Up Nyata
  await prisma.guestFeedback.createMany({
    data: [
      {
        reservationId: pgh1Past.id,
        guestId: guestByName["Budi Santoso"],
        rating: 5,
        aspect: "Kenyamanan",
        comment:
          "Rumah 2 lantai luas, bersih banget, dapur lengkap dan balkon atas adem buat kumpul keluarga!",
        createdAt: subDays(today, 3),
      },
      {
        reservationId: pgh1Past.id,
        guestId: guestByName["Budi Santoso"],
        rating: 5,
        aspect: "Kebersihan",
        comment: "Kamar mandi air panas berfungsi baik, sprei wangi, carport lega.",
        createdAt: subDays(today, 3),
      },
      {
        reservationId: pgh2Past.id,
        guestId: guestByName["Andi Pratama"],
        rating: 5,
        aspect: "Pelayanan",
        comment:
          "Admin WA sangat responsif, check-in cepat, dan lokasi dekat area Sukorejo Gunungpati.",
        createdAt: subDays(today, 8),
      },
      {
        reservationId: pgh2Past.id,
        guestId: guestByName["Andi Pratama"],
        rating: 4,
        aspect: "Nilai Harga",
        comment: "Harga full house sangat masuk akal untuk rombongan tim proyek.",
        createdAt: subDays(today, 8),
      },
    ],
  });

  await prisma.guestInteraction.createMany({
    data: [
      {
        guestId: guestByName["Dewi Lestari"],
        type: "FOLLOW_UP",
        channel: "WhatsApp",
        summary:
          "Ingatkan transfer DP 50% untuk booking Puri Guest House 2 check-in besok.",
        status: "OPEN",
        followUpAt: today,
      },
      {
        guestId: guestByName["Budi Santoso"],
        type: "APRESIASI",
        channel: "WhatsApp",
        summary:
          "Kirim ucapan terima kasih repeat order ke-2 di Puri Guest House 1 + info pelunasan sisa DP.",
        status: "OPEN",
        followUpAt: today,
      },
      {
        guestId: guestByName["Andi Pratama"],
        type: "FOLLOW_UP",
        channel: "WhatsApp",
        summary:
          "Konfirmasi jam serah kunci check-out hari ini & tawarkan promo repeat booking bulan depan.",
        status: "DONE",
        resolvedAt: subDays(today, 1),
      },
    ],
  });

  console.log(
    "✅ Seeding selesai: 2 Unit Full House (Puri Guest House 1 & 2), 6 tamu, 7 reservasi non-overlapping, 4 feedback, dan 3 interaksi CRM!"
  );
}

main()
  .catch((err) => {
    console.error("❌ Gagal menjalankan seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
