import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.trim();
    const category = searchParams.get("category");
    const status = searchParams.get("status");
    const templateId = searchParams.get("templateId");

    const where: Record<string, unknown> = {};
    if (category) where.category = category;
    if (status) where.inventoryStatus = status;
    if (templateId) where.templateId = templateId;
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { sku: { contains: search } },
        { brand: { contains: search } },
        { tags: { contains: search } },
      ];
    }

    const products = await prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        photos: { orderBy: [{ isPrimary: "desc" }, { order: "asc" }], take: 1 },
        template: { select: { id: true, name: true } },
        listings: { select: { id: true, status: true } },
      },
    });

    return NextResponse.json({ products });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body.name || typeof body.name !== "string") {
      return NextResponse.json({ error: "Product name is required" }, { status: 400 });
    }
    if (!body.category || typeof body.category !== "string") {
      return NextResponse.json({ error: "Category is required" }, { status: 400 });
    }
    if (body.price === undefined || body.price === null || isNaN(Number(body.price))) {
      return NextResponse.json({ error: "A valid price is required" }, { status: 400 });
    }

    const product = await prisma.product.create({
      data: {
        name: body.name,
        category: body.category,
        sku: body.sku || null,
        condition: body.condition || "good",
        brand: body.brand || null,
        price: Number(body.price),
        minPrice: body.minPrice ? Number(body.minPrice) : null,
        description: body.description || null,
        tags: body.tags || null,
        inventoryCount: body.inventoryCount !== undefined ? Number(body.inventoryCount) : 1,
        inventoryStatus: body.inventoryStatus || "available",
        location: body.location || null,
        shippingAvailable: Boolean(body.shippingAvailable),
        pickupAvailable: body.pickupAvailable !== undefined ? Boolean(body.pickupAvailable) : true,
        notes: body.notes || null,
        templateId: body.templateId || null,
      },
    });

    return NextResponse.json({ product }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
