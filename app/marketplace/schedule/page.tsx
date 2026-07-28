"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PageHeader, Card, Button, Select, Input, Label, Modal, Badge, EmptyState } from "../components/ui";
import { IconPlus } from "../components/icons";
import { SCHEDULE_STATUSES, TIMEZONES, statusMeta } from "@/app/lib/marketplace/constants";

interface ScheduleEntry {
  id: string;
  scheduledFor: string;
  timezone: string;
  randomizeWindowMinutes: number;
  status: string;
  notes: string | null;
  listing: {
    id: string;
    title: string;
    price: number;
    product: { id: string; name: string; category: string };
  };
}

interface ListingOption {
  id: string;
  title: string;
  status: string;
  product: { name: string };
}

export default function SchedulePage() {
  return (
    <Suspense fallback={null}>
      <SchedulePageInner />
    </Suspense>
  );
}

function SchedulePageInner() {
  const searchParams = useSearchParams();
  const [entries, setEntries] = useState<ScheduleEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<"list" | "calendar">("list");
  const [showCreate, setShowCreate] = useState(!!searchParams.get("listingId"));

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/marketplace/schedule");
    const json = await res.json();
    setEntries(json.entries ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const patch = async (id: string, body: Record<string, unknown>) => {
    await fetch(`/api/marketplace/schedule/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    void load();
  };

  const cancel = async (id: string) => {
    if (!confirm("Cancel this scheduled posting?")) return;
    await fetch(`/api/marketplace/schedule/${id}`, { method: "DELETE" });
    void load();
  };

  const upcoming = useMemo(
    () => entries.filter((e) => e.status !== "completed").sort((a, b) => a.scheduledFor.localeCompare(b.scheduledFor)),
    [entries]
  );

  return (
    <div>
      <PageHeader
        title="Scheduler"
        subtitle="Plan when draft listings get prepared for posting — with randomized windows to feel natural."
        actions={
          <div className="flex items-center gap-2">
            <div className="flex rounded-xl overflow-hidden" style={{ border: "1px solid var(--border)" }}>
              <button
                onClick={() => setView("list")}
                className="px-3 py-2 text-xs font-medium"
                style={{
                  background: view === "list" ? "var(--surface-2)" : "transparent",
                  color: view === "list" ? "var(--foreground)" : "var(--muted)",
                }}
              >
                List
              </button>
              <button
                onClick={() => setView("calendar")}
                className="px-3 py-2 text-xs font-medium"
                style={{
                  background: view === "calendar" ? "var(--surface-2)" : "transparent",
                  color: view === "calendar" ? "var(--foreground)" : "var(--muted)",
                }}
              >
                Calendar
              </button>
            </div>
            <Button onClick={() => setShowCreate(true)}>
              <span className="inline-flex items-center gap-1.5">
                <IconPlus className="w-4 h-4" /> Schedule Listing
              </span>
            </Button>
          </div>
        }
      />

      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="h-16 animate-pulse" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <EmptyState
          title="Nothing scheduled"
          description="Schedule a draft listing to line up when you'll prepare and post it."
          action={<Button onClick={() => setShowCreate(true)}>Schedule Listing</Button>}
        />
      ) : view === "list" ? (
        <div className="space-y-2.5">
          {upcoming.map((entry) => {
            const meta = statusMeta(SCHEDULE_STATUSES, entry.status);
            return (
              <Card key={entry.id} className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold truncate" style={{ color: "var(--foreground)" }}>
                      {entry.listing.title}
                    </span>
                    <Badge label={meta.label} color={meta.color} />
                  </div>
                  <div className="text-xs mt-0.5 flex flex-wrap gap-x-3" style={{ color: "var(--muted)" }}>
                    <span>
                      {new Date(entry.scheduledFor).toLocaleString(undefined, {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </span>
                    <span>{entry.timezone}</span>
                    {entry.randomizeWindowMinutes > 0 && <span>±{entry.randomizeWindowMinutes}min window</span>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 flex-shrink-0">
                  {entry.status === "paused" ? (
                    <Button
                      variant="secondary"
                      className="!py-1.5 !px-2.5 text-xs"
                      onClick={() => patch(entry.id, { status: "pending" })}
                    >
                      Resume
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      className="!py-1.5 !px-2.5 text-xs"
                      onClick={() => patch(entry.id, { status: "paused" })}
                    >
                      Pause
                    </Button>
                  )}
                  <Button variant="danger" className="!py-1.5 !px-2.5 text-xs" onClick={() => cancel(entry.id)}>
                    Cancel
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <CalendarView entries={entries} />
      )}

      <CreateScheduleModal
        open={showCreate}
        initialListingId={searchParams.get("listingId")}
        onClose={() => setShowCreate(false)}
        onCreated={() => {
          setShowCreate(false);
          void load();
        }}
      />
    </div>
  );
}

function CalendarView({ entries }: { entries: ScheduleEntry[] }) {
  const [monthOffset, setMonthOffset] = useState(0);
  const base = new Date();
  base.setDate(1);
  base.setMonth(base.getMonth() + monthOffset);

  const year = base.getFullYear();
  const month = base.getMonth();
  const firstDay = new Date(year, month, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const entriesByDay = useMemo(() => {
    const map = new Map<number, ScheduleEntry[]>();
    for (const e of entries) {
      const d = new Date(e.scheduledFor);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const day = d.getDate();
        map.set(day, [...(map.get(day) ?? []), e]);
      }
    }
    return map;
  }, [entries, year, month]);

  const cells: (number | null)[] = [
    ...Array.from({ length: startWeekday }, (): number | null => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <Button variant="ghost" onClick={() => setMonthOffset((m) => m - 1)}>
          ← Prev
        </Button>
        <h3 className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>
          {base.toLocaleString(undefined, { month: "long", year: "numeric" })}
        </h3>
        <Button variant="ghost" onClick={() => setMonthOffset((m) => m + 1)}>
          Next →
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] mb-2" style={{ color: "var(--muted)" }}>
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((day, i) => {
          const dayEntries = day ? entriesByDay.get(day) ?? [] : [];
          const isToday =
            day &&
            new Date().getFullYear() === year &&
            new Date().getMonth() === month &&
            new Date().getDate() === day;
          return (
            <div
              key={i}
              className="rounded-lg p-1.5 min-h-[64px] text-left"
              style={{
                background: day ? "var(--surface-2)" : "transparent",
                border: isToday ? "1px solid var(--accent)" : "1px solid transparent",
              }}
            >
              {day && (
                <>
                  <div className="text-[11px]" style={{ color: "var(--muted)" }}>
                    {day}
                  </div>
                  <div className="space-y-0.5 mt-1">
                    {dayEntries.slice(0, 2).map((e) => (
                      <div
                        key={e.id}
                        className="text-[10px] truncate px-1 py-0.5 rounded"
                        style={{ background: "var(--accent)", color: "#fff" }}
                        title={e.listing.title}
                      >
                        {e.listing.title}
                      </div>
                    ))}
                    {dayEntries.length > 2 && (
                      <div className="text-[10px]" style={{ color: "var(--muted)" }}>
                        +{dayEntries.length - 2} more
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function CreateScheduleModal({
  open,
  onClose,
  onCreated,
  initialListingId,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  initialListingId?: string | null;
}) {
  const [listings, setListings] = useState<ListingOption[]>([]);
  const [listingId, setListingId] = useState(initialListingId ?? "");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("09:00");
  const [timezone, setTimezone] = useState("America/Los_Angeles");
  const [randomizeWindowMinutes, setRandomizeWindowMinutes] = useState("15");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    fetch("/api/marketplace/listings?status=draft")
      .then((r) => r.json())
      .then((j) => setListings(j.listings ?? []));
    if (initialListingId) setListingId(initialListingId);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setDate(tomorrow.toISOString().slice(0, 10));
  }, [open, initialListingId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!listingId || !date || !time) {
      setError("Choose a listing, date, and time");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const scheduledFor = new Date(`${date}T${time}:00`).toISOString();
      const res = await fetch("/api/marketplace/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId,
          scheduledFor,
          timezone,
          randomizeWindowMinutes: Number(randomizeWindowMinutes) || 0,
          notes,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to schedule");
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Schedule a Listing">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <Label>Draft Listing</Label>
          <Select value={listingId} onChange={(e) => setListingId(e.target.value)}>
            <option value="">Select a draft listing...</option>
            {listings.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title} — {l.product.name}
              </option>
            ))}
          </Select>
          {listings.length === 0 && (
            <p className="text-xs mt-1.5" style={{ color: "var(--muted)" }}>
              No draft listings available. Generate one from a product first.
            </p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <Label>Time</Label>
            <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Timezone</Label>
            <Select value={timezone} onChange={(e) => setTimezone(e.target.value)}>
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Randomize window (± minutes)</Label>
            <Input
              type="number"
              min="0"
              value={randomizeWindowMinutes}
              onChange={(e) => setRandomizeWindowMinutes(e.target.value)}
            />
          </div>
        </div>
        <div>
          <Label>Notes</Label>
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional reminder for yourself" />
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
            {saving ? "Scheduling..." : "Schedule"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
