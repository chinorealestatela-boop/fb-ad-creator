"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader, Card, Button, Input, Select, Textarea, Label, EmptyState, Modal } from "../components/ui";
import { IconPlus, IconTemplate } from "../components/icons";
import { PRODUCT_CATEGORIES } from "@/app/lib/marketplace/constants";

interface TemplateItem {
  id: string;
  name: string;
  category: string;
  promptGuidance: string | null;
  toneNotes: string | null;
  defaultCta: string | null;
  _count: { products: number; listings: number };
}

export default function TemplatesPage() {
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<TemplateItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/marketplace/templates");
    const json = await res.json();
    setTemplates(json.templates ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const remove = async (id: string) => {
    if (!confirm("Delete this template? Products using it will keep their data but lose the assignment.")) return;
    await fetch(`/api/marketplace/templates/${id}`, { method: "DELETE" });
    void load();
  };

  return (
    <div>
      <PageHeader
        title="Listing Templates"
        subtitle="Reusable AI guidance for each product category — Furniture, Electronics, Vehicles, and more."
        actions={
          <Button onClick={() => setShowCreate(true)}>
            <span className="inline-flex items-center gap-1.5">
              <IconPlus className="w-4 h-4" /> New Template
            </span>
          </Button>
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="h-32 animate-pulse" />
          ))}
        </div>
      ) : templates.length === 0 ? (
        <EmptyState
          title="No templates yet"
          description="Templates give the AI generator category-specific guidance — tone, formulas, and default calls-to-action."
          action={
            <Button onClick={() => setShowCreate(true)}>
              <span className="inline-flex items-center gap-1.5">
                <IconPlus className="w-4 h-4" /> New Template
              </span>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {templates.map((t) => (
            <Card key={t.id} className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: "var(--surface-2)" }}
                  >
                    <IconTemplate className="w-4 h-4" style={{ color: "var(--accent)" }} />
                  </div>
                  <div>
                    <div className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>
                      {t.name}
                    </div>
                    <div className="text-xs" style={{ color: "var(--muted)" }}>
                      {t.category}
                    </div>
                  </div>
                </div>
                <div className="text-[11px] text-right" style={{ color: "var(--muted)" }}>
                  {t._count.products} products
                  <br />
                  {t._count.listings} listings
                </div>
              </div>
              {t.promptGuidance && (
                <p className="text-xs line-clamp-2" style={{ color: "var(--muted)" }}>
                  {t.promptGuidance}
                </p>
              )}
              <div className="flex gap-2 mt-1">
                <Button variant="secondary" className="!py-1.5 !px-3 text-xs" onClick={() => setEditing(t)}>
                  Edit
                </Button>
                <Button variant="danger" className="!py-1.5 !px-3 text-xs" onClick={() => remove(t.id)}>
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <TemplateModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        onSaved={() => {
          setShowCreate(false);
          void load();
        }}
      />
      <TemplateModal
        open={!!editing}
        template={editing ?? undefined}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          void load();
        }}
      />
    </div>
  );
}

function TemplateModal({
  open,
  onClose,
  onSaved,
  template,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  template?: TemplateItem;
}) {
  const [name, setName] = useState(template?.name ?? "");
  const [category, setCategory] = useState(template?.category ?? PRODUCT_CATEGORIES[0]);
  const [promptGuidance, setPromptGuidance] = useState(template?.promptGuidance ?? "");
  const [toneNotes, setToneNotes] = useState(template?.toneNotes ?? "");
  const [defaultCta, setDefaultCta] = useState(template?.defaultCta ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(template?.name ?? "");
    setCategory(template?.category ?? PRODUCT_CATEGORIES[0]);
    setPromptGuidance(template?.promptGuidance ?? "");
    setToneNotes(template?.toneNotes ?? "");
    setDefaultCta(template?.defaultCta ?? "");
  }, [template, open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;
    setSaving(true);
    try {
      const payload = { name, category, promptGuidance, toneNotes, defaultCta };
      if (template) {
        await fetch(`/api/marketplace/templates/${template.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        await fetch("/api/marketplace/templates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={template ? "Edit Template" : "New Template"} wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Template Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Furniture — Standard" />
          </div>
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
        </div>
        <div>
          <Label>AI Prompt Guidance</Label>
          <Textarea
            rows={3}
            value={promptGuidance}
            onChange={(e) => setPromptGuidance(e.target.value)}
            placeholder="e.g. Emphasize dimensions, material, and how it fits a room. Mention delivery options."
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Tone Notes</Label>
            <Input
              value={toneNotes}
              onChange={(e) => setToneNotes(e.target.value)}
              placeholder="Warm, straightforward, no hype"
            />
          </div>
          <div>
            <Label>Default Call-to-Action Style</Label>
            <Input
              value={defaultCta}
              onChange={(e) => setDefaultCta(e.target.value)}
              placeholder="Message to schedule pickup"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Template"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
