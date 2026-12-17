import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { format } from "date-fns";

export async function GET() {
  await connection();
  try {
    const purchaseOrders = await prisma.purchaseOrder.findMany({
      include: {
        supplier: { select: { id: true, name: true, phone: true } },
        item: { select: { id: true, name: true, sku: true, unit: true } },
      },
      orderBy: { orderedAt: "desc" },
    });

    return NextResponse.json({ purchaseOrders });
  } catch (error) {
    console.error("[GET /api/scm/purchase-orders] Error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar pesanan pembelian." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      supplierId?: string;
      itemId?: string;
      quantity?: number;
      notes?: string;
    };

    if (!body.supplierId || !body.itemId) {
      return NextResponse.json(
        { error: "Supplier dan barang wajib dipilih." },
        { status: 400 }
      );
    }
    const quantity = Math.round(body.quantity ?? 0);
    if (quantity <= 0) {
      return NextResponse.json(
        { error: "Jumlah pesanan harus lebih dari 0." },
        { status: 400 }
      );
    }

    const item = await prisma.supplyItem.findUnique({
      where: { id: body.itemId },
    });
    if (!item) {
      return NextResponse.json(
        { error: "Barang tidak ditemukan." },
        { status: 404 }
      );
    }

    const todayStamp = format(new Date(), "yyyyMMdd");
    const poCount = await prisma.purchaseOrder.count();
    const code = `PGH-PO-${todayStamp}-${String(poCount + 1).padStart(3, "0")}`;

    const created = await prisma.purchaseOrder.create({
      data: {
        code,
        supplierId: body.supplierId,
        itemId: body.itemId,
        quantity,
        totalCost: quantity * item.unitCost,
        status: "DIPESAN",
        notes: body.notes || null,
      },
      include: {
        supplier: { select: { id: true, name: true, phone: true } },
        item: { select: { id: true, name: true, sku: true, unit: true } },
      },
    });

    return NextResponse.json({ purchaseOrder: created }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/scm/purchase-orders] Error:", error);
    return NextResponse.json(
      { error: "Gagal membuat pesanan pembelian." },
      { status: 500 }
    );
  }
}
