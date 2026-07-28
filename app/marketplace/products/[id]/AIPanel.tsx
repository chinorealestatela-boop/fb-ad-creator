"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, Button, Input, Textarea, Label } from "../../components/ui";
import { IconSparkle } from "../../components/icons";

interface Generated {
  title: string;
  alternativeTitles: string[];
  description: string;
  shortDescription: string;
  bulletPoints: string[];
  keywords: string[];
  callToAction: string;
}

export default function AIPanel({ productId, price }: { productId: string; price: number }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Generated | null>(null);
  const [creating, setCreating] = useState(false);

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/marketplace/ai/generate-description", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Generation failed");
      setResult(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const createListing = async () => {
    if (!result) return;
    setCreating(true);
    try {
      const res = await fetch("/api/marketplace/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          title: result.title,
          description: result.description,
          shortDescription: result.shortDescription,
          bulletPoints: result.bulletPoints,
          keywords: result.keywords,
          callToAction: result.callToAction,
          price,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to create listing");
      router.push(`/marketplace/listings?highlight=${json.listing.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setCreating(false);
    }
  };

  return (
    <Card>
      <div className="flex items-center justify-between gap-3 mb-3">
        <h3 className="text-sm font-semibold flex items-center gap-2" style={{ color: "var(--foreground)" }}>
          <IconSparkle className="w-4 h-4" style={{ color: "var(--accent)" }} />
          AI Listing Generator
        </h3>
        <Button variant="secondary" onClick={generate} disabled={loading} className="!py-1.5 !px-3 text-xs">
          {loading ? "Generating..." : result ? "Regenerate" : "Generate"}
        </Button>
      </div>

      {error && (
        <p className="text-xs mb-2" style={{ color: "var(--danger)" }}>
          {error}
        </p>
      )}

      {!result && !loading && (
        <p className="text-xs" style={{ color: "var(--muted)" }}>
          Generate an SEO-optimized title, description, bullet points, keywords, and call-to-action from this
          product&apos;s details and assigned template.
        </p>
      )}

      {loading && (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-4 rounded animate-pulse" style={{ background: "var(--surface-2)" }} />
          ))}
        </div>
      )}

      {result && (
        <div className="space-y-4 mt-2">
          <div>
            <Label>Title</Label>
            <Input value={result.title} onChange={(e) => setResult({ ...result, title: e.target.value })} />
            {result.alternativeTitles?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {result.alternativeTitles.map((alt, i) => (
                  <button
                    key={i}
                    onClick={() => setResult({ ...result, title: alt })}
                    className="text-[11px] px-2 py-1 rounded-full"
                    style={{ background: "var(--surface-2)", color: "var(--muted)", border: "1px solid var(--border)" }}
                  >
                    {alt}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <Label>Description (long)</Label>
            <Textarea
              rows={6}
              value={result.description}
              onChange={(e) => setResult({ ...result, description: e.target.value })}
            />
          </div>

          <div>
            <Label>Short version</Label>
            <Textarea
              rows={2}
              value={result.shortDescription}
              onChange={(e) => setResult({ ...result, shortDescription: e.target.value })}
            />
          </div>

          <div>
            <Label>Bullet points</Label>
            <ul className="space-y-1">
              {result.bulletPoints.map((b, i) => (
                <li key={i} className="text-xs flex items-start gap-1.5" style={{ color: "var(--foreground)" }}>
                  <span style={{ color: "var(--accent)" }}>•</span> {b}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <Label>Keywords</Label>
            <div className="flex flex-wrap gap-1.5">
              {result.keywords.map((k, i) => (
                <span
                  key={i}
                  className="text-[11px] px-2 py-1 rounded-full"
                  style={{ background: "var(--surface-2)", color: "var(--muted)" }}
                >
                  {k}
                </span>
              ))}
            </div>
          </div>

          <div>
            <Label>Call to action</Label>
            <Input
              value={result.callToAction}
              onChange={(e) => setResult({ ...result, callToAction: e.target.value })}
            />
          </div>

          <Button onClick={createListing} disabled={creating} className="w-full">
            {creating ? "Creating listing..." : "Create Draft Listing"}
          </Button>
        </div>
      )}
    </Card>
  );
}
