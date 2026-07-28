import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";
import { LISTING_EXPIRY_DAYS } from "@/app/lib/marketplace/constants";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const listing = await prisma.listing.findUnique({
    where: { id },
    include: { product: true, scheduleEntries: { orderBy: { scheduledFor: "asc" } } },
  });
  if (!listing) return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  return NextResponse.json({ listing });
}

const EDITABLE_FIELDS = [
  "title",
  "description",
  "shortDescription",
  "callToAction",
  "price",
] as const;

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const body = await req.json();
    const existing = await prisma.listing.findUnique({ where: { id }, include: { product: true } });
    if (!existing) return NextResponse.json({ error: "Listing not found" }, { status: 404 });

    const data: Record<string, unknown> = {};
    for (const field of EDITABLE_FIELDS) {
      if (field in body) data[field] = body[field];
    }
    if ("price" in data) data.price = Number(data.price);
    if ("bulletPoints" in body) data.bulletPoints = JSON.stringify(body.bulletPoints);
    if ("keywords" in body) data.keywords = JSON.stringify(body.keywords);

    const now = new Date();

    if (body.action === "renew") {
      data.lastRenewedAt = now;
      data.expiresAt = new Date(now.getTime() + LISTING_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
    }

    if (body.status && body.status !== existing.status) {
      data.status = body.status;

      if (body.status === "active") {
        if (!existing.publishedAt) data.publishedAt = now;
        data.lastRenewedAt = now;
        data.expiresAt = new Date(now.getTime() + LISTING_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
      }

      if (body.status === "sold" && existing.status !== "sold") {
        data.soldAt = now;
        data.soldPrice = body.soldPrice !== undefined ? Number(body.soldPrice) : existing.price;

        const newCount = Math.max(0, existing.product.inventoryCount - 1);
        await prisma.product.update({
          where: { id: existing.productId },
          data: {
            inventoryCount: newCount,
            inventoryStatus: newCount === 0 ? "sold" : existing.product.inventoryStatus,
          },
        });
        await prisma.inventoryLog.create({
          data: { productId: existing.productId, change: -1, reason: "listing_sold" },
        });
      }
    }

    const listing = await prisma.listing.update({ where: { id }, data });
    return NextResponse.json({ listing });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    await prisma.listing.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
