import type { Prisma } from "@/generated/prisma";
import { format } from "date-fns";

export function computePaymentStatus(
  totalAmount: number,
  paidAmount: number
): "BELUM_BAYAR" | "DP_MASUK" | "LUNAS" {
  if (paidAmount >= totalAmount && totalAmount > 0) {
    return "LUNAS";
  }
  if (paidAmount > 0) {
    return "DP_MASUK";
  }
  return "BELUM_BAYAR";
}

export function generateBookingCode(): string {
  const datePart = format(new Date(), "yyyyMMdd");
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `PGH-${datePart}-${rand}`;
}

/**
 * STRICT ANTI-DOUBLE BOOKING VALIDATION
 * Memeriksa apakah kamar sudah terisi/dipesan pada rentang tanggal yang bertabrakan:
 * (newCheckIn < existingCheckOut && newCheckOut > existingCheckIn)
 * Mengabaikan reservasi yang berstatus CANCELLED atau CHECKED_OUT.
 */
export async function findConflictingReservation(
  tx: Prisma.TransactionClient,
  params: {
    roomId: string;
    checkInDate: string;
    checkOutDate: string;
    excludeReservationId?: string;
  }
) {
  return tx.reservation.findFirst({
    where: {
      roomId: params.roomId,
      stayStatus: {
        in: ["BOOKED", "CHECKED_IN"],
      },
      ...(params.excludeReservationId
        ? { id: { not: params.excludeReservationId } }
        : {}),
      checkInDate: { lt: params.checkOutDate },
      checkOutDate: { gt: params.checkInDate },
    },
    include: {
      guest: { select: { fullName: true } },
      room: { select: { name: true, number: true } },
    },
  });
}

/**
 * Menghitung ulang paidAmount, remainingBalance, dan paymentStatus
 * berdasarkan total pembayaran valid yang tercatat pada buku kas (Payment Ledger).
 */
export async function recalculateReservationPayments(
  tx: Prisma.TransactionClient,
  reservationId: string
) {
  const reservation = await tx.reservation.findUnique({
    where: { id: reservationId },
    include: { payments: true },
  });

  if (!reservation) {
    throw new Error("Reservasi tidak ditemukan.");
  }

  const paidAmount = reservation.payments.reduce((sum, p) => sum + p.amount, 0);
  const remainingBalance = Math.max(0, reservation.totalAmount - paidAmount);
  const paymentStatus = computePaymentStatus(reservation.totalAmount, paidAmount);

  return tx.reservation.update({
    where: { id: reservationId },
    data: {
      paidAmount,
      remainingBalance,
      paymentStatus,
    },
    include: {
      room: true,
      guest: true,
      payments: { orderBy: { paidAt: "desc" } },
    },
  });
}
