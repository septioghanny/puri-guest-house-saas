import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const VALID_HOUSEKEEPING = new Set(["READY", "DIRTY", "CLEANING"]);

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      housekeepingStatus?: string;
      notes?: string;
    };

    if (
      body.housekeepingStatus &&
      !VALID_HOUSEKEEPING.has(body.housekeepingStatus)
    ) {
      return NextResponse.json(
        { error: "Status housekeeping tidak valid (READY, DIRTY, CLEANING)." },
        { status: 400 }
      );
    }

    const updated = await prisma.room.update({
      where: { id },
      data: {
        ...(body.housekeepingStatus
          ? {
              housekeepingStatus: body.housekeepingStatus,
              ...(body.housekeepingStatus === "READY"
                ? { lastCleanedAt: new Date() }
                : {}),
            }
          : {}),
        ...(typeof body.notes === "string" ? { notes: body.notes } : {}),
      },
    });

    return NextResponse.json({ room: updated });
  } catch (error) {
    console.error("[PATCH /api/rooms/[id]] Error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status kamar." },
      { status: 500 }
    );
  }
}
