import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { LISTING_EXPIRY_DAYS } from "@/app/lib/marketplace/constants";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const productId = searchParams.get("productId");

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (productId) where.productId = productId;

    const listings = await prisma.listing.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      include: {
        product: { select: { id: true, name: true, category: true, photos: { take: 1, orderBy: [{ isPrimary: "desc" }, { order: "asc" }] } } },
        scheduleEntries: { orderBy: { scheduledFor: "asc" }, take: 1 },
      },
    });

    return NextResponse.json({ listings });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { productId, title, description } = body;

    if (!productId || !title || !description) {
      return NextResponse.json(
        { error: "productId, title, and description are required" },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

    const listing = await prisma.listing.create({
      data: {
        productId,
        templateId: body.templateId || product.templateId || null,
        title,
        description,
        shortDescription: body.shortDescription || null,
        bulletPoints: body.bulletPoints ? JSON.stringify(body.bulletPoints) : null,
        keywords: body.keywords ? JSON.stringify(body.keywords) : null,
        callToAction: body.callToAction || null,
        price: body.price !== undefined ? Number(body.price) : product.price,
        status: body.status || "draft",
        expiresAt: new Date(Date.now() + LISTING_EXPIRY_DAYS * 24 * 60 * 60 * 1000),
      },
    });

    return NextResponse.json({ listing }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
