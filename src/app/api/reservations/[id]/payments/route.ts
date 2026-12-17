import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { recalculateReservationPayments } from "@/lib/reservations";

const VALID_CATEGORIES = new Set(["DP", "PELUNASAN", "DEPOSIT"]);
const VALID_METHODS = new Set(["Transfer Bank", "QRIS", "Tunai"]);

async function persistDataUrlToPublicUploads(
  dataUrl: string,
  reservationId: string
): Promise<string | null> {
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
  if (!match) return null;

  const ext = match[1].toLowerCase() === "jpeg" ? "jpg" : match[1].toLowerCase();
  const base64Data = match[2];
  const buffer = Buffer.from(base64Data, "base64");

  // Batasi ukuran bukti transfer maks 4MB untuk keamanan demo lokal
  if (buffer.length > 4 * 1024 * 1024) {
    throw new Error("Ukuran gambar bukti transfer maksimal 4MB.");
  }

  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadsDir, { recursive: true });
  const filename = `bukti-${reservationId.slice(-6)}-${Date.now()}.${ext}`;
  await writeFile(path.join(uploadsDir, filename), buffer);

  return `/uploads/${filename}`;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      amount: number;
      category?: string;
      method?: string;
      referenceNo?: string;
      note?: string;
      proofDataUrl?: string;
    };

    const amount = Math.round(Number(body.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Nominal pembayaran harus lebih dari Rp0." },
        { status: 400 }
      );
    }

    const category =
      body.category && VALID_CATEGORIES.has(body.category)
        ? body.category
        : "DP";
    const method =
      body.method && VALID_METHODS.has(body.method)
        ? body.method
        : "Transfer Bank";

    const reservation = await prisma.reservation.findUnique({
      where: { id },
    });

    if (!reservation) {
      return NextResponse.json(
        { error: "Reservasi tidak ditemukan." },
        { status: 404 }
      );
    }

    let proofUrl: string | null = null;
    if (body.proofDataUrl && body.proofDataUrl.startsWith("data:image/")) {
      proofUrl = await persistDataUrlToPublicUploads(
        body.proofDataUrl,
        reservation.id
      );
    }

    const updatedReservation = await prisma.$transaction(async (tx) => {
      await tx.payment.create({
        data: {
          reservationId: reservation.id,
          amount,
          category,
          method,
          referenceNo: body.referenceNo?.trim() || null,
          note: body.note?.trim() || null,
          proofUrl,
        },
      });

      return recalculateReservationPayments(tx, reservation.id);
    });

    return NextResponse.json(
      {
        reservation: updatedReservation,
        message: "Pembayaran berhasil dicatat ke buku kas reservasi.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/reservations/[id]/payments] Error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Gagal mencatat pembayaran.",
      },
      { status: 500 }
    );
  }
}
