"use client";

import { useCallback, useRef, useState } from "react";
import { Card } from "../../components/ui";

export interface ProductPhoto {
  id: string;
  url: string;
  isPrimary: boolean;
  order: number;
  width: number | null;
  height: number | null;
}

export default function PhotoManager({
  productId,
  photos,
  onChange,
}: {
  productId: string;
  photos: ProductPhoto[];
  onChange: () => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const upload = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
      if (list.length === 0) return;
      setUploading(true);
      setNotice(null);
      try {
        const fd = new FormData();
        list.forEach((f) => fd.append("photos", f));
        const res = await fetch(`/api/marketplace/products/${productId}/photos`, {
          method: "POST",
          body: fd,
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Upload failed");
        if (json.duplicatesSkipped?.length) {
          setNotice(`Skipped ${json.duplicatesSkipped.length} duplicate photo(s).`);
        }
        onChange();
      } catch (err) {
        setNotice(err instanceof Error ? err.message : "Upload failed");
      } finally {
        setUploading(false);
      }
    },
    [productId, onChange]
  );

  const setPrimary = async (photoId: string) => {
    await fetch(`/api/marketplace/products/${productId}/photos/${photoId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPrimary: true }),
    });
    onChange();
  };

  const remove = async (photoId: string) => {
    await fetch(`/api/marketplace/products/${productId}/photos/${photoId}`, { method: "DELETE" });
    onChange();
  };

  return (
    <Card>
      <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--foreground)" }}>
        Photos
      </h3>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files) void upload(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className="rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-1 py-8 cursor-pointer transition-colors"
        style={{
          borderColor: dragOver ? "var(--accent)" : "var(--border)",
          background: dragOver ? "var(--surface-2)" : "transparent",
        }}
      >
        <span className="text-sm font-medium" style={{ color: "var(--foreground)" }}>
          {uploading ? "Uploading..." : "Drag & drop photos, or click to browse"}
        </span>
        <span className="text-xs" style={{ color: "var(--muted)" }}>
          Bulk upload supported · auto-compressed · duplicates detected
        </span>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => e.target.files && void upload(e.target.files)}
        />
      </div>

      {notice && (
        <p className="text-xs mt-2" style={{ color: "var(--warning)" }}>
          {notice}
        </p>
      )}

      {photos.length === 0 ? (
        <p className="text-xs mt-4" style={{ color: "var(--muted)" }}>
          No photos yet. The primary photo is used as the listing cover image.
        </p>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 mt-4">
          {photos.map((photo) => {
            const lowRes = (photo.width ?? 0) < 800;
            return (
              <div key={photo.id} className="relative group rounded-lg overflow-hidden aspect-square">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt="" className="w-full h-full object-cover" />
                {photo.isPrimary && (
                  <span
                    className="absolute top-1.5 left-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-md"
                    style={{ background: "var(--accent)", color: "#fff" }}
                  >
                    Primary
                  </span>
                )}
                {lowRes && (
                  <span
                    className="absolute top-1.5 right-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-md"
                    style={{ background: "var(--warning)", color: "#fff" }}
                    title="Low resolution — consider a higher quality photo"
                  >
                    Low-res
                  </span>
                )}
                <div className="absolute inset-x-0 bottom-0 flex opacity-0 group-hover:opacity-100 transition-opacity">
                  {!photo.isPrimary && (
                    <button
                      onClick={() => setPrimary(photo.id)}
                      className="flex-1 text-[10px] font-semibold py-1"
                      style={{ background: "rgba(0,0,0,0.7)", color: "#fff" }}
                    >
                      Set primary
                    </button>
                  )}
                  <button
                    onClick={() => remove(photo.id)}
                    className="flex-1 text-[10px] font-semibold py-1"
                    style={{ background: "rgba(220,38,38,0.85)", color: "#fff" }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
