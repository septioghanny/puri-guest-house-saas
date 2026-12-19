import { NextResponse, connection } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { getTodayISO } from "@/lib/format";
import { startOfMonth } from "date-fns";

// GET: Ringkasan terpadu ERP Operasional + CRM Tamu Puri Guest House Semarang.
// Menggunakan sumber data Prisma yang sama persis dengan Dashboard (/) dan
// Rekonsiliasi Pembayaran (/payments) agar semua angka 100% sinkron.
export async function GET() {
  await connection();
  try {
    const prisma = await getPrisma();
    const todayISO = getTodayISO();
    const monthStart = startOfMonth(new Date());

    const [
      units,
      reservations,
      monthPayments,
      allPayments,
      feedbacks,
      interactions,
      guests,
    ] = await Promise.all([
      prisma.room.findMany({
        orderBy: { number: "asc" },
      }),
      prisma.reservation.findMany({
        include: {
          room: { select: { id: true, name: true, number: true } },
          guest: { select: { id: true, fullName: true, phone: true } },
        },
        orderBy: { checkInDate: "asc" },
      }),
      prisma.payment.findMany({
        where: { paidAt: { gte: monthStart } },
        select: { amount: true, method: true, category: true },
      }),
      prisma.payment.findMany({
        select: { amount: true },
      }),
      prisma.guestFeedback.findMany({
        select: { rating: true, aspect: true },
      }),
      prisma.guestInteraction.findMany({
        where: { status: "OPEN" },
        select: { id: true, type: true },
      }),
      prisma.guest.findMany({
        select: { id: true, fullName: true },
      }),
    ]);

    const nonCancelled = reservations.filter((r) => r.stayStatus !== "CANCELLED");

    // ===== ERP Operasional & Keuangan (Sinkron 100% dengan Dashboard & Payments) =====
    const activeStays = nonCancelled.filter((r) => r.stayStatus === "CHECKED_IN");
    const pendingBookings = nonCancelled.filter(
      (r) => r.stayStatus === "BOOKED" && r.checkInDate >= todayISO
    );
    const checkedOut = nonCancelled.filter((r) => r.stayStatus === "CHECKED_OUT");

    const outstandingDebt = nonCancelled
      .filter((r) => r.remainingBalance > 0)
      .reduce((sum, r) => sum + r.remainingBalance, 0);

    const monthRevenue = monthPayments.reduce((sum, p) => sum + p.amount, 0);
    const totalRevenueAllTime = allPayments.reduce((sum, p) => sum + p.amount, 0);

    const occupiedUnitIdsTonight = new Set(
      nonCancelled
        .filter(
          (r) =>
            (r.stayStatus === "BOOKED" || r.stayStatus === "CHECKED_IN") &&
            r.checkInDate <= todayISO &&
            r.checkOutDate > todayISO
        )
        .map((r) => r.roomId)
    );
    const availableUnitsToday = units.filter(
      (u) => !occupiedUnitIdsTonight.has(u.id)
    ).length;

    const unitStatus = {
      READY: units.filter((u) => u.housekeepingStatus === "READY").length,
      CLEANING: units.filter((u) => u.housekeepingStatus === "CLEANING").length,
      DIRTY: units.filter((u) => u.housekeepingStatus === "DIRTY").length,
    };

    // ===== CRM Tamu (Sinkron 100% dengan tabel Guest & Reservation) =====
    const stayCountByGuest = new Map<string, number>();
    for (const r of nonCancelled) {
      stayCountByGuest.set(
        r.guestId,
        (stayCountByGuest.get(r.guestId) ?? 0) + 1
      );
    }
    const repeatGuests = [...stayCountByGuest.values()].filter(
      (count) => count >= 2
    ).length;
    const loyalGuestIds = new Set(
      [...stayCountByGuest.entries()]
        .filter(([, count]) => count >= 2)
        .map(([id]) => id)
    );

    const avgRating =
      feedbacks.length > 0
        ? feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length
        : 0;

    const aspectAverages = [
      "Kebersihan",
      "Pelayanan",
      "Kenyamanan",
      "Nilai Harga",
    ].map((aspect) => {
      const list = feedbacks.filter((f) => f.aspect === aspect);
      return {
        aspect,
        average: list.length
          ? list.reduce((s, f) => s + f.rating, 0) / list.length
          : 0,
        count: list.length,
      };
    });

    // ===== Integrasi Lintas Modul ERP <-> CRM =====
    const unpaidBookingsCount = nonCancelled.filter(
      (r) => r.remainingBalance > 0
    ).length;
    const upcomingRepeatStays = pendingBookings.filter((r) =>
      loyalGuestIds.has(r.guestId)
    ).length;
    const dirtyUnitsCount = unitStatus.DIRTY;

    return NextResponse.json({
      todayISO,
      erp: {
        totalUnits: units.length,
        availableUnitsToday,
        activeStays: activeStays.length,
        pendingBookings: pendingBookings.length,
        checkedOut: checkedOut.length,
        totalGuests: guests.length,
        monthRevenue,
        totalRevenueAllTime,
        outstandingDebt,
        unitStatus,
        units: units.map((u) => ({
          id: u.id,
          number: u.number,
          name: u.name,
          subtitle: u.subtitle,
          imageUrl: u.imageUrl,
          pricePerNight: u.pricePerNight,
          housekeepingStatus: u.housekeepingStatus,
          availableTonight: !occupiedUnitIdsTonight.has(u.id),
        })),
      },
      crm: {
        totalGuests: guests.length,
        repeatGuests,
        feedbackCount: feedbacks.length,
        avgRating,
        aspectAverages,
        openInteractions: interactions.length,
      },
      integration: {
        unpaidBookingsCount,
        upcomingRepeatStays,
        dirtyUnitsCount,
      },
    });
  } catch (error) {
    console.error("[GET /api/erp/integrasi] Error:", error);
    return NextResponse.json(
      { error: "Gagal memuat ringkasan integrasi ERP + CRM." },
      { status: 500 }
    );
  }
}
