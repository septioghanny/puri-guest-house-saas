import { NextRequest, NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";

const VALID_HOUSEKEEPING = new Set(["READY", "DIRTY", "CLEANING"]);

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const prisma = await getPrisma();
    const { id } = await context.params;
    const body = (await request.json()) as {
      housekeepingStatus?: string;
      pricePerNight?: number;
      subtitle?: string;
      address?: string;
      facilities?: string;
      capacityLabel?: string;
      notes?: string;
    };

    if (
      body.housekeepingStatus &&
      !VALID_HOUSEKEEPING.has(body.housekeepingStatus)
    ) {
      return NextResponse.json(
        { error: "Status kebersihan tidak valid (READY, DIRTY, CLEANING)." },
        { status: 400 }
      );
    }

    if (body.pricePerNight !== undefined) {
      const price = Math.round(Number(body.pricePerNight));
      if (!Number.isFinite(price) || price < 50000) {
        return NextResponse.json(
          { error: "Tarif per malam harus berupa angka valid minimal Rp50.000." },
          { status: 400 }
        );
      }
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
        ...(body.pricePerNight !== undefined
          ? { pricePerNight: Math.round(Number(body.pricePerNight)) }
          : {}),
        ...(typeof body.subtitle === "string"
          ? { subtitle: body.subtitle.trim() }
          : {}),
        ...(typeof body.address === "string"
          ? { address: body.address.trim() }
          : {}),
        ...(typeof body.facilities === "string"
          ? { facilities: body.facilities.trim() }
          : {}),
        ...(typeof body.capacityLabel === "string"
          ? { capacityLabel: body.capacityLabel.trim() }
          : {}),
        ...(typeof body.notes === "string" ? { notes: body.notes.trim() } : {}),
      },
    });

    return NextResponse.json({ room: updated });
  } catch (error) {
    console.error("[PATCH /api/rooms/[id]] Error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui data unit guest house." },
      { status: 500 }
    );
  }
}
