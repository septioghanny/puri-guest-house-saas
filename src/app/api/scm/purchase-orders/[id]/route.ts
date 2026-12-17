import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const VALID_PO_STATUS = new Set(["DIPESAN", "DITERIMA", "DIBATALKAN"]);

// PATCH: ubah status PO. Saat DITERIMA, stok barang otomatis bertambah —
// inilah titik integrasi SCM -> ERP (pengadaan memperbarui inventori operasional).
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as { status?: string };

    if (!body.status || !VALID_PO_STATUS.has(body.status)) {
      return NextResponse.json(
        { error: "Status PO tidak valid (DIPESAN, DITERIMA, DIBATALKAN)." },
        { status: 400 }
      );
    }

    const po = await prisma.purchaseOrder.findUnique({ where: { id } });
    if (!po) {
      return NextResponse.json(
        { error: "Pesanan pembelian tidak ditemukan." },
        { status: 404 }
      );
    }
    if (po.status !== "DIPESAN") {
      return NextResponse.json(
        { error: `PO sudah berstatus ${po.status} dan tidak bisa diubah lagi.` },
        { status: 409 }
      );
    }

    if (body.status === "DITERIMA") {
      const [, updated] = await prisma.$transaction([
        prisma.supplyItem.update({
          where: { id: po.itemId },
          data: { stockQty: { increment: po.quantity } },
        }),
        prisma.purchaseOrder.update({
          where: { id },
          data: { status: "DITERIMA", receivedAt: new Date() },
        }),
      ]);
      return NextResponse.json({ purchaseOrder: updated });
    }

    const updated = await prisma.purchaseOrder.update({
      where: { id },
      data: { status: body.status },
    });

    return NextResponse.json({ purchaseOrder: updated });
  } catch (error) {
    console.error("[PATCH /api/scm/purchase-orders/[id]] Error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status pesanan pembelian." },
      { status: 500 }
    );
  }
}
