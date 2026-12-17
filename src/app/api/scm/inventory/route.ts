import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";

const ITEM_CATEGORIES = [
  "Amenities",
  "Linen",
  "F&B",
  "Kebersihan",
  "Maintenance",
];

export async function GET() {
  await connection();
  try {
    const items = await prisma.supplyItem.findMany({
      include: {
        supplier: { select: { id: true, name: true, phone: true } },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ items });
  } catch (error) {
    console.error("[GET /api/scm/inventory] Error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar stok barang." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string;
      sku?: string;
      category?: string;
      unit?: string;
      stockQty?: number;
      minStock?: number;
      unitCost?: number;
      supplierId?: string | null;
      notes?: string;
    };

    if (!body.name || !body.sku || !body.category || !body.unit) {
      return NextResponse.json(
        { error: "Nama, SKU, kategori, dan satuan barang wajib diisi." },
        { status: 400 }
      );
    }
    if (!ITEM_CATEGORIES.includes(body.category)) {
      return NextResponse.json(
        {
          error:
            "Kategori tidak valid (Amenities, Linen, F&B, Kebersihan, Maintenance).",
        },
        { status: 400 }
      );
    }

    const existingSku = await prisma.supplyItem.findUnique({
      where: { sku: body.sku },
    });
    if (existingSku) {
      return NextResponse.json(
        { error: `SKU "${body.sku}" sudah dipakai barang lain.` },
        { status: 409 }
      );
    }

    const created = await prisma.supplyItem.create({
      data: {
        name: body.name,
        sku: body.sku,
        category: body.category,
        unit: body.unit,
        stockQty: Math.max(0, Math.round(body.stockQty ?? 0)),
        minStock: Math.max(0, Math.round(body.minStock ?? 10)),
        unitCost: Math.max(0, Math.round(body.unitCost ?? 0)),
        supplierId: body.supplierId || null,
        notes: body.notes || null,
      },
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/scm/inventory] Error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan barang baru." },
      { status: 500 }
    );
  }
}
