import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function GET() {
  try {
    const templates = await prisma.template.findMany({
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { products: true, listings: true } } },
    });
    return NextResponse.json({ templates });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.name || !body.category) {
      return NextResponse.json({ error: "Name and category are required" }, { status: 400 });
    }

    const template = await prisma.template.create({
      data: {
        name: body.name,
        category: body.category,
        promptGuidance: body.promptGuidance || null,
        toneNotes: body.toneNotes || null,
        defaultCta: body.defaultCta || null,
        isDefault: Boolean(body.isDefault),
      },
    });

    return NextResponse.json({ template }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
