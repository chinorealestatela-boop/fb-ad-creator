import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function GET() {
  try {
    const settings = await prisma.settings.upsert({
      where: { id: 1 },
      update: {},
      create: { id: 1 },
    });
    return NextResponse.json({ settings });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

const EDITABLE_FIELDS = [
  "businessName",
  "defaultLocation",
  "defaultPickupAddress",
  "defaultDescription",
  "defaultContact",
  "defaultShippingEnabled",
  "defaultPickupEnabled",
  "minPriceRulePercent",
  "theme",
] as const;

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const data: Record<string, unknown> = {};
    for (const field of EDITABLE_FIELDS) {
      if (field in body) data[field] = body[field];
    }
    if ("minPriceRulePercent" in data && data.minPriceRulePercent !== null) {
      data.minPriceRulePercent = Number(data.minPriceRulePercent);
    }

    const settings = await prisma.settings.upsert({
      where: { id: 1 },
      update: data,
      create: { id: 1, ...data },
    });
    return NextResponse.json({ settings });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
