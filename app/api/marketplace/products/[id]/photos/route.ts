import { NextRequest, NextResponse } from "next/server";
import type { Photo } from "@prisma/client";
import { prisma } from "@/app/lib/prisma";
import { storeProductPhoto } from "@/app/lib/marketplace/uploads";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });

    const formData = await req.formData();
    const files = formData.getAll("photos").filter((f): f is File => f instanceof File);
    if (files.length === 0) {
      return NextResponse.json({ error: "No photos provided" }, { status: 400 });
    }

    const existingPhotoCount = await prisma.photo.count({ where: { productId: id } });
    const existingHashes = new Set(
      (await prisma.photo.findMany({ where: { productId: id }, select: { hash: true } }))
        .map((p) => p.hash)
        .filter(Boolean)
    );

    const created: Photo[] = [];
    const duplicates: string[] = [];
    let order = existingPhotoCount;

    for (const file of files) {
      const stored = await storeProductPhoto(id, file);
      if (existingHashes.has(stored.hash)) {
        duplicates.push(file.name);
        continue;
      }
      existingHashes.add(stored.hash);

      const photo = await prisma.photo.create({
        data: {
          productId: id,
          url: stored.url,
          width: stored.width,
          height: stored.height,
          bytes: stored.bytes,
          hash: stored.hash,
          isPrimary: existingPhotoCount === 0 && created.length === 0,
          order: order++,
        },
      });
      created.push(photo);
    }

    return NextResponse.json({ photos: created, duplicatesSkipped: duplicates }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const photos = await prisma.photo.findMany({
    where: { productId: id },
    orderBy: [{ isPrimary: "desc" }, { order: "asc" }],
  });
  return NextResponse.json({ photos });
}
