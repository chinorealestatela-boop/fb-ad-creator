"use client";

import { useEffect, useState } from "react";
import { PageHeader, Card, Button, Input, Textarea, Label } from "../components/ui";

interface Settings {
  businessName: string | null;
  defaultLocation: string | null;
  defaultPickupAddress: string | null;
  defaultDescription: string | null;
  defaultContact: string | null;
  defaultShippingEnabled: boolean;
  defaultPickupEnabled: boolean;
  minPriceRulePercent: number | null;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/marketplace/settings")
      .then((r) => r.json())
      .then((j) => setSettings(j.settings));
  }, []);

  const update = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    if (!settings) return;
    setSettings({ ...settings, [key]: value });
    setSaved(false);
  };

  const save = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      await fetch("/api/marketplace/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return <Card className="h-64 animate-pulse" />;
  }

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Business defaults used to speed up new products and listings"
        actions={
          <Button onClick={save} disabled={saving}>
            {saving ? "Saving..." : saved ? "Saved" : "Save Changes"}
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="space-y-4">
          <h3 className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>
            Profile
          </h3>
          <div>
            <Label>Business Name</Label>
            <Input
              value={settings.businessName ?? ""}
              onChange={(e) => update("businessName", e.target.value)}
              placeholder="e.g. Chino's Home Finds"
            />
          </div>
          <div>
            <Label>Default Contact</Label>
            <Input
              value={settings.defaultContact ?? ""}
              onChange={(e) => update("defaultContact", e.target.value)}
              placeholder="Preferred contact method / hours"
            />
          </div>
        </Card>

        <Card className="space-y-4">
          <h3 className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>
            Location & Fulfillment
          </h3>
          <div>
            <Label>Default Location</Label>
            <Input
              value={settings.defaultLocation ?? ""}
              onChange={(e) => update("defaultLocation", e.target.value)}
              placeholder="City, State"
            />
          </div>
          <div>
            <Label>Default Pickup Address</Label>
            <Input
              value={settings.defaultPickupAddress ?? ""}
              onChange={(e) => update("defaultPickupAddress", e.target.value)}
              placeholder="Only shown to you — for your own reference"
            />
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm" style={{ color: "var(--foreground)" }}>
              <input
                type="checkbox"
                checked={settings.defaultShippingEnabled}
                onChange={(e) => update("defaultShippingEnabled", e.target.checked)}
              />
              Shipping enabled by default
            </label>
            <label className="flex items-center gap-2 text-sm" style={{ color: "var(--foreground)" }}>
              <input
                type="checkbox"
                checked={settings.defaultPickupEnabled}
                onChange={(e) => update("defaultPickupEnabled", e.target.checked)}
              />
              Pickup enabled by default
            </label>
          </div>
        </Card>

        <Card className="space-y-4 lg:col-span-2">
          <h3 className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>
            Defaults & Price Rules
          </h3>
          <div>
            <Label>Default Description Snippet</Label>
            <Textarea
              rows={3}
              value={settings.defaultDescription ?? ""}
              onChange={(e) => update("defaultDescription", e.target.value)}
              placeholder="e.g. Smoke-free home. Cash or Venmo. Serious buyers only."
            />
          </div>
          <div className="max-w-xs">
            <Label>Minimum Price Rule (% of list price)</Label>
            <Input
              type="number"
              min="0"
              max="100"
              value={settings.minPriceRulePercent ?? ""}
              onChange={(e) =>
                update("minPriceRulePercent", e.target.value ? Number(e.target.value) : null)
              }
              placeholder="e.g. 80"
            />
            <p className="text-[11px] mt-1" style={{ color: "var(--muted)" }}>
              Used as a suggested floor when setting a product&apos;s minimum acceptable price.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
