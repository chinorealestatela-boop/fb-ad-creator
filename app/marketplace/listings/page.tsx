"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { PageHeader, Card, Button, Badge, EmptyState, Select } from "../components/ui";
import { LISTING_STATUSES, statusMeta } from "@/app/lib/marketplace/constants";

interface ListingItem {
  id: string;
  title: string;
  price: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
  lastRenewedAt: string | null;
  expiresAt: string | null;
  soldAt: string | null;
  soldPrice: number | null;
  views: number;
  messages: number;
  product: { id: string; name: string; category: string; photos: { url: string }[] };
  scheduleEntries: { id: string; scheduledFor: string }[];
}

const currency = (n: number) => n.toLocaleString(undefined, { style: "currency", currency: "USD" });
const fmtDate = (d: string | null) =>
  d ? new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "—";

function isExpiringSoon(listing: ListingItem) {
  if (listing.status !== "active" || !listing.expiresAt) return false;
  const hoursLeft = (new Date(listing.expiresAt).getTime() - Date.now()) / 3600000;
  return hoursLeft <= 48;
}

export default function ListingsPage() {
  return (
    <Suspense fallback={null}>
      <ListingsPageInner />
    </Suspense>
  );
}

function ListingsPageInner() {
  const searchParams = useSearchParams();
  const highlight = searchParams.get("highlight");
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    const res = await fetch(`/api/marketplace/listings?${params.toString()}`);
    const json = await res.json();
    setListings(json.listings ?? []);
    setLoading(false);
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  const patch = async (id: string, body: Record<string, unknown>) => {
    setBusyId(id);
    try {
      await fetch(`/api/marketplace/listings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const markSold = (listing: ListingItem) => {
    const input = window.prompt("Sold price (USD)", String(listing.price));
    if (input === null) return;
    const soldPrice = Number(input);
    if (isNaN(soldPrice)) return;
    void patch(listing.id, { status: "sold", soldPrice });
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this listing?")) return;
    setBusyId(id);
    await fetch(`/api/marketplace/listings/${id}`, { method: "DELETE" });
    setBusyId(null);
    void load();
  };

  const needsAttention = listings.filter(isExpiringSoon);

  return (
    <div>
      <PageHeader
        title="Listings"
        subtitle={`${listings.length} listing${listings.length === 1 ? "" : "s"}`}
        actions={
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-auto min-w-[160px]">
            <option value="">All statuses</option>
            {LISTING_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        }
      />

      {needsAttention.length > 0 && !status && (
        <Card className="mb-4" style={{ borderColor: "var(--warning)" }}>
          <h3 className="text-sm font-semibold mb-2" style={{ color: "var(--warning)" }}>
            Needs attention · expiring within 48 hours
          </h3>
          <ul className="space-y-2">
            {needsAttention.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-2 text-sm">
                <span style={{ color: "var(--foreground)" }}>{l.title}</span>
                <Button
                  variant="secondary"
                  className="!py-1 !px-2.5 text-xs"
                  disabled={busyId === l.id}
                  onClick={() => patch(l.id, { action: "renew" })}
                >
                  Renew (refresh 7-day window)
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i} className="h-20 animate-pulse" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <EmptyState
          title="No listings yet"
          description="Generate a listing from a product's AI panel to see it here."
          action={
            <Link href="/marketplace/products">
              <Button>Go to Products</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {listings.map((l) => {
            const meta = statusMeta(LISTING_STATUSES, l.status);
            const photo = l.product.photos[0]?.url;
            const scheduled = l.scheduleEntries[0];
            return (
              <Card
                key={l.id}
                className="flex flex-col sm:flex-row sm:items-center gap-3"
                style={
                  highlight === l.id
                    ? { borderColor: "var(--accent)", boxShadow: "0 0 0 2px var(--accent)" }
                    : undefined
                }
              >
                <div
                  className="w-14 h-14 rounded-lg flex-shrink-0 overflow-hidden"
                  style={{ background: "var(--surface-2)" }}
                >
                  {photo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo} alt="" className="w-full h-full object-cover" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      href={`/marketplace/products/${l.product.id}`}
                      className="text-sm font-semibold truncate hover:underline"
                      style={{ color: "var(--foreground)" }}
                    >
                      {l.title}
                    </Link>
                    <Badge label={meta.label} color={meta.color} />
                    {isExpiringSoon(l) && <Badge label="Expiring soon" color="var(--warning)" soft />}
                  </div>
                  <div className="text-xs mt-0.5 flex flex-wrap gap-x-3" style={{ color: "var(--muted)" }}>
                    <span>{currency(l.price)}</span>
                    <span>{l.product.category}</span>
                    <span>Updated {fmtDate(l.updatedAt)}</span>
                    {l.status === "sold" && <span>Sold {fmtDate(l.soldAt)} for {currency(l.soldPrice ?? 0)}</span>}
                    {scheduled && <span>Scheduled {new Date(scheduled.scheduledFor).toLocaleString()}</span>}
                    {(l.views > 0 || l.messages > 0) && (
                      <span>
                        {l.views} views · {l.messages} messages
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 flex-shrink-0">
                  {l.status === "draft" && (
                    <>
                      <Link href={`/marketplace/schedule?listingId=${l.id}`}>
                        <Button variant="secondary" className="!py-1.5 !px-2.5 text-xs">
                          Schedule
                        </Button>
                      </Link>
                      <Button
                        className="!py-1.5 !px-2.5 text-xs"
                        disabled={busyId === l.id}
                        onClick={() => patch(l.id, { status: "active" })}
                      >
                        Publish
                      </Button>
                    </>
                  )}
                  {l.status === "scheduled" && (
                    <Button
                      variant="secondary"
                      className="!py-1.5 !px-2.5 text-xs"
                      disabled={busyId === l.id}
                      onClick={() => patch(l.id, { status: "active" })}
                    >
                      Mark Active
                    </Button>
                  )}
                  {l.status === "active" && (
                    <>
                      <Button
                        variant="secondary"
                        className="!py-1.5 !px-2.5 text-xs"
                        disabled={busyId === l.id}
                        onClick={() => patch(l.id, { action: "renew" })}
                      >
                        Renew
                      </Button>
                      <Button
                        className="!py-1.5 !px-2.5 text-xs"
                        disabled={busyId === l.id}
                        onClick={() => markSold(l)}
                      >
                        Mark Sold
                      </Button>
                    </>
                  )}
                  {l.status !== "archived" && l.status !== "sold" && (
                    <Button
                      variant="secondary"
                      className="!py-1.5 !px-2.5 text-xs"
                      disabled={busyId === l.id}
                      onClick={() => patch(l.id, { status: "archived" })}
                    >
                      Archive
                    </Button>
                  )}
                  <Button
                    variant="danger"
                    className="!py-1.5 !px-2.5 text-xs"
                    disabled={busyId === l.id}
                    onClick={() => remove(l.id)}
                  >
                    Delete
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
