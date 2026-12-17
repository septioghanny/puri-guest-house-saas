import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTodayISO } from "@/lib/format";

export async function GET() {
  await connection();
  try {
    const todayISO = getTodayISO();

    const [rooms, allActiveReservations, checkInsToday, checkOutsToday] =
      await Promise.all([
        prisma.room.findMany({ orderBy: { number: "asc" } }),
        prisma.reservation.findMany({
          where: {
            stayStatus: { not: "CANCELLED" },
          },
          include: {
            room: true,
            guest: true,
            payments: { orderBy: { paidAt: "desc" } },
          },
          orderBy: { checkInDate: "asc" },
        }),
        prisma.reservation.findMany({
          where: {
            checkInDate: todayISO,
            stayStatus: { not: "CANCELLED" },
          },
          include: {
            room: true,
            guest: true,
            payments: { orderBy: { paidAt: "desc" } },
          },
          orderBy: [{ stayStatus: "asc" }, { createdAt: "asc" }],
        }),
        prisma.reservation.findMany({
          where: {
            checkOutDate: todayISO,
            stayStatus: { in: ["CHECKED_IN", "CHECKED_OUT"] },
          },
          include: {
            room: true,
            guest: true,
            payments: { orderBy: { paidAt: "desc" } },
          },
          orderBy: [{ stayStatus: "asc" }, { room: { number: "asc" } }],
        }),
      ]);

    // Kamar yang sedang terisi / dipesan untuk malam hari ini
    const occupiedRoomIdsToday = new Set(
      allActiveReservations
        .filter(
          (r) =>
            (r.stayStatus === "BOOKED" || r.stayStatus === "CHECKED_IN") &&
            r.checkInDate <= todayISO &&
            r.checkOutDate > todayISO
        )
        .map((r) => r.roomId)
    );

    const availableRoomsToday = rooms.filter(
      (room) => !occupiedRoomIdsToday.has(room.id)
    ).length;

    const activeReceivables = allActiveReservations
      .filter((r) => r.remainingBalance > 0)
      .reduce((sum, r) => sum + r.remainingBalance, 0);

    const unpaidReservationsCount = allActiveReservations.filter(
      (r) => r.remainingBalance > 0
    ).length;

    const checkInPendingCount = checkInsToday.filter(
      (r) => r.stayStatus === "BOOKED"
    ).length;
    const checkOutPendingCount = checkOutsToday.filter(
      (r) => r.stayStatus === "CHECKED_IN"
    ).length;

    const dirtyRoomsCount = rooms.filter(
      (r) => r.housekeepingStatus === "DIRTY"
    ).length;

    const inHouseGuests = allActiveReservations.filter(
      (r) => r.stayStatus === "CHECKED_IN"
    );

    return NextResponse.json({
      todayISO,
      kpi: {
        checkInTodayCount: checkInsToday.length,
        checkInPendingCount,
        checkOutTodayCount: checkOutsToday.length,
        checkOutPendingCount,
        availableRoomsToday,
        totalRooms: rooms.length,
        activeReceivables,
        unpaidReservationsCount,
        dirtyRoomsCount,
      },
      checkInsToday,
      checkOutsToday,
      inHouseGuests,
    });
  } catch (error) {
    console.error("[GET /api/dashboard] Error:", error);
    return NextResponse.json(
      { error: "Gagal memuat data dashboard resepsionis." },
      { status: 500 }
    );
  }
}
