import { NextRequest, NextResponse, connection } from "next/server";
import { getPrisma } from "@/lib/prisma";

const INTERACTION_TYPES = ["FOLLOW_UP", "KOMPLAIN", "APRESIASI", "PROMO"];
const CHANNELS = ["WhatsApp", "Telepon", "Email"];

export async function GET() {
  await connection();
  try {
    const prisma = await getPrisma();
    const [interactions, guests] = await Promise.all([
      prisma.guestInteraction.findMany({
        include: { guest: { select: { id: true, fullName: true, phone: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.guest.findMany({
        select: { id: true, fullName: true, phone: true },
        orderBy: { fullName: "asc" },
      }),
    ]);

    return NextResponse.json({ interactions, guests });
  } catch (error) {
    console.error("[GET /api/crm/interactions] Error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar interaksi tamu." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const prisma = await getPrisma();
    const body = (await request.json()) as {
      guestId?: string;
      type?: string;
      channel?: string;
      summary?: string;
      followUpAt?: string;
    };

    if (!body.guestId || !body.type || !body.summary) {
      return NextResponse.json(
        { error: "Tamu, jenis interaksi, dan ringkasan wajib diisi." },
        { status: 400 }
      );
    }
    if (!INTERACTION_TYPES.includes(body.type)) {
      return NextResponse.json(
        { error: "Jenis interaksi tidak valid (FOLLOW_UP, KOMPLAIN, APRESIASI, PROMO)." },
        { status: 400 }
      );
    }
    if (body.channel && !CHANNELS.includes(body.channel)) {
      return NextResponse.json(
        { error: "Kanal tidak valid (WhatsApp, Telepon, Email)." },
        { status: 400 }
      );
    }

    const guest = await prisma.guest.findUnique({ where: { id: body.guestId } });
    if (!guest) {
      return NextResponse.json(
        { error: "Tamu tidak ditemukan." },
        { status: 404 }
      );
    }

    const created = await prisma.guestInteraction.create({
      data: {
        guestId: guest.id,
        type: body.type,
        channel: body.channel || "WhatsApp",
        summary: body.summary.trim(),
        followUpAt: body.followUpAt ? new Date(body.followUpAt) : null,
      },
      include: { guest: { select: { id: true, fullName: true, phone: true } } },
    });

    return NextResponse.json({ interaction: created }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/crm/interactions] Error:", error);
    return NextResponse.json(
      { error: "Gagal mencatat interaksi tamu." },
      { status: 500 }
    );
  }
}
