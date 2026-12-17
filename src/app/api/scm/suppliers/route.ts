import { NextRequest, NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  await connection();
  try {
    const suppliers = await prisma.supplier.findMany({
      include: {
        _count: { select: { supplyItems: true, purchaseOrders: true } },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ suppliers });
  } catch (error) {
    console.error("[GET /api/scm/suppliers] Error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar supplier." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string;
      category?: string;
      contactName?: string;
      phone?: string;
      email?: string;
      address?: string;
      notes?: string;
    };

    if (!body.name || !body.category) {
      return NextResponse.json(
        { error: "Nama dan kategori supplier wajib diisi." },
        { status: 400 }
      );
    }

    const created = await prisma.supplier.create({
      data: {
        name: body.name.trim(),
        category: body.category,
        contactName: body.contactName || null,
        phone: body.phone || null,
        email: body.email || null,
        address: body.address || null,
        notes: body.notes || null,
      },
    });

    return NextResponse.json({ supplier: created }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/scm/suppliers] Error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan supplier baru." },
      { status: 500 }
    );
  }
}
