import { NextRequest, NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

// PATCH: tandai interaksi selesai (DONE) atau buka kembali (OPEN)
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const prisma = await getPrisma();
    const { id } = await context.params;
    const body = (await request.json()) as { status?: string };

    if (!body.status || !["OPEN", "DONE"].includes(body.status)) {
      return NextResponse.json(
        { error: "Status interaksi tidak valid (OPEN, DONE)." },
        { status: 400 }
      );
    }

    const interaction = await prisma.guestInteraction.findUnique({
      where: { id },
    });
    if (!interaction) {
      return NextResponse.json(
        { error: "Interaksi tidak ditemukan." },
        { status: 404 }
      );
    }

    const updated = await prisma.guestInteraction.update({
      where: { id },
      data: {
        status: body.status,
        resolvedAt: body.status === "DONE" ? new Date() : null,
      },
      include: { guest: { select: { id: true, fullName: true, phone: true } } },
    });

    return NextResponse.json({ interaction: updated });
  } catch (error) {
    console.error("[PATCH /api/crm/interactions/[id]] Error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status interaksi." },
      { status: 500 }
    );
  }
}
