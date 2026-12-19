import { NextRequest, NextResponse, connection } from "next/server";
import { getPrisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  await connection();
  const q = request.nextUrl.searchParams.get("q")?.trim().toLowerCase() || "";

  try {
    const prisma = await getPrisma();
    const guests = await prisma.guest.findMany({
      include: {
        reservations: {
          include: {
            room: { select: { name: true, number: true, type: true } },
          },
          orderBy: { checkInDate: "desc" },
        },
      },
      orderBy: { fullName: "asc" },
    });

    const enriched = guests
      .map((guest) => {
        const validStays = guest.reservations.filter(
          (r) => r.stayStatus !== "CANCELLED"
        );
        const totalStays = validStays.length;
        const totalSpent = validStays.reduce((sum, r) => sum + r.paidAmount, 0);
        const totalBilled = validStays.reduce((sum, r) => sum + r.totalAmount, 0);
        const outstandingBalance = validStays.reduce(
          (sum, r) => sum + r.remainingBalance,
          0
        );
        const latestReservation = validStays[0] || null;

        return {
          id: guest.id,
          fullName: guest.fullName,
          phone: guest.phone,
          idNumber: guest.idNumber,
          email: guest.email,
          notes: guest.notes,
          createdAt: guest.createdAt,
          totalStays,
          totalSpent,
          totalBilled,
          outstandingBalance,
          latestReservation,
          reservations: guest.reservations,
        };
      })
      .filter((g) => {
        if (!q) return true;
        return (
          g.fullName.toLowerCase().includes(q) ||
          g.phone.toLowerCase().includes(q) ||
          (g.notes && g.notes.toLowerCase().includes(q))
        );
      });

    return NextResponse.json({ guests: enriched });
  } catch (error) {
    console.error("[GET /api/guests] Error:", error);
    return NextResponse.json(
      { error: "Gagal memuat direktori tamu." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const prisma = await getPrisma();
    const body = (await request.json()) as {
      fullName: string;
      phone: string;
      idNumber?: string;
      email?: string;
      notes?: string;
    };

    const fullName = body.fullName?.trim();
    const phone = body.phone?.trim();

    if (!fullName || !phone) {
      return NextResponse.json(
        { error: "Nama lengkap dan nomor WhatsApp wajib diisi." },
        { status: 400 }
      );
    }

    const existing = await prisma.guest.findUnique({ where: { phone } });
    if (existing) {
      return NextResponse.json(
        { error: `Nomor WhatsApp ${phone} sudah terdaftar atas nama ${existing.fullName}.` },
        { status: 409 }
      );
    }

    const guest = await prisma.guest.create({
      data: {
        fullName,
        phone,
        idNumber: body.idNumber?.trim() || null,
        email: body.email?.trim() || null,
        notes: body.notes?.trim() || null,
      },
    });

    return NextResponse.json({ guest }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/guests] Error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan data tamu baru." },
      { status: 500 }
    );
  }
}
