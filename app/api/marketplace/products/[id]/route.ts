import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        photos: { orderBy: [{ isPrimary: "desc" }, { order: "asc" }] },
        template: true,
        listings: { orderBy: { createdAt: "desc" } },
      },
    });
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });
    return NextResponse.json({ product });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

const EDITABLE_FIELDS = [
  "name",
  "category",
  "sku",
  "condition",
  "brand",
  "price",
  "minPrice",
  "description",
  "tags",
  "inventoryCount",
  "inventoryStatus",
  "location",
  "shippingAvailable",
  "pickupAvailable",
  "notes",
  "templateId",
] as const;

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const body = await req.json();
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Product not found" }, { status: 404 });

    const data: Record<string, unknown> = {};
    for (const field of EDITABLE_FIELDS) {
      if (field in body) data[field] = body[field];
    }
    if ("price" in data) data.price = Number(data.price);
    if ("minPrice" in data && data.minPrice !== null) data.minPrice = Number(data.minPrice);
    if ("inventoryCount" in data) data.inventoryCount = Number(data.inventoryCount);

    if (
      "inventoryCount" in data &&
      Number(data.inventoryCount) !== existing.inventoryCount
    ) {
      await prisma.inventoryLog.create({
        data: {
          productId: id,
          change: Number(data.inventoryCount) - existing.inventoryCount,
          reason: "manual_adjustment",
        },
      });
    }

    const product = await prisma.product.update({ where: { id }, data });
    return NextResponse.json({ product });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
