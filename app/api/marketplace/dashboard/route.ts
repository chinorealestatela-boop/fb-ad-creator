import { NextResponse } from "next/server";
import { prisma } from "@/app/lib/prisma";

export async function GET() {
  try {
    const [
      totalProducts,
      activeListings,
      draftListings,
      scheduledListings,
      soldListings,
      totalListings,
      viewsAgg,
      messagesAgg,
      soldRevenueAgg,
      pendingValueAgg,
      recentlyPosted,
      recentlySold,
      upcomingSchedule,
      lowInventory,
    ] = await Promise.all([
      prisma.product.count(),
      prisma.listing.count({ where: { status: "active" } }),
      prisma.listing.count({ where: { status: "draft" } }),
      prisma.listing.count({ where: { status: "scheduled" } }),
      prisma.listing.count({ where: { status: "sold" } }),
      prisma.listing.count(),
      prisma.listing.aggregate({ _sum: { views: true } }),
      prisma.listing.aggregate({ _sum: { messages: true } }),
      prisma.listing.aggregate({
        where: { status: "sold" },
        _sum: { soldPrice: true },
      }),
      prisma.listing.aggregate({
        where: { status: { in: ["active", "draft", "scheduled"] } },
        _sum: { price: true },
      }),
      prisma.listing.findMany({
        where: { status: "active" },
        orderBy: { publishedAt: "desc" },
        take: 5,
        include: { product: { select: { name: true } } },
      }),
      prisma.listing.findMany({
        where: { status: "sold" },
        orderBy: { soldAt: "desc" },
        take: 5,
        include: { product: { select: { name: true } } },
      }),
      prisma.scheduleEntry.findMany({
        where: { status: { in: ["pending", "ready"] }, scheduledFor: { gte: new Date() } },
        orderBy: { scheduledFor: "asc" },
        take: 6,
        include: { listing: { include: { product: { select: { name: true } } } } },
      }),
      prisma.product.findMany({
        where: { inventoryCount: { lte: 1 }, inventoryStatus: "available" },
        take: 5,
        select: { id: true, name: true, inventoryCount: true },
      }),
    ]);

    const revenue = soldRevenueAgg._sum.soldPrice ?? 0;
    const estimatedRevenue = pendingValueAgg._sum.price ?? 0;
    const conversionRate = totalListings > 0 ? (soldListings / totalListings) * 100 : 0;

    return NextResponse.json({
      totalProducts,
      activeListings,
      draftListings,
      scheduledListings,
      soldListings,
      pendingListings: draftListings + scheduledListings,
      views: viewsAgg._sum.views ?? 0,
      messages: messagesAgg._sum.messages ?? 0,
      revenue,
      estimatedRevenue,
      conversionRate,
      recentlyPosted,
      recentlySold,
      upcomingSchedule,
      lowInventory,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
