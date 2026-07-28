"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { PageHeader, Card, Button, Input, Select, Label, EmptyState, Modal, Badge } from "../components/ui";
import { IconPlus, IconSearch } from "../components/icons";
import { PRODUCT_CATEGORIES, PRODUCT_CONDITIONS, INVENTORY_STATUSES, statusMeta } from "@/app/lib/marketplace/constants";

interface ProductListItem {
  id: string;
  name: string;
  category: string;
  price: number;
  inventoryCount: number;
  inventoryStatus: string;
  photos: { url: string }[];
  template: { id: string; name: string } | null;
  listings: { id: string; status: string }[];
}

function ProductCard({ product }: { product: ProductListItem }) {
  const meta = statusMeta(INVENTORY_STATUSES, product.inventoryStatus);
  const photo = product.photos[0]?.url;
  return (
    <Link href={`/marketplace/products/${product.id}`}>
      <Card className="p-0 overflow-hidden cursor-pointer h-full flex flex-col">
        <div
          className="aspect-[4/3] w-full flex items-center justify-center"
          style={{ background: "var(--surface-2)" }}
        >
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt={product.name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-xs" style={{ color: "var(--muted)" }}>
              No photo
            </span>
          )}
        </div>
        <div className="p-4 flex-1 flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <h3
              className="text-sm font-semibold leading-snug line-clamp-2"
              style={{ color: "var(--foreground)" }}
            >
              {product.name}
            </h3>
            <span className="text-sm font-bold flex-shrink-0" style={{ color: "var(--foreground)" }}>
              ${product.price.toLocaleString()}
            </span>
          </div>
          <div className="text-xs" style={{ color: "var(--muted)" }}>
            {product.category}
          </div>
          <div className="mt-auto flex items-center justify-between gap-2 pt-2">
            <Badge label={meta.label} color={meta.color} />
            <span className="text-[11px]" style={{ color: "var(--muted)" }}>
              Qty {product.inventoryCount}
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={null}>
      <ProductsPageInner />
    </Suspense>
  );
}

function ProductsPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    if (status) params.set("status", status);
    const res = await fetch(`/api/marketplace/products?${params.toString()}`);
    const json = await res.json();
    setProducts(json.products ?? []);
    setLoading(false);
  }, [search, category, status]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setShowCreate(true);
      router.replace("/marketplace/products");
    }
  }, [searchParams, router]);

  return (
    <div>
      <PageHeader
        title="Product Library"
        subtitle={`${products.length} product${products.length === 1 ? "" : "s"}`}
        actions={
          <Button onClick={() => setShowCreate(true)}>
            <span className="inline-flex items-center gap-1.5">
              <IconPlus className="w-4 h-4" /> New Product
            </span>
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2 mb-5">
        <div className="relative flex-1 min-w-[200px]">
          <IconSearch
            className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2"
            style={{ color: "var(--muted)" }}
          />
          <Input
            placeholder="Search name, SKU, brand, tags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={category} onChange={(e) => setCategory(e.target.value)} className="w-auto min-w-[160px]">
          <option value="">All categories</option>
          {PRODUCT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-auto min-w-[160px]">
          <option value="">All inventory status</option>
          {INVENTORY_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="h-56 animate-pulse p-0" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          title="No products found"
          description="Add a product to start building listings, or adjust your filters."
          action={
            <Button onClick={() => setShowCreate(true)}>
              <span className="inline-flex items-center gap-1.5">
                <IconPlus className="w-4 h-4" /> New Product
              </span>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      <CreateProductModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={(id) => {
          setShowCreate(false);
          router.push(`/marketplace/products/${id}`);
        }}
      />
    </div>
  );
}

function CreateProductModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>(PRODUCT_CATEGORIES[0]);
  const [condition, setCondition] = useState("good");
  const [price, setPrice] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !price) {
      setError("Name and price are required");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/marketplace/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, category, condition, price: Number(price) }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to create product");
      setName("");
      setPrice("");
      onCreated(json.product.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="New Product">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <Label>Product Name</Label>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mid-Century Oak Dresser" autoFocus />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Category</Label>
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Condition</Label>
            <Select value={condition} onChange={(e) => setCondition(e.target.value)}>
              {PRODUCT_CONDITIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div>
          <Label>Price (USD)</Label>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="0.00"
          />
        </div>
        {error && (
          <p className="text-xs" style={{ color: "var(--danger)" }}>
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Creating..." : "Create & Continue"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
