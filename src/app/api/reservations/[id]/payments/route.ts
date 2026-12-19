import { NextRequest, NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { recalculateReservationPayments } from "@/lib/reservations";

const VALID_CATEGORIES = new Set(["DP", "PELUNASAN", "DEPOSIT"]);
const VALID_METHODS = new Set(["Transfer Bank", "QRIS", "Tunai"]);

// Batas ukuran base64 data URL bukti transfer (~1.5 MB) agar aman & ringan di Cloudflare D1
const MAX_PROOF_DATA_URL_LENGTH = 2_100_000;

function validateProofDataUrl(dataUrl: string): string {
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
  if (!match) {
    throw new Error("Format bukti transfer harus berupa gambar PNG, JPG, atau WebP.");
  }
  if (dataUrl.length > MAX_PROOF_DATA_URL_LENGTH) {
    throw new Error(
      "Ukuran gambar bukti transfer terlalu besar (maksimal ~1,5 MB agar optimal di database cloud)."
    );
  }
  return dataUrl;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const prisma = await getPrisma();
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

    // Cloudflare Workers memiliki filesystem read-only: simpan bukti transfer langsung
    // sebagai data URL (base64) tervalidasi di kolom database D1/SQLite.
    let proofUrl: string | null = null;
    if (body.proofDataUrl && body.proofDataUrl.trim().length > 0) {
      proofUrl = validateProofDataUrl(body.proofDataUrl.trim());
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
