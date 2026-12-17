import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTodayISO } from "@/lib/format";
import { startOfMonth } from "date-fns";

// GET: Ringkasan integrasi ERP + SCM + CRM untuk Puri Guest House.
// Satu endpoint yang menggabungkan data operasional (ERP), rantai pasok (SCM),
// dan relasi tamu (CRM) agar pemilik melihat gambaran bisnis secara utuh.
export async function GET() {
  await connection();
  try {
    const todayISO = getTodayISO();
    const monthStart = startOfMonth(new Date());

    const [
      rooms,
      reservations,
      payments,
      supplyItems,
      purchaseOrders,
      feedbacks,
      interactions,
      guests,
    ] = await Promise.all([
      prisma.room.findMany({ select: { id: true, housekeepingStatus: true } }),
      prisma.reservation.findMany({
        select: {
          stayStatus: true,
          paymentStatus: true,
          remainingBalance: true,
          totalAmount: true,
          paidAmount: true,
          checkInDate: true,
          checkOutDate: true,
          guestId: true,
        },
      }),
      prisma.payment.findMany({
        where: { paidAt: { gte: monthStart } },
        select: { amount: true, method: true },
      }),
      prisma.supplyItem.findMany({
        include: {
          supplier: { select: { id: true, name: true, phone: true } },
        },
      }),
      prisma.purchaseOrder.findMany({
        where: { status: "DIPESAN" },
        select: { id: true, code: true, totalCost: true },
      }),
      prisma.guestFeedback.findMany({
        select: { rating: true, aspect: true },
      }),
      prisma.guestInteraction.findMany({
        where: { status: "OPEN" },
        select: { id: true, type: true },
      }),
      prisma.guest.findMany({ select: { id: true } }),
    ]);

    // ===== ERP: operasional & keuangan =====
    const activeStays = reservations.filter((r) => r.stayStatus === "CHECKED_IN");
    const pendingBookings = reservations.filter(
      (r) => r.stayStatus === "BOOKED" && r.checkInDate >= todayISO
    );
    const checkedOut = reservations.filter((r) => r.stayStatus === "CHECKED_OUT");
    const outstandingDebt = reservations
      .filter((r) => r.stayStatus !== "CANCELLED")
      .reduce((sum, r) => sum + r.remainingBalance, 0);
    const monthRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
    const roomStatus = {
      READY: rooms.filter((r) => r.housekeepingStatus === "READY").length,
      CLEANING: rooms.filter((r) => r.housekeepingStatus === "CLEANING").length,
      DIRTY: rooms.filter((r) => r.housekeepingStatus === "DIRTY").length,
    };

    // ===== SCM: rantai pasok =====
    const lowStockItems = supplyItems
      .filter((i) => i.stockQty <= i.minStock)
      .sort((a, b) => a.stockQty - b.stockQty)
      .slice(0, 5)
      .map((i) => ({
        id: i.id,
        name: i.name,
        sku: i.sku,
        stockQty: i.stockQty,
        minStock: i.minStock,
        unit: i.unit,
        supplierName: i.supplier?.name ?? null,
        supplierPhone: i.supplier?.phone ?? null,
      }));
    const stockValue = supplyItems.reduce(
      (sum, i) => sum + i.stockQty * i.unitCost,
      0
    );

    // ===== CRM: relasi tamu =====
    const stayCountByGuest = new Map<string, number>();
    for (const r of checkedOut) {
      stayCountByGuest.set(r.guestId, (stayCountByGuest.get(r.guestId) ?? 0) + 1);
    }
    const repeatGuests = [...stayCountByGuest.values()].filter((n) => n >= 2).length;
    const avgRating =
      feedbacks.length > 0
        ? feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length
        : 0;
    const aspectAverages = ["Kebersihan", "Pelayanan", "Kenyamanan", "Nilai Harga"].map(
      (aspect) => {
        const list = feedbacks.filter((f) => f.aspect === aspect);
        return {
          aspect,
          average: list.length
            ? list.reduce((s, f) => s + f.rating, 0) / list.length
            : 0,
          count: list.length,
        };
      }
    );

    // ===== Integrasi antar-modul (angka nyata lintas sistem) =====
    // Tamu GOLD yang akan datang -> kandidat upgrade kamar (CRM -> ERP)
    const goldGuestIds = new Set(
      [...stayCountByGuest.entries()].filter(([, n]) => n >= 5).map(([id]) => id)
    );
    const upcomingGoldStays = pendingBookings.filter((r) =>
      goldGuestIds.has(r.guestId)
    ).length;
    // Kamar DIRTY menunggu dibersihkan -> akan mengonsumsi stok amenities (ERP -> SCM)
    const dirtyRoomsAwaitingSupply = roomStatus.DIRTY;
    // Piutang tamu aktif -> kandidat follow-up pembayaran WA (ERP -> CRM)
    const unpaidActiveStays = activeStays.filter(
      (r) => r.remainingBalance > 0
    ).length;

    return NextResponse.json({
      todayISO,
      erp: {
        totalRooms: rooms.length,
        activeStays: activeStays.length,
        pendingBookings: pendingBookings.length,
        checkedOut: checkedOut.length,
        totalGuests: guests.length,
        monthRevenue,
        outstandingDebt,
        roomStatus,
      },
      scm: {
        totalItems: supplyItems.length,
        lowStockCount: supplyItems.filter((i) => i.stockQty <= i.minStock).length,
        lowStockItems,
        openPurchaseOrders: purchaseOrders.length,
        openPoValue: purchaseOrders.reduce((s, po) => s + po.totalCost, 0),
        stockValue,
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
        upcomingGoldStays,
        dirtyRoomsAwaitingSupply,
        unpaidActiveStays,
      },
    });
  } catch (error) {
    console.error("[GET /api/erp/integrasi] Error:", error);
    return NextResponse.json(
      { error: "Gagal memuat ringkasan integrasi ERP-SCM-CRM." },
      { status: 500 }
    );
  }
}
