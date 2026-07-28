import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const body = await req.json();
    const data: Record<string, unknown> = {};
    if (body.scheduledFor) data.scheduledFor = new Date(body.scheduledFor);
    if (body.timezone) data.timezone = body.timezone;
    if (body.status) data.status = body.status;
    if (body.notes !== undefined) data.notes = body.notes;
    if (body.randomizeWindowMinutes !== undefined)
      data.randomizeWindowMinutes = Number(body.randomizeWindowMinutes);

    const entry = await prisma.scheduleEntry.update({ where: { id }, data });
    return NextResponse.json({ entry });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const entry = await prisma.scheduleEntry.findUnique({ where: { id } });
    if (!entry) return NextResponse.json({ error: "Not found" }, { status: 404 });

    await prisma.scheduleEntry.delete({ where: { id } });

    const remaining = await prisma.scheduleEntry.count({
      where: { listingId: entry.listingId, status: { in: ["pending", "ready"] } },
    });
    if (remaining === 0) {
      const listing = await prisma.listing.findUnique({ where: { id: entry.listingId } });
      if (listing?.status === "scheduled") {
        await prisma.listing.update({ where: { id: entry.listingId }, data: { status: "draft" } });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
