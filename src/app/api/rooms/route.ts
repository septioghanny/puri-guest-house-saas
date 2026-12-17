import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTodayISO } from "@/lib/format";

export async function GET() {
  await connection();
  try {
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
        (r) => r.roomId === room.id && r.stayStatus === "CHECKED_IN"
      );
      const arrivingToday = activeReservations.find(
        (r) =>
          r.roomId === room.id &&
          r.stayStatus === "BOOKED" &&
          r.checkInDate === todayISO
      );

      const occupancyStatus = checkedInStay ? "TERISI" : "KOSONG";

      return {
        ...room,
        occupancyStatus,
        currentReservation: checkedInStay
          ? {
              id: checkedInStay.id,
              bookingCode: checkedInStay.bookingCode,
              guestName: checkedInStay.guest.fullName,
              checkInDate: checkedInStay.checkInDate,
              checkOutDate: checkedInStay.checkOutDate,
              paymentStatus: checkedInStay.paymentStatus,
            }
          : null,
        arrivingToday: arrivingToday
          ? {
              id: arrivingToday.id,
              bookingCode: arrivingToday.bookingCode,
              guestName: arrivingToday.guest.fullName,
              paymentStatus: arrivingToday.paymentStatus,
            }
          : null,
      };
    });

    return NextResponse.json({ rooms: enrichedRooms, todayISO });
  } catch (error) {
    console.error("[GET /api/rooms] Error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar kamar." },
      { status: 500 }
    );
  }
}
