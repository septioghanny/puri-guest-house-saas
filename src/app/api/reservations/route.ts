import { NextRequest, NextResponse, connection } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { calculateNights, formatDateShortID } from "@/lib/format";
import {
  computePaymentStatus,
  findConflictingReservation,
  generateBookingCode,
} from "@/lib/reservations";

export async function GET(request: NextRequest) {
  await connection();
  const paymentStatus = request.nextUrl.searchParams.get("paymentStatus");
  const stayStatus = request.nextUrl.searchParams.get("stayStatus");
  const fromDate = request.nextUrl.searchParams.get("from");
  const toDate = request.nextUrl.searchParams.get("to");
  const search = request.nextUrl.searchParams.get("search")?.trim();

  try {
    const prisma = await getPrisma();
    const reservations = await prisma.reservation.findMany({
      where: {
        ...(paymentStatus && paymentStatus !== "ALL"
          ? { paymentStatus }
          : {}),
        ...(stayStatus && stayStatus !== "ALL"
          ? { stayStatus }
          : {}),
        ...(fromDate ? { checkOutDate: { gte: fromDate } } : {}),
        ...(toDate ? { checkInDate: { lte: toDate } } : {}),
      },
      include: {
        room: true,
        guest: true,
        payments: { orderBy: { paidAt: "desc" } },
      },
      orderBy: [{ checkInDate: "desc" }, { createdAt: "desc" }],
    });

    const filtered = search
      ? reservations.filter((r) => {
          const q = search.toLowerCase();
          return (
            r.bookingCode.toLowerCase().includes(q) ||
            r.guest.fullName.toLowerCase().includes(q) ||
            r.guest.phone.toLowerCase().includes(q) ||
            r.room.name.toLowerCase().includes(q) ||
            r.room.number.toLowerCase().includes(q)
          );
        })
      : reservations;

    const activeOnly = filtered.filter((r) => r.stayStatus !== "CANCELLED");
    const summary = {
      count: filtered.length,
      totalTagihan: activeOnly.reduce((sum, r) => sum + r.totalAmount, 0),
      totalTerbayar: activeOnly.reduce((sum, r) => sum + r.paidAmount, 0),
      totalSisaPiutang: activeOnly.reduce(
        (sum, r) => sum + r.remainingBalance,
        0
      ),
    };

    return NextResponse.json({ reservations: filtered, summary });
  } catch (error) {
    console.error("[GET /api/reservations] Error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar reservasi." },
      { status: 500 }
    );
  }
}

interface CreateReservationBody {
  roomId: string;
  checkInDate: string;
  checkOutDate: string;
  guestId?: string;
  newGuest?: {
    fullName: string;
    phone: string;
    notes?: string;
  };
  bookingSource?: string;
  notes?: string;
  initialDpAmount?: number;
  initialDpMethod?: string;
  initialDpReference?: string;
  initialDpNote?: string;
}

