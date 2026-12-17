import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";

const ASPECTS = ["Kebersihan", "Pelayanan", "Kenyamanan", "Nilai Harga"];

// GET: seluruh feedback tamu + statistik loyalitas per tamu (dihitung dari
// riwayat reservasi ERP — bukti integrasi CRM <- ERP).
export async function GET() {
  await connection();
  try {
    const [feedbacks, guests, reservations] = await Promise.all([
      prisma.guestFeedback.findMany({
        include: {
          guest: { select: { id: true, fullName: true } },
          reservation: {
            select: { id: true, bookingCode: true, checkOutDate: true },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.guest.findMany({
        include: {
          reservations: {
            select: {
              stayStatus: true,
              totalAmount: true,
              paidAmount: true,
              checkOutDate: true,
            },
          },
        },
        orderBy: { fullName: "asc" },
      }),
      prisma.reservation.findMany({
        include: { guest: { select: { fullName: true } } },
        orderBy: { checkOutDate: "desc" },
        take: 50,
      }),
    ]);

    const guestStats = guests.map((g) => {
      const completed = g.reservations.filter((r) => r.stayStatus === "CHECKED_OUT");
      const stays = completed.length;
      const totalSpend = completed.reduce((sum, r) => sum + r.paidAmount, 0);
      const lastStay =
        completed
          .map((r) => r.checkOutDate)
          .sort()
          .at(-1) ?? null;

      // Tier loyalitas berbasis jumlah kunjungan selesai (CRM)
      const tier = stays >= 5 ? "GOLD" : stays >= 3 ? "SILVER" : stays >= 1 ? "REGULER" : "BARU";

      return {
        id: g.id,
        fullName: g.fullName,
        phone: g.phone,
        email: g.email,
        stayCount: stays,
        totalSpend,
        lastStay,
        tier,
      };
    });

    return NextResponse.json({
      feedbacks,
      guests: guestStats,
      reservations: reservations.map((r) => ({
        id: r.id,
        bookingCode: r.bookingCode,
        guestName: r.guest.fullName,
        checkOutDate: r.checkOutDate,
        stayStatus: r.stayStatus,
      })),
    });
  } catch (error) {
    console.error("[GET /api/crm/feedback] Error:", error);
    return NextResponse.json(
      { error: "Gagal memuat data feedback & loyalitas tamu." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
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
        { error: "Aspek tidak valid (Kebersihan, Pelayanan, Kenyamanan, Nilai Harga)." },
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
          select: { id: true, bookingCode: true, checkOutDate: true },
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
