"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { PageHeader, Card, Button, Input, Select, Textarea, Label, Badge } from "../../components/ui";
import {
  PRODUCT_CATEGORIES,
  PRODUCT_CONDITIONS,
  INVENTORY_STATUSES,
  LISTING_STATUSES,
  statusMeta,
} from "@/app/lib/marketplace/constants";
import PhotoManager, { ProductPhoto } from "./PhotoManager";
import AIPanel from "./AIPanel";

interface Template {
  id: string;
  name: string;
}

interface ListingSummary {
  id: string;
  title: string;
  status: string;
  price: number;
  createdAt: string;
}

interface ProductDetail {
  id: string;
  name: string;
  category: string;
  sku: string | null;
  condition: string;
  brand: string | null;
  price: number;
  minPrice: number | null;
  description: string | null;
  tags: string | null;
  inventoryCount: number;
  inventoryStatus: string;
  location: string | null;
  shippingAvailable: boolean;
  pickupAvailable: boolean;
  notes: string | null;
  templateId: string | null;
  photos: ProductPhoto[];
  listings: ListingSummary[];
}

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/marketplace/products/${params.id}`);
    if (!res.ok) {
      setProduct(null);
      setLoading(false);
      return;
    }
    const json = await res.json();
    setProduct(json.product);
    setLoading(false);
  }, [params.id]);

  useEffect(() => {
    void load();
    fetch("/api/marketplace/templates")
      .then((r) => r.json())
      .then((j) => setTemplates(j.templates ?? []));
  }, [load]);

  const update = <K extends keyof ProductDetail>(key: K, value: ProductDetail[K]) => {
    if (!product) return;
    setProduct({ ...product, [key]: value });
    setDirty(true);
  };

  const save = async () => {
    if (!product) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/marketplace/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: product.name,
          category: product.category,
          sku: product.sku,
          condition: product.condition,
          brand: product.brand,
          price: product.price,
          minPrice: product.minPrice,
          description: product.description,
          tags: product.tags,
          inventoryCount: product.inventoryCount,
          inventoryStatus: product.inventoryStatus,
          location: product.location,
          shippingAvailable: product.shippingAvailable,
          pickupAvailable: product.pickupAvailable,
          notes: product.notes,
          templateId: product.templateId,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save");
      setDirty(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!product) return;
    if (!confirm(`Delete "${product.name}"? This also deletes its photos and listings.`)) return;
    await fetch(`/api/marketplace/products/${product.id}`, { method: "DELETE" });
    router.push("/marketplace/products");
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <Card className="h-10 animate-pulse" />
        <Card className="h-64 animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <Card className="text-center py-14">
        <p className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>
          Product not found
        </p>
        <Link href="/marketplace/products" className="text-xs mt-2 inline-block" style={{ color: "var(--accent)" }}>
          Back to Product Library
        </Link>
      </Card>
    );
  }

  return (
    <div>
      <PageHeader
        title={product.name || "Untitled Product"}
        subtitle={`${product.category} · Added to library`}
        actions={
          <>
            <Button variant="danger" onClick={remove}>
              Delete
            </Button>
            <Button onClick={save} disabled={!dirty || saving}>
              {saving ? "Saving..." : dirty ? "Save Changes" : "Saved"}
            </Button>
          </>
        }
      />

      {error && (
        <p className="text-xs mb-3" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--foreground)" }}>
              Details
            </h3>
            <div className="space-y-4">
              <div>
                <Label>Product Name</Label>
                <Input value={product.name} onChange={(e) => update("name", e.target.value)} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Category</Label>
                  <Select value={product.category} onChange={(e) => update("category", e.target.value)}>
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Condition</Label>
                  <Select value={product.condition} onChange={(e) => update("condition", e.target.value)}>
                    {PRODUCT_CONDITIONS.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Brand</Label>
                  <Input value={product.brand ?? ""} onChange={(e) => update("brand", e.target.value)} />
                </div>
                <div>
                  <Label>SKU</Label>
                  <Input value={product.sku ?? ""} onChange={(e) => update("sku", e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Price (USD)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={product.price}
                    onChange={(e) => update("price", Number(e.target.value))}
                  />
                </div>
                <div>
                  <Label>Minimum Acceptable Price</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={product.minPrice ?? ""}
                    onChange={(e) => update("minPrice", e.target.value ? Number(e.target.value) : null)}
                  />
                </div>
              </div>

              <div>
                <Label>Raw Description / Notes for AI</Label>
                <Textarea
                  rows={3}
                  value={product.description ?? ""}
                  onChange={(e) => update("description", e.target.value)}
                  placeholder="Jot down key facts — the AI generator will turn these into a polished listing."
                />
              </div>

              <div>
                <Label>Tags (comma separated)</Label>
                <Input value={product.tags ?? ""} onChange={(e) => update("tags", e.target.value)} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Inventory Count</Label>
                  <Input
                    type="number"
                    min="0"
                    value={product.inventoryCount}
                    onChange={(e) => update("inventoryCount", Number(e.target.value))}
                  />
                </div>
                <div>
                  <Label>Inventory Status</Label>
                  <Select
                    value={product.inventoryStatus}
                    onChange={(e) => update("inventoryStatus", e.target.value)}
                  >
                    {INVENTORY_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div>
                <Label>Location</Label>
                <Input value={product.location ?? ""} onChange={(e) => update("location", e.target.value)} />
              </div>

              <div className="flex gap-6">
                <label className="flex items-center gap-2 text-sm" style={{ color: "var(--foreground)" }}>
                  <input
                    type="checkbox"
                    checked={product.shippingAvailable}
                    onChange={(e) => update("shippingAvailable", e.target.checked)}
                  />
                  Shipping available
                </label>
                <label className="flex items-center gap-2 text-sm" style={{ color: "var(--foreground)" }}>
                  <input
                    type="checkbox"
                    checked={product.pickupAvailable}
                    onChange={(e) => update("pickupAvailable", e.target.checked)}
                  />
                  Pickup available
                </label>
              </div>

              <div>
                <Label>Template</Label>
                <Select
                  value={product.templateId ?? ""}
                  onChange={(e) => update("templateId", e.target.value || null)}
                >
                  <option value="">No template</option>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label>Custom Notes</Label>
                <Textarea rows={2} value={product.notes ?? ""} onChange={(e) => update("notes", e.target.value)} />
              </div>
            </div>
          </Card>

          <PhotoManager productId={product.id} photos={product.photos} onChange={load} />
        </div>

        <div className="space-y-4">
          <AIPanel productId={product.id} price={product.price} />

          <Card>
            <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--foreground)" }}>
              Listings for this product
            </h3>
            {product.listings.length === 0 ? (
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                No listings created yet. Use the AI generator to draft one.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {product.listings.map((l) => {
                  const meta = statusMeta(LISTING_STATUSES, l.status);
                  return (
                    <li key={l.id}>
                      <Link
                        href={`/marketplace/listings?highlight=${l.id}`}
                        className="flex items-center justify-between gap-2 text-sm hover:opacity-80"
                      >
                        <span className="truncate" style={{ color: "var(--foreground)" }}>
                          {l.title}
                        </span>
                        <Badge label={meta.label} color={meta.color} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