export async function POST(request: NextRequest) {
  try {
    const prisma = await getPrisma();
    const body = (await request.json()) as CreateReservationBody;

    if (!body.roomId || !body.checkInDate || !body.checkOutDate) {
      return NextResponse.json(
        { error: "Cabang Guest House, tanggal Check-In, dan tanggal Check-Out wajib diisi." },
        { status: 400 }
      );
    }

    const nights = calculateNights(body.checkInDate, body.checkOutDate);
    if (!Number.isFinite(nights) || nights < 1) {
      return NextResponse.json(
        { error: "Tanggal Check-Out harus minimal 1 malam setelah Check-In." },
        { status: 400 }
      );
    }

    const room = await prisma.room.findUnique({ where: { id: body.roomId } });
    if (!room) {
      return NextResponse.json(
        { error: "Unit / Cabang Guest House yang dipilih tidak ditemukan." },
        { status: 404 }
      );
    }

    const initialDp = Math.max(0, Math.round(Number(body.initialDpAmount || 0)));
    const totalAmount = nights * room.pricePerNight;

    if (initialDp > totalAmount) {
      return NextResponse.json(
        {
          error: `Nominal DP awal (Rp${initialDp.toLocaleString(
            "id-ID"
          )}) melebihi total tagihan (Rp${totalAmount.toLocaleString("id-ID")}).`,
        },
        { status: 400 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      // 1. STRICT ANTI-DOUBLE BOOKING VALIDATION
      const conflict = await findConflictingReservation(tx, {
        roomId: room.id,
        checkInDate: body.checkInDate,
        checkOutDate: body.checkOutDate,
      });

      if (conflict) {
        throw new Error(
          `DOUBLE_BOOKING::Jadwal bentrok! ${room.name} sudah dipesan penuh (Full House) oleh ${
            conflict.guest.fullName
          } (${conflict.bookingCode}) untuk tanggal ${formatDateShortID(
            conflict.checkInDate
          )} s/d ${formatDateShortID(
            conflict.checkOutDate
          )}. Silakan pilih cabang lain atau geser tanggal.`
        );
      }

      // 2. Resolve atau buat profil tamu baru
      let resolvedGuestId = body.guestId;
      if (!resolvedGuestId) {
        const fullName = body.newGuest?.fullName?.trim();
        const phone = body.newGuest?.phone?.trim();
        if (!fullName || !phone) {
          throw new Error(
            "VALIDATION::Pilih tamu yang sudah terdaftar atau isi Nama & No. WhatsApp tamu baru."
          );
        }

        const existingByPhone = await tx.guest.findUnique({
          where: { phone },
        });

        if (existingByPhone) {
          resolvedGuestId = existingByPhone.id;
        } else {
          const newGuest = await tx.guest.create({
            data: {
              fullName,
              phone,
              notes: body.newGuest?.notes?.trim() || null,
            },
          });
          resolvedGuestId = newGuest.id;
        }
      }

      const paidAmount = initialDp;
      const remainingBalance = Math.max(0, totalAmount - paidAmount);
      const paymentStatus = computePaymentStatus(totalAmount, paidAmount);
      const bookingCode = generateBookingCode();

      const reservation = await tx.reservation.create({
        data: {
          bookingCode,
          roomId: room.id,
          guestId: resolvedGuestId,
          checkInDate: body.checkInDate,
          checkOutDate: body.checkOutDate,
          nights,
          pricePerNight: room.pricePerNight,
          totalAmount,
          paidAmount,
          remainingBalance,
          paymentStatus,
          stayStatus: "BOOKED",
          bookingSource: body.bookingSource || "WhatsApp",
          notes: body.notes?.trim() || null,
          ...(initialDp > 0
            ? {
                payments: {
                  create: {
                    amount: initialDp,
                    category: initialDp >= totalAmount ? "PELUNASAN" : "DP",
                    method: body.initialDpMethod || "Transfer Bank",
                    referenceNo: body.initialDpReference?.trim() || null,
                    note:
                      body.initialDpNote?.trim() ||
                      (initialDp >= totalAmount
                        ? "Pembayaran lunas saat pembuatan reservasi"
                        : "DP awal saat pembuatan reservasi"),
                  },
                },
              }
            : {}),
        },
        include: {
          room: true,
          guest: true,
          payments: true,
        },
      });

      return reservation;
    });

    return NextResponse.json({ reservation: created }, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message.startsWith("DOUBLE_BOOKING::")) {
        return NextResponse.json(
          {
            code: "DOUBLE_BOOKING",
            error: error.message.replace("DOUBLE_BOOKING::", ""),
          },
          { status: 409 }
        );
      }
      if (error.message.startsWith("VALIDATION::")) {
        return NextResponse.json(
          { error: error.message.replace("VALIDATION::", "") },
          { status: 400 }
        );
      }
    }
    console.error("[POST /api/reservations] Error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan reservasi baru." },
      { status: 500 }
    );
  }
}
