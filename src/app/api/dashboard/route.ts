import { NextResponse, connection } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getTodayISO } from "@/lib/format";

export async function GET() {
  await connection();
  try {
    const prisma = await getPrisma();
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

    // Status live untuk 2 Cabang Full-House Hari Ini
    const units = rooms.map((unit) => {
      const checkedInStay = allActiveReservations.find(
        (r) =>
          r.roomId === unit.id &&
          r.stayStatus === "CHECKED_IN" &&
          r.checkInDate <= todayISO &&
          r.checkOutDate >= todayISO
      );

      const occupyingTonight = allActiveReservations.find(
        (r) =>
          r.roomId === unit.id &&
          (r.stayStatus === "BOOKED" || r.stayStatus === "CHECKED_IN") &&
          r.checkInDate <= todayISO &&
          r.checkOutDate > todayISO
      );

      const arrivingToday = allActiveReservations.find(
        (r) =>
          r.roomId === unit.id &&
          r.stayStatus === "BOOKED" &&
          r.checkInDate === todayISO
      );

      const nextBooking = allActiveReservations.find(
        (r) =>
          r.roomId === unit.id &&
          r.stayStatus === "BOOKED" &&
          r.checkInDate >= todayISO
      );

      const liveStatus: "CHECK_IN_HARI_INI" | "TERISI" | "TERSEDIA" =
        arrivingToday
          ? "CHECK_IN_HARI_INI"
          : checkedInStay || occupyingTonight
            ? "TERISI"
            : "TERSEDIA";

      return {
        ...unit,
        liveStatus,
        availableTonight: !occupyingTonight,
        activeGuestName:
          arrivingToday?.guest.fullName ||
          checkedInStay?.guest.fullName ||
          occupyingTonight?.guest.fullName ||
          null,
        activeReservationId:
          arrivingToday?.id || checkedInStay?.id || occupyingTonight?.id || null,
        nextCheckInDate: nextBooking?.checkInDate || null,
        nextGuestName: nextBooking?.guest.fullName || null,
      };
    });

    const availableRoomsToday = units.filter((u) => u.availableTonight).length;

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
      units,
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
