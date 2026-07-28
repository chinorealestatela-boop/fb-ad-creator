import { NextRequest, NextResponse } from "next/server";
import { unlink } from "fs/promises";
import path from "path";
import { prisma } from "@/app/lib/prisma";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; photoId: string }> }
) {
  const { id, photoId } = await params;
  try {
    const body = await req.json();

    if (body.isPrimary) {
      await prisma.photo.updateMany({
        where: { productId: id },
        data: { isPrimary: false },
      });
    }

    const data: Record<string, unknown> = {};
    if ("isPrimary" in body) data.isPrimary = Boolean(body.isPrimary);
    if ("order" in body) data.order = Number(body.order);

    const photo = await prisma.photo.update({ where: { id: photoId }, data });
    return NextResponse.json({ photo });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; photoId: string }> }
) {
  const { photoId } = await params;
  try {
    const photo = await prisma.photo.findUnique({ where: { id: photoId } });
    if (!photo) return NextResponse.json({ error: "Photo not found" }, { status: 404 });

    await prisma.photo.delete({ where: { id: photoId } });

    const filePath = path.join(process.cwd(), "public", photo.url);
    await unlink(filePath).catch(() => {});

    if (photo.isPrimary) {
      const next = await prisma.photo.findFirst({
        where: { productId: photo.productId },
        orderBy: { order: "asc" },
      });
      if (next) {
        await prisma.photo.update({ where: { id: next.id }, data: { isPrimary: true } });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
