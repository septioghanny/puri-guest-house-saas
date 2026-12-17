import { PrismaClient } from "@prisma/client";
import { addDays, format, subDays } from "date-fns";

const prisma = new PrismaClient();

function toISO(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

async function main() {
  console.log("🏨 Memulai seeding database Puri Guest House SaaS...");

  await prisma.payment.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.guest.deleteMany();
  await prisma.room.deleteMany();

  const today = new Date();
  const todayISO = toISO(today);
  const minus1ISO = toISO(subDays(today, 1));
  const minus2ISO = toISO(subDays(today, 2));
  const plus2ISO = toISO(addDays(today, 2));
  const plus3ISO = toISO(addDays(today, 3));
  const plus4ISO = toISO(addDays(today, 4));
  const plus5ISO = toISO(addDays(today, 5));

  // 1. Seed 6 Kamar (Standard, Deluxe, Family)
  const roomsData = [
    {
      number: "101",
      name: "Kamar 101",
      type: "Standard",
      floor: 1,
      pricePerNight: 250000,
      capacity: 2,
      housekeepingStatus: "READY",
      lastCleanedAt: subDays(today, 1),
      notes: "Queen Bed, AC, Wi-Fi, dekat area parkir",
    },
    {
      number: "102",
      name: "Kamar 102",
      type: "Standard",
      floor: 1,
      pricePerNight: 250000,
      capacity: 2,
      housekeepingStatus: "READY",
      lastCleanedAt: subDays(today, 2),
      notes: "Twin/Queen Bed, AC, Wi-Fi, menghadap taman",
    },
    {
      number: "201",
      name: "Kamar 201",
      type: "Deluxe",
      floor: 2,
      pricePerNight: 350000,
      capacity: 2,
      housekeepingStatus: "READY",
      lastCleanedAt: subDays(today, 1),
      notes: "King Bed, Smart TV, balkon, air panas",
    },
    {
      number: "202",
      name: "Kamar 202",
      type: "Deluxe",
      floor: 2,
      pricePerNight: 350000,
      capacity: 2,
      housekeepingStatus: "READY",
      lastCleanedAt: today,
      notes: "King Bed, meja kerja, balkon, air panas",
    },
    {
      number: "301",
      name: "Kamar 301",
      type: "Family",
      floor: 3,
      pricePerNight: 500000,
      capacity: 4,
      housekeepingStatus: "READY",
      lastCleanedAt: subDays(today, 1),
      notes: "2 Queen Bed, ruang santai keluarga, kulkas mini",
    },
    {
      number: "302",
      name: "Kamar 302",
      type: "Family",
      floor: 3,
      pricePerNight: 500000,
      capacity: 4,
      housekeepingStatus: "DIRTY",
      lastCleanedAt: subDays(today, 3),
      notes: "2 Queen Bed, pemandangan kota, sedang menunggu dibersihkan",
    },
  ];

  const roomByNumber: Record<string, { id: string; pricePerNight: number }> = {};
  for (const r of roomsData) {
    const created = await prisma.room.create({ data: r });
    roomByNumber[r.number] = { id: created.id, pricePerNight: created.pricePerNight };
  }

  // 2. Seed 7 Profil Tamu Indonesia
  const guestsData = [
    {
      fullName: "Budi Santoso",
      phone: "081234567801",
      idNumber: "3273011205880001",
      email: "budi.santoso@example.com",
      notes: "Tamu langganan, menyukai kamar lantai 1 yang tenang.",
    },
    {
      fullName: "Siti Rahma",
      phone: "081345678902",
      idNumber: "3273025509920002",
      email: "siti.rahma@example.com",
      notes: "Biasanya meminta 1 bantal tambahan dan sarapan pagi.",
    },
    {
      fullName: "Andi Pratama",
      phone: "085678901203",
      idNumber: "3174031804900003",
      email: "andi.pratama@example.com",
      notes: "Perjalanan dinas, membutuhkan rincian tagihan rapi via WA.",
    },
    {
      fullName: "Dewi Lestari",
      phone: "081987654304",
      idNumber: "3204046103860004",
      email: "dewi.lestari@example.com",
      notes: "Menginap bersama keluarga & anak kecil.",
    },
    {
      fullName: "Rizky Fauzan",
      phone: "082112345605",
      idNumber: "3271050911950005",
      email: "rizky.fauzan@example.com",
      notes: "Estimasi tiba sore hari sekitar pukul 17.00 WIB.",
    },
    {
      fullName: "Nadia Kusuma",
      phone: "087765432106",
      idNumber: "3374064407940006",
      email: "nadia.kusuma@example.com",
      notes: "Sering booking kamar Family untuk acara keluarga.",
    },
    {
      fullName: "Hendra Wijaya",
      phone: "081599887707",
      idNumber: "3578072202850007",
      email: "hendra.wijaya@example.com",
      notes: "Tamu korporat, preferensi transfer bank BCA.",
    },
  ];

  const guestByName: Record<string, string> = {};
  for (const g of guestsData) {
    const created = await prisma.guest.create({ data: g });
    guestByName[g.fullName] = created.id;
  }

  // 3. Seed 6 Reservasi Contoh Berpatokan Tanggal Hari Ini
  const dateStamp = format(today, "yyyyMMdd");

  // (1) Check-in hari ini — BARU DP 50% (Ideal untuk demo Red Check-In Payment Gate)
  await prisma.reservation.create({
    data: {
      bookingCode: `PGH-${dateStamp}-001`,
      roomId: roomByNumber["101"].id,
      guestId: guestByName["Budi Santoso"],
      checkInDate: todayISO,
      checkOutDate: plus2ISO,
      nights: 2,
      pricePerNight: 250000,
      totalAmount: 500000,
      paidAmount: 250000,
      remainingBalance: 250000,
      paymentStatus: "DP_MASUK",
      stayStatus: "BOOKED",
      bookingSource: "WhatsApp",
      notes: "Sudah transfer DP 50%, sisa pelunasan dibayar saat tiba di resepsionis.",
      payments: {
        create: [
          {
            amount: 250000,
            category: "DP",
            method: "Transfer Bank",
            referenceNo: "TRF-BCA-882101",
            note: "DP 50% via m-Banking BCA",
            paidAt: subDays(today, 2),
          },
        ],
      },
    },
  });

  // (2) Check-in hari ini — LUNAS (Siap Check-In mulus)
  await prisma.reservation.create({
    data: {
      bookingCode: `PGH-${dateStamp}-002`,
      roomId: roomByNumber["201"].id,
      guestId: guestByName["Siti Rahma"],
      checkInDate: todayISO,
      checkOutDate: plus2ISO,
      nights: 2,
      pricePerNight: 350000,
      totalAmount: 700000,
      paidAmount: 700000,
      remainingBalance: 0,
      paymentStatus: "LUNAS",
      stayStatus: "BOOKED",
      bookingSource: "WhatsApp",
      notes: "Pembayaran sudah dilunasi penuh via QRIS.",
      payments: {
        create: [
          {
            amount: 350000,
            category: "DP",
            method: "Transfer Bank",
            referenceNo: "TRF-MDR-771202",
            note: "DP awal 50%",
            paidAt: subDays(today, 3),
          },
          {
            amount: 350000,
            category: "PELUNASAN",
            method: "QRIS",
            referenceNo: "QRIS-993012",
            note: "Pelunasan sisa tagihan sebelum kedatangan",
            paidAt: subDays(today, 1),
          },
        ],
      },
    },
  });

  // (3) Check-out hari ini — CHECKED_IN, LUNAS (Ideal untuk demo Check-Out -> Kamar 102 jadi DIRTY)
  await prisma.reservation.create({
    data: {
      bookingCode: `PGH-${dateStamp}-003`,
      roomId: roomByNumber["102"].id,
      guestId: guestByName["Andi Pratama"],
      checkInDate: minus2ISO,
      checkOutDate: todayISO,
      nights: 2,
      pricePerNight: 250000,
      totalAmount: 500000,
      paidAmount: 500000,
      remainingBalance: 0,
      paymentStatus: "LUNAS",
      stayStatus: "CHECKED_IN",
      bookingSource: "Walk-in",
      checkedInAt: subDays(today, 2),
      notes: "Dijadwalkan check-out pukul 11.30 WIB.",
      payments: {
        create: [
          {
            amount: 500000,
            category: "PELUNASAN",
            method: "Tunai",
            referenceNo: "CASH-003",
            note: "Bayar lunas tunai saat check-in",
            paidAt: subDays(today, 2),
          },
        ],
      },
    },
  });

  // (4) Sedang menginap sampai lusa — CHECKED_IN, LUNAS
  await prisma.reservation.create({
    data: {
      bookingCode: `PGH-${dateStamp}-004`,
      roomId: roomByNumber["301"].id,
      guestId: guestByName["Dewi Lestari"],
      checkInDate: minus1ISO,
      checkOutDate: plus2ISO,
      nights: 3,
      pricePerNight: 500000,
      totalAmount: 1500000,
      paidAmount: 1500000,
      remainingBalance: 0,
      paymentStatus: "LUNAS",
      stayStatus: "CHECKED_IN",
      bookingSource: "OTA",
      checkedInAt: subDays(today, 1),
      notes: "Tamu keluarga 4 orang, sudah lunas.",
      payments: {
        create: [
          {
            amount: 1500000,
            category: "PELUNASAN",
            method: "Transfer Bank",
            referenceNo: "OTA-SETTLE-404",
            note: "Pembayaran lunas via transfer",
            paidAt: subDays(today, 1),
          },
        ],
      },
    },
  });

  // (5) Booking 2 hari lagi — BELUM BAYAR
  await prisma.reservation.create({
    data: {
      bookingCode: `PGH-${dateStamp}-005`,
      roomId: roomByNumber["202"].id,
      guestId: guestByName["Rizky Fauzan"],
      checkInDate: plus2ISO,
      checkOutDate: plus4ISO,
      nights: 2,
      pricePerNight: 350000,
      totalAmount: 700000,
      paidAmount: 0,
      remainingBalance: 700000,
      paymentStatus: "BELUM_BAYAR",
      stayStatus: "BOOKED",
      bookingSource: "Telepon",
      notes: "Booking via telepon, perlu diingatkan DP lewat WhatsApp.",
    },
  });

  // (6) Booking 3 hari lagi — BARU DP
  await prisma.reservation.create({
    data: {
      bookingCode: `PGH-${dateStamp}-006`,
      roomId: roomByNumber["302"].id,
      guestId: guestByName["Nadia Kusuma"],
      checkInDate: plus3ISO,
      checkOutDate: plus5ISO,
      nights: 2,
      pricePerNight: 500000,
      totalAmount: 1000000,
      paidAmount: 400000,
      remainingBalance: 600000,
      paymentStatus: "DP_MASUK",
      stayStatus: "BOOKED",
      bookingSource: "WhatsApp",
      notes: "DP Rp400.000 diterima, sisa Rp600.000 sebelum check-in.",
      payments: {
        create: [
          {
            amount: 400000,
            category: "DP",
            method: "Transfer Bank",
            referenceNo: "TRF-BNI-60601",
            note: "DP awal via transfer BNI",
            paidAt: subDays(today, 1),
          },
        ],
      },
    },
  });

  console.log("✅ Seeding selesai: 6 kamar, 7 tamu, dan 6 reservasi dinamis siap dipakai!");
}

main()
  .catch((err) => {
    console.error("❌ Gagal menjalankan seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
