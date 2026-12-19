import { NextResponse, connection } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getTodayISO } from "@/lib/format";

export async function GET() {
  await connection();
  try {
    const prisma = await getPrisma();
    const todayISO = getTodayISO();

    const [rooms, activeReservations] = await Promise.all([
      prisma.room.findMany({
        orderBy: { number: "asc" },
      }),
      prisma.reservation.findMany({
        where: {
          stayStatus: { in: ["BOOKED", "CHECKED_IN"] },
          checkOutDate: { gte: todayISO },
        },
        include: {
          guest: { select: { id: true, fullName: true, phone: true } },
        },
        orderBy: { checkInDate: "asc" },
      }),
    ]);

    const enrichedRooms = rooms.map((room) => {
      const checkedInStay = activeReservations.find(
        (r) =>
          r.roomId === room.id &&
          r.stayStatus === "CHECKED_IN" &&
          r.checkInDate <= todayISO &&
          r.checkOutDate >= todayISO
      );

      const occupyingTonight = activeReservations.find(
        (r) =>
          r.roomId === room.id &&
          r.checkInDate <= todayISO &&
          r.checkOutDate > todayISO
      );

      const arrivingToday = activeReservations.find(
        (r) =>
          r.roomId === room.id &&
          r.stayStatus === "BOOKED" &&
          r.checkInDate === todayISO
      );

      const nextBooking = activeReservations.find(
        (r) =>
          r.roomId === room.id &&
          r.stayStatus === "BOOKED" &&
          r.checkInDate >= todayISO
      );

      // Status tampil di kartu cabang:
      // - CHECK_IN_HARI_INI jika ada jadwal check-in hari ini (belum check-in)
      // - TERISI jika ada tamu sedang menginap
      // - TERSEDIA jika kosong malam ini
      const liveOccupancyBadge = arrivingToday
        ? "CHECK_IN_HARI_INI"
        : checkedInStay
          ? "TERISI"
          : occupyingTonight
            ? "TERISI"
            : "TERSEDIA";

      const occupancyStatus = checkedInStay ? "TERISI" : "KOSONG";

      return {
        ...room,
        occupancyStatus,
        liveOccupancyBadge,
        availableTonight: !occupyingTonight,
        currentReservation: checkedInStay
          ? {
              id: checkedInStay.id,
              bookingCode: checkedInStay.bookingCode,
              guestName: checkedInStay.guest.fullName,
              checkInDate: checkedInStay.checkInDate,
              checkOutDate: checkedInStay.checkOutDate,
              paymentStatus: checkedInStay.paymentStatus,
              remainingBalance: checkedInStay.remainingBalance,
            }
          : null,
        arrivingToday: arrivingToday
          ? {
              id: arrivingToday.id,
              bookingCode: arrivingToday.bookingCode,
              guestName: arrivingToday.guest.fullName,
              checkInDate: arrivingToday.checkInDate,
              checkOutDate: arrivingToday.checkOutDate,
              paymentStatus: arrivingToday.paymentStatus,
              remainingBalance: arrivingToday.remainingBalance,
            }
          : null,
        nextBooking: nextBooking
          ? {
              id: nextBooking.id,
              bookingCode: nextBooking.bookingCode,
              guestName: nextBooking.guest.fullName,
              checkInDate: nextBooking.checkInDate,
              checkOutDate: nextBooking.checkOutDate,
              paymentStatus: nextBooking.paymentStatus,
              remainingBalance: nextBooking.remainingBalance,
            }
          : null,
      };
    });

    return NextResponse.json({ rooms: enrichedRooms, todayISO });
  } catch (error) {
    console.error("[GET /api/rooms] Error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar unit guest house." },
      { status: 500 }
    );
  }
}
