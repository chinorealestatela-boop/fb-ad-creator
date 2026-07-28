import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const where: Record<string, unknown> = {};
    if (status) where.status = status;

    const entries = await prisma.scheduleEntry.findMany({
      where,
      orderBy: { scheduledFor: "asc" },
      include: {
        listing: {
          include: { product: { select: { id: true, name: true, category: true } } },
        },
      },
    });

    return NextResponse.json({ entries });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { listingId, scheduledFor } = body;
    if (!listingId || !scheduledFor) {
      return NextResponse.json({ error: "listingId and scheduledFor are required" }, { status: 400 });
    }

    const listing = await prisma.listing.findUnique({ where: { id: listingId } });
    if (!listing) return NextResponse.json({ error: "Listing not found" }, { status: 404 });

    const entry = await prisma.scheduleEntry.create({
      data: {
        listingId,
        scheduledFor: new Date(scheduledFor),
        timezone: body.timezone || "America/Los_Angeles",
        randomizeWindowMinutes: body.randomizeWindowMinutes ? Number(body.randomizeWindowMinutes) : 0,
        notes: body.notes || null,
      },
    });

    if (listing.status === "draft") {
      await prisma.listing.update({ where: { id: listingId }, data: { status: "scheduled" } });
    }

    return NextResponse.json({ entry }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
