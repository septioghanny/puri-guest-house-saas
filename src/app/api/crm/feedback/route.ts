import { NextRequest, NextResponse, connection } from "next/server";
import { getPrisma } from "@/lib/prisma";

const ASPECTS = ["Kebersihan", "Pelayanan", "Kenyamanan", "Nilai Harga"];

// GET: Data terpadu CRM (feedback, statistik loyalitas, direktori tamu, dan riwayat reservasi)
// Dihitung langsung dari tabel Guest, Reservation, dan Payment agar 100% sinkron dengan ERP.
export async function GET() {
  await connection();
  try {
    const prisma = await getPrisma();
    const [feedbacks, guests, reservations] = await Promise.all([
      prisma.guestFeedback.findMany({
        include: {
          guest: { select: { id: true, fullName: true } },
          reservation: {
            select: {
              id: true,
              bookingCode: true,
              checkOutDate: true,
              room: { select: { name: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.guest.findMany({
        include: {
          reservations: {
            include: {
              room: {
                select: {
                  name: true,
                  number: true,
                  type: true,
                  address: true,
                },
              },
            },
            orderBy: { checkInDate: "desc" },
          },
        },
        orderBy: { fullName: "asc" },
      }),
      prisma.reservation.findMany({
        where: { stayStatus: { not: "CANCELLED" } },
        include: {
          guest: { select: { fullName: true } },
          room: { select: { name: true } },
        },
        orderBy: { checkOutDate: "desc" },
        take: 50,
      }),
    ]);

    const guestStats = guests.map((g) => {
      const validStays = g.reservations.filter(
        (r) => r.stayStatus !== "CANCELLED"
      );
      const completed = validStays.filter(
        (r) => r.stayStatus === "CHECKED_OUT"
      );
      const totalStays = validStays.length;
      const completedStays = completed.length;
      const totalSpend = validStays.reduce((sum, r) => sum + r.paidAmount, 0);
      const outstandingBalance = validStays.reduce(
        (sum, r) => sum + r.remainingBalance,
        0
      );
      const lastStay =
        validStays
          .map((r) => r.checkInDate)
          .sort()
          .at(-1) ?? null;

      // Tier loyalitas berbasis jumlah total reservasi aktif/selesai untuk properti butik 2 unit
      const tier =
        totalStays >= 3
          ? "GOLD"
          : totalStays === 2
            ? "SILVER"
            : totalStays === 1
              ? "REGULER"
              : "BARU";

      return {
        id: g.id,
        fullName: g.fullName,
        phone: g.phone,
        email: g.email,
        notes: g.notes,
        stayCount: totalStays,
        completedStays,
        totalSpend,
        outstandingBalance,
        lastStay,
        tier,
        latestReservation: validStays[0] ?? null,
        reservations: g.reservations,
      };
    });

    return NextResponse.json({
      feedbacks,
      guests: guestStats,
      reservations: reservations.map((r) => ({
        id: r.id,
        bookingCode: r.bookingCode,
        guestName: r.guest.fullName,
        unitName: r.room.name,
        checkOutDate: r.checkOutDate,
        stayStatus: r.stayStatus,
      })),
    });
  } catch (error) {
    console.error("[GET /api/crm/feedback] Error:", error);
    return NextResponse.json(
      { error: "Gagal memuat data CRM & loyalitas tamu." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const prisma = await getPrisma();
    const body = (await request.json()) as {
      reservationId?: string;
      rating?: number;
      aspect?: string;
      comment?: string;
    };

    if (!body.reservationId || !body.rating || !body.aspect) {
      return NextResponse.json(
        { error: "Reservasi, rating, dan aspek wajib diisi." },
        { status: 400 }
      );
    }
    const rating = Math.round(body.rating);
    if (rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Rating harus di antara 1 dan 5." },
        { status: 400 }
      );
    }
    if (!ASPECTS.includes(body.aspect)) {
      return NextResponse.json(
        {
          error:
            "Aspek tidak valid (Kebersihan, Pelayanan, Kenyamanan, Nilai Harga).",
        },
        { status: 400 }
      );
    }

    const reservation = await prisma.reservation.findUnique({
      where: { id: body.reservationId },
      select: { id: true, guestId: true, stayStatus: true },
    });
    if (!reservation) {
      return NextResponse.json(
        { error: "Reservasi tidak ditemukan." },
        { status: 404 }
      );
    }

    const created = await prisma.guestFeedback.create({
      data: {
        reservationId: reservation.id,
        guestId: reservation.guestId,
        rating,
        aspect: body.aspect,
        comment: body.comment || null,
      },
      include: {
        guest: { select: { id: true, fullName: true } },
        reservation: {
          select: {
            id: true,
            bookingCode: true,
            checkOutDate: true,
            room: { select: { name: true } },
          },
        },
      },
    });

    return NextResponse.json({ feedback: created }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/crm/feedback] Error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan feedback tamu." },
      { status: 500 }
    );
  }
}
