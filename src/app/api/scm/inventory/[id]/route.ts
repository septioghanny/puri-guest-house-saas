import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// PATCH: penyesuaian stok (pemakaian/pengadaan manual) & edit data barang
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      delta?: number;
      name?: string;
      minStock?: number;
      unitCost?: number;
      supplierId?: string | null;
      notes?: string;
    };

    const item = await prisma.supplyItem.findUnique({ where: { id } });
    if (!item) {
      return NextResponse.json(
        { error: "Barang tidak ditemukan." },
        { status: 404 }
      );
    }

    let nextStock = item.stockQty;
    if (typeof body.delta === "number" && body.delta !== 0) {
      nextStock = Math.max(0, item.stockQty + Math.round(body.delta));
    }

    const updated = await prisma.supplyItem.update({
      where: { id },
      data: {
        ...(typeof body.delta === "number" && body.delta !== 0
          ? { stockQty: nextStock }
          : {}),
        ...(typeof body.name === "string" && body.name.trim()
          ? { name: body.name.trim() }
          : {}),
        ...(typeof body.minStock === "number"
          ? { minStock: Math.max(0, Math.round(body.minStock)) }
          : {}),
        ...(typeof body.unitCost === "number"
          ? { unitCost: Math.max(0, Math.round(body.unitCost)) }
          : {}),
        ...(body.supplierId !== undefined
          ? { supplierId: body.supplierId || null }
          : {}),
        ...(typeof body.notes === "string" ? { notes: body.notes } : {}),
      },
    });

    return NextResponse.json({ item: updated });
  } catch (error) {
    console.error("[PATCH /api/scm/inventory/[id]] Error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui data barang." },
      { status: 500 }
    );
  }
}
