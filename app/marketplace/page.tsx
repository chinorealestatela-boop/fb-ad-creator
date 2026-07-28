"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader, Card, Button, EmptyState } from "./components/ui";
import { IconPlus, IconSparkle } from "./components/icons";

interface DashboardData {
  totalProducts: number;
  activeListings: number;
  draftListings: number;
  scheduledListings: number;
  soldListings: number;
  pendingListings: number;
  views: number;
  messages: number;
  revenue: number;
  estimatedRevenue: number;
  conversionRate: number;
  recentlyPosted: { id: string; title: string; price: number; product: { name: string } }[];
  recentlySold: {
    id: string;
    title: string;
    soldPrice: number | null;
    soldAt: string | null;
    product: { name: string };
  }[];
  upcomingSchedule: {
    id: string;
    scheduledFor: string;
    timezone: string;
    listing: { title: string; product: { name: string } };
  }[];
  lowInventory: { id: string; name: string; inventoryCount: number }[];
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <Card className={accent ? "relative overflow-hidden" : ""}>
      {accent && (
        <div
          className="absolute -top-6 -right-6 w-24 h-24 rounded-full opacity-20"
          style={{ background: "linear-gradient(135deg, var(--accent), var(--accent-2))" }}
        />
      )}
      <div className="text-xs font-medium" style={{ color: "var(--muted)" }}>
        {label}
      </div>
      <div className="text-2xl font-bold mt-1.5" style={{ color: "var(--foreground)" }}>
        {value}
      </div>
    </Card>
  );
}

const currency = (n: number) =>
  n.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/marketplace/dashboard")
      .then((r) => r.json())
      .then((json) => setData(json))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Your Marketplace business at a glance"
        actions={
          <Link href="/marketplace/products?new=1">
            <Button>
              <span className="inline-flex items-center gap-1.5">
                <IconPlus className="w-4 h-4" /> New Product
              </span>
            </Button>
          </Link>
        }
      />

      {loading || !data ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="h-20 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard label="Total Products" value={String(data.totalProducts)} accent />
            <StatCard label="Active Listings" value={String(data.activeListings)} />
            <StatCard label="Draft Listings" value={String(data.draftListings)} />
            <StatCard label="Scheduled" value={String(data.scheduledListings)} />
            <StatCard label="Sold Items" value={String(data.soldListings)} />
            <StatCard label="Views" value={data.views.toLocaleString()} />
            <StatCard label="Messages" value={data.messages.toLocaleString()} />
            <StatCard label="Conversion Rate" value={`${data.conversionRate.toFixed(1)}%`} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
            <Card className="md:col-span-1">
              <div className="text-xs font-medium" style={{ color: "var(--muted)" }}>
                Revenue (Sold)
              </div>
              <div className="text-3xl font-bold mt-1.5" style={{ color: "var(--success)" }}>
                {currency(data.revenue)}
              </div>
            </Card>
            <Card className="md:col-span-1">
              <div className="text-xs font-medium" style={{ color: "var(--muted)" }}>
                Estimated Pipeline Revenue
              </div>
              <div className="text-3xl font-bold mt-1.5" style={{ color: "var(--foreground)" }}>
                {currency(data.estimatedRevenue)}
              </div>
            </Card>
            <Card className="md:col-span-1">
              <div className="text-xs font-medium" style={{ color: "var(--muted)" }}>
                Pending Listings
              </div>
              <div className="text-3xl font-bold mt-1.5" style={{ color: "var(--warning)" }}>
                {data.pendingListings}
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 mt-3">
            <Card>
              <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--foreground)" }}>
                Recently Posted
              </h3>
              {data.recentlyPosted.length === 0 ? (
                <p className="text-xs" style={{ color: "var(--muted)" }}>
                  No active listings yet.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {data.recentlyPosted.map((l) => (
                    <li key={l.id} className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate" style={{ color: "var(--foreground)" }}>
                        {l.title}
                      </span>
                      <span className="flex-shrink-0 font-semibold" style={{ color: "var(--muted)" }}>
                        {currency(l.price)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--foreground)" }}>
                Recently Sold
              </h3>
              {data.recentlySold.length === 0 ? (
                <p className="text-xs" style={{ color: "var(--muted)" }}>
                  Nothing sold yet.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {data.recentlySold.map((l) => (
                    <li key={l.id} className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate" style={{ color: "var(--foreground)" }}>
                        {l.title}
                      </span>
                      <span className="flex-shrink-0 font-semibold" style={{ color: "var(--success)" }}>
                        {currency(l.soldPrice ?? 0)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--foreground)" }}>
                Upcoming Scheduled
              </h3>
              {data.upcomingSchedule.length === 0 ? (
                <p className="text-xs" style={{ color: "var(--muted)" }}>
                  No upcoming scheduled listings.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {data.upcomingSchedule.map((s) => (
                    <li key={s.id} className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate" style={{ color: "var(--foreground)" }}>
                        {s.listing.title}
                      </span>
                      <span className="flex-shrink-0 text-xs" style={{ color: "var(--muted)" }}>
                        {new Date(s.scheduledFor).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          {data.lowInventory.length > 0 && (
            <Card className="mt-3">
              <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--foreground)" }}>
                Low Inventory
              </h3>
              <ul className="space-y-2">
                {data.lowInventory.map((p) => (
                  <li key={p.id} className="flex items-center justify-between text-sm">
                    <span style={{ color: "var(--foreground)" }}>{p.name}</span>
                    <span className="text-xs font-semibold" style={{ color: "var(--warning)" }}>
                      {p.inventoryCount} left
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {data.totalProducts === 0 && (
            <div className="mt-6">
              <EmptyState
                title="Let's get your first product in"
                description="Add a product, generate an AI-optimized listing, and schedule it for posting — all from one place."
                action={
                  <Link href="/marketplace/products?new=1">
                    <Button>
                      <span className="inline-flex items-center gap-1.5">
                        <IconSparkle className="w-4 h-4" /> Add your first product
                      </span>
                    </Button>
                  </Link>
                }
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
