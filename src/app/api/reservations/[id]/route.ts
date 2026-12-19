import { NextRequest, NextResponse, connection } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { formatDateTimeID, formatRupiah } from "@/lib/format";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  await connection();
  try {
    const prisma = await getPrisma();
    const { id } = await context.params;
    const reservation = await prisma.reservation.findFirst({
      where: {
        OR: [{ id }, { bookingCode: id }],
      },
      include: {
        room: true,
        guest: {
          include: {
            reservations: {
              select: { id: true, stayStatus: true, totalAmount: true },
            },
          },
        },
        payments: {
          orderBy: { paidAt: "desc" },
        },
      },
    });

    if (!reservation) {
      return NextResponse.json(
        { error: "Data reservasi tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ reservation });
  } catch (error) {
    console.error("[GET /api/reservations/[id]] Error:", error);
    return NextResponse.json(
      { error: "Gagal memuat detail reservasi." },
      { status: 500 }
    );
  }
}

interface PatchReservationBody {
  action: "CHECK_IN" | "CHECK_OUT" | "CANCEL" | "UPDATE_NOTES";
  overrideReason?: string;
  notes?: string;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const prisma = await getPrisma();
    const { id } = await context.params;
    const body = (await request.json()) as PatchReservationBody;

    const existing = await prisma.reservation.findUnique({
      where: { id },
      include: { room: true, guest: true, payments: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Reservasi tidak ditemukan." },
        { status: 404 }
      );
    }

    if (body.action === "CHECK_IN") {
      if (existing.stayStatus !== "BOOKED") {
        return NextResponse.json(
          { error: `Reservasi berstatus ${existing.stayStatus}, tidak bisa Check-In.` },
          { status: 400 }
        );
      }

      // CRITICAL BUSINESS RULE: CHECK-IN PAYMENT GATE
      if (existing.remainingBalance > 0) {
        const reason = body.overrideReason?.trim() || "";
        if (reason.length < 3) {
          return NextResponse.json(
            {
              code: "PAYMENT_GATE_BLOCKED",
              remainingBalance: existing.remainingBalance,
              error: `PERINGATAN PEMBAYARAN! Tamu masih memiliki sisa tagihan ${formatRupiah(
                existing.remainingBalance
              )}. Wajib catat pelunasan atau isi alasan khusus override.`,
            },
            { status: 400 }
          );
        }

        const auditLine = `[OVERRIDE CHECK-IN ${formatDateTimeID(
          new Date()
        )}] Sisa tagihan ${formatRupiah(
          existing.remainingBalance
        )} — Alasan: ${reason}`;

        const combinedNotes = existing.notes
          ? `${existing.notes}\n${auditLine}`
          : auditLine;

        const updated = await prisma.reservation.update({
          where: { id: existing.id },
          data: {
            stayStatus: "CHECKED_IN",
            checkedInAt: new Date(),
            checkInOverrideReason: reason,
            notes: combinedNotes,
          },
          include: {
            room: true,
            guest: true,
            payments: { orderBy: { paidAt: "desc" } },
          },
        });

        return NextResponse.json({
          reservation: updated,
          overrideRecorded: true,
          message: "Check-In berhasil diproses dengan catatan alasan khusus.",
        });
      }

      // Pembayaran sudah LUNAS -> Check-In normal
      const updated = await prisma.reservation.update({
        where: { id: existing.id },
        data: {
          stayStatus: "CHECKED_IN",
          checkedInAt: new Date(),
        },
        include: {
          room: true,
          guest: true,
          payments: { orderBy: { paidAt: "desc" } },
        },
      });

      return NextResponse.json({
        reservation: updated,
        message: "Tamu berhasil Check-In.",
      });
    }

    if (body.action === "CHECK_OUT") {
      if (existing.stayStatus !== "CHECKED_IN") {
        return NextResponse.json(
          { error: "Hanya tamu yang sedang menginap (CHECKED_IN) yang bisa Check-Out." },
          { status: 400 }
        );
      }

      // AUTO-TRIGGER HOUSEKEEPING: Kamar otomatis berubah menjadi DIRTY
      const updated = await prisma.$transaction(async (tx) => {
        await tx.room.update({
          where: { id: existing.roomId },
          data: { housekeepingStatus: "DIRTY" },
        });

        return tx.reservation.update({
          where: { id: existing.id },
          data: {
            stayStatus: "CHECKED_OUT",
            checkedOutAt: new Date(),
          },
          include: {
            room: true,
            guest: true,
            payments: { orderBy: { paidAt: "desc" } },
          },
        });
      });

      return NextResponse.json({
        reservation: updated,
        message: `Check-Out berhasil! ${existing.room.name} otomatis ditandai KOTOR (DIRTY) di halaman Unit & Kebersihan.`,
      });
    }

    if (body.action === "CANCEL") {
      const updated = await prisma.reservation.update({
        where: { id: existing.id },
        data: {
          stayStatus: "CANCELLED",
        },
        include: {
          room: true,
          guest: true,
          payments: { orderBy: { paidAt: "desc" } },
        },
      });

      return NextResponse.json({
        reservation: updated,
        message: "Reservasi dibatalkan dan jadwal unit dibuka kembali.",
      });
    }

    if (body.action === "UPDATE_NOTES") {
      const updated = await prisma.reservation.update({
        where: { id: existing.id },
        data: { notes: body.notes?.trim() || null },
        include: {
          room: true,
          guest: true,
          payments: { orderBy: { paidAt: "desc" } },
        },
      });

      return NextResponse.json({ reservation: updated });
    }

    return NextResponse.json({ error: "Aksi tidak dikenali." }, { status: 400 });
  } catch (error) {
    console.error("[PATCH /api/reservations/[id]] Error:", error);
    return NextResponse.json(
      { error: "Gagal memproses pembaruan reservasi." },
      { status: 500 }
    );
  }
}
